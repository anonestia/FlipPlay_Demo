<?php

use App\Models\Media;
use App\Models\QuizQuestion;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tymon\JWTAuth\Facades\JWTAuth;

uses(RefreshDatabase::class);

function authHeaders(User $user): array
{
    auth('api')->forgetUser();
    JWTAuth::unsetToken();
    $token = JWTAuth::fromUser($user);

    return ['Authorization' => 'Bearer ' . $token];
}

function seedMediaCatalog(int $count = 5): array
{
    $items = [];
    for ($i = 1; $i <= $count; $i++) {
        $items[] = Media::create([
            'title' => "Catalog Title {$i}",
            'synopsis' => "A gripping story number {$i} about survival and discovery.",
            'type' => 'movie',
            'genre' => 'Sci-Fi',
            'rating' => 8.0,
        ]);
    }

    return $items;
}

it('requires authentication for all quiz endpoints', function () {
    $this->postJson('/api/quiz/questions')->assertStatus(401);
    $this->postJson('/api/quiz/questions/1/answer', ['media_id' => 1])->assertStatus(401);
    $this->getJson('/api/quiz/score')->assertStatus(401);
});

it('rejects question generation when catalog has fewer than 4 media items', function () {
    $user = User::factory()->create();
    seedMediaCatalog(3);

    $this->withHeaders(authHeaders($user))
        ->postJson('/api/quiz/questions')
        ->assertStatus(422);
});

it('generates a quiz question with 4 options without exposing the correct answer or cover', function () {
    $user = User::factory()->create();
    seedMediaCatalog(5);

    $response = $this->withHeaders(authHeaders($user))
        ->postJson('/api/quiz/questions');

    $response->assertStatus(201)
        ->assertJsonStructure([
            'data' => [
                'id',
                'synopsis',
                'options' => [
                    '*' => ['id', 'title'],
                ],
                'created_at',
            ],
        ]);

    $data = $response->json('data');
    expect($data)->not->toHaveKey('correct_media_id');
    expect($data)->not->toHaveKey('is_correct');
    expect($data)->not->toHaveKey('file_url');
    expect($data['options'])->toHaveCount(4);

    $optionIds = collect($data['options'])->pluck('id')->unique();
    expect($optionIds)->toHaveCount(4);

    foreach ($data['options'] as $option) {
        expect($option)->not->toHaveKey('is_correct');
        expect($option)->not->toHaveKey('file_url');
    }
});

it('allows fetching a new question even if the previous one is unanswered', function () {
    $user = User::factory()->create();
    seedMediaCatalog(4);

    $first = $this->withHeaders(authHeaders($user))
        ->postJson('/api/quiz/questions')
        ->assertStatus(201)
        ->json('data.id');

    $second = $this->withHeaders(authHeaders($user))
        ->postJson('/api/quiz/questions')
        ->assertStatus(201)
        ->json('data.id');

    expect($second)->not->toBe($first);
});

it('evaluates correct and incorrect answers on the backend and reveals correct title after answering', function () {
    $user = User::factory()->create();
    $catalog = seedMediaCatalog(5);

    $q1Id = $this->withHeaders(authHeaders($user))
        ->postJson('/api/quiz/questions')
        ->assertStatus(201)
        ->json('data.id');

    $q1 = QuizQuestion::findOrFail($q1Id);

    // Answer correctly
    $this->withHeaders(authHeaders($user))
        ->postJson("/api/quiz/questions/{$q1Id}/answer", [
            'media_id' => $q1->correct_media_id,
        ])
        ->assertStatus(200)
        ->assertJson([
            'data' => [
                'question_id' => $q1Id,
                'selected_media_id' => $q1->correct_media_id,
                'correct_media_id' => $q1->correct_media_id,
                'correct_title' => $q1->correctMedia->title,
                'is_correct' => true,
                'score' => 1,
            ],
        ]);

    // Second question answered with a wrong media_id (even one outside the 4 options)
    $q2Id = $this->withHeaders(authHeaders($user))
        ->postJson('/api/quiz/questions')
        ->assertStatus(201)
        ->json('data.id');

    $q2 = QuizQuestion::findOrFail($q2Id);
    $wrongMedia = collect($catalog)->first(fn (Media $m) => $m->id !== $q2->correct_media_id);

    $this->withHeaders(authHeaders($user))
        ->postJson("/api/quiz/questions/{$q2Id}/answer", [
            'media_id' => $wrongMedia->id,
        ])
        ->assertStatus(200)
        ->assertJson([
            'data' => [
                'question_id' => $q2Id,
                'selected_media_id' => $wrongMedia->id,
                'correct_media_id' => $q2->correct_media_id,
                'correct_title' => $q2->correctMedia->title,
                'is_correct' => false,
                'score' => 1,
            ],
        ]);
});

it('rejects a second answer for the same question and rejects non-existent media_id', function () {
    $user = User::factory()->create();
    seedMediaCatalog(4);

    $qId = $this->withHeaders(authHeaders($user))
        ->postJson('/api/quiz/questions')
        ->assertStatus(201)
        ->json('data.id');

    $question = QuizQuestion::findOrFail($qId);

    // Non-existent media_id rejected
    $this->withHeaders(authHeaders($user))
        ->postJson("/api/quiz/questions/{$qId}/answer", [
            'media_id' => 999999,
        ])
        ->assertStatus(422);

    // First valid answer succeeds
    $this->withHeaders(authHeaders($user))
        ->postJson("/api/quiz/questions/{$qId}/answer", [
            'media_id' => $question->correct_media_id,
        ])
        ->assertStatus(200);

    // Second answer is rejected
    $this->withHeaders(authHeaders($user))
        ->postJson("/api/quiz/questions/{$qId}/answer", [
            'media_id' => $question->correct_media_id,
        ])
        ->assertStatus(409);
});

it('restricts answering and viewing score to the owning user', function () {
    $userA = User::factory()->create();
    $userB = User::factory()->create();
    seedMediaCatalog(4);

    $qId = $this->withHeaders(authHeaders($userA))
        ->postJson('/api/quiz/questions')
        ->assertStatus(201)
        ->json('data.id');

    $question = QuizQuestion::findOrFail($qId);

    // User B cannot answer User A's question
    $this->actingAs($userB, 'api')
        ->postJson("/api/quiz/questions/{$qId}/answer", [
            'media_id' => $question->correct_media_id,
        ])
        ->assertStatus(403);

    // User A answers correctly
    $this->actingAs($userA, 'api')
        ->postJson("/api/quiz/questions/{$qId}/answer", [
            'media_id' => $question->correct_media_id,
        ])
        ->assertStatus(200);

    // User A score is 1, User B score is 0
    $this->actingAs($userA, 'api')
        ->getJson('/api/quiz/score')
        ->assertStatus(200)
        ->assertJson(['data' => ['score' => 1, 'total_answered' => 1]]);

    $this->actingAs($userB, 'api')
        ->getJson('/api/quiz/score')
        ->assertStatus(200)
        ->assertJson(['data' => ['score' => 0, 'total_answered' => 0]]);
});

it('seeds at least 4 media items with synopses that do not mention their titles', function () {
    $this->seed(DatabaseSeeder::class);

    $mediaWithSynopsis = Media::whereNotNull('synopsis')
        ->where('synopsis', '!=', '')
        ->get();

    expect($mediaWithSynopsis->count())->toBeGreaterThanOrEqual(4);

    foreach ($mediaWithSynopsis as $media) {
        expect(stripos($media->synopsis, $media->title))->toBeFalse();
    }
});
