<?php

namespace App\Http\Controllers;

use App\Models\Media;
use App\Models\QuizQuestion;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class QuizController extends Controller
{
    /**
     * Generate a new quiz question for the authenticated user.
     */
    public function store(Request $request): JsonResponse
    {
        $totalMedia = Media::count();
        $correctMedia = Media::whereNotNull('synopsis')
            ->where('synopsis', '!=', '')
            ->inRandomOrder()
            ->first();

        if ($totalMedia < 4 || ! $correctMedia) {
            return response()->json([
                'message' => 'Quiz requires at least 4 media items in the catalog with at least one synopsis.',
            ], 422);
        }

        // Random question
        $distractors = Media::where('id', '!=', $correctMedia->id)
            ->inRandomOrder()
            ->limit(3)
            ->get();

        $options = $distractors
            ->push($correctMedia)
            ->shuffle()
            ->map(fn (Media $media) => [
                'id' => $media->id,
                'title' => $media->title,
            ])
            ->values();

        $question = QuizQuestion::create([
            'user_id' => $request->user()->id,
            'correct_media_id' => $correctMedia->id,
        ]);

        // tidak ada informasi jawaban
        return response()->json([
            'data' => [
                'id' => $question->id,
                'synopsis' => $correctMedia->synopsis,
                'options' => $options,
                'created_at' => $question->created_at,
            ],
        ], 201);
    }

    /**
     * Submit an answer for a quiz question owned by the authenticated user.
     */
    public function answer(Request $request, QuizQuestion $quizQuestion): JsonResponse
    {
        $user = $request->user();

        if ((int) $quizQuestion->user_id !== (int) $user->id) {
            return response()->json([
                'message' => 'You are not authorized to answer this quiz question.',
            ], 403);
        }

        // error kalau jawab lagi
        if ($quizQuestion->selected_media_id !== null || $quizQuestion->is_correct !== null) {
            return response()->json([
                'message' => 'This quiz question has already been answered.',
            ], 409);
        }

        $validated = $request->validate([
            'media_id' => ['required', 'integer', 'exists:media,id'],
        ]);

        $selectedMediaId = (int) $validated['media_id'];
        $isCorrect = $selectedMediaId === (int) $quizQuestion->correct_media_id;

        $quizQuestion->update([
            'selected_media_id' => $selectedMediaId,
            'is_correct' => $isCorrect,
        ]);

        $quizQuestion->load('correctMedia');

        $score = QuizQuestion::where('user_id', $user->id)
            ->where('is_correct', true)
            ->count();

        // jawaban benar diberikan ke frontend 
        return response()->json([
            'message' => $isCorrect ? 'Correct answer!' : 'Incorrect answer.',
            'data' => [
                'question_id' => $quizQuestion->id,
                'selected_media_id' => $selectedMediaId,
                'correct_media_id' => $quizQuestion->correct_media_id,
                'correct_title' => $quizQuestion->correctMedia?->title,
                'is_correct' => $isCorrect,
                'score' => $score,
            ],
        ], 200);
    }

    /**
     * Return the authenticated user's quiz score.
     */
    public function score(Request $request): JsonResponse
    {
        $user = $request->user();

        // score counter
        $score = QuizQuestion::where('user_id', $user->id)
            ->where('is_correct', true)
            ->count();

        $totalAnswered = QuizQuestion::where('user_id', $user->id)
            ->whereNotNull('is_correct')
            ->count();

        return response()->json([
            'data' => [
                'score' => $score,
                'total_answered' => $totalAnswered,
            ],
        ], 200);
    }
}
