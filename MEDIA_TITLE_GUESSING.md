# Media Title Guessing (Quiz Feature) Documentation

Documentation for the **Media Title Guessing** quiz feature in FlipPlay. Users guess a media title based on its synopsis from four randomized options, with all answer validation, scoring, and access control handled by the Laravel backend.

---

## 1. Files Added & Modified

### Added Files

| File | Purpose |
| :--- | :--- |
| [2026_12_29_123108_add_synopsis_to_media_table.php](file:///d:/Campus/Practicum/Semester%205/Pemograman%20Web/Module%204/Demo/FlipPlayLaravel/database/migrations/2026_12_29_123108_add_synopsis_to_media_table.php) | Adds nullable `synopsis` column to `media` table. |
| [2026_12_29_123109_create_quiz_questions_table.php](file:///d:/Campus/Practicum/Semester%205/Pemograman%20Web/Module%204/Demo/FlipPlayLaravel/database/migrations/2026_12_29_123109_create_quiz_questions_table.php) | Creates `quiz_questions` table with foreign keys to `users` and `media`. |
| [QuizQuestion.php](file:///d:/Campus/Practicum/Semester%205/Pemograman%20Web/Module%204/Demo/FlipPlayLaravel/app/Models/QuizQuestion.php) | Eloquent model for quiz questions and relationships to `User` and `Media`. |
| [QuizController.php](file:///d:/Campus/Practicum/Semester%205/Pemograman%20Web/Module%204/Demo/FlipPlayLaravel/app/Http/Controllers/QuizController.php) | Handles question generation, answer evaluation, and user score retrieval. |
| [QuizTest.php](file:///d:/Campus/Practicum/Semester%205/Pemograman%20Web/Module%204/Demo/FlipPlayLaravel/tests/Feature/QuizTest.php) | Pest feature tests covering all quiz business and security rules. |
| [quiz.html](file:///d:/Campus/Practicum/Semester%205/Pemograman%20Web/Module%204/Demo/FlipPlayFrontend/quiz.html) | Frontend quiz page UI (score badge, synopsis box, 4 option buttons). |
| [quiz.js](file:///d:/Campus/Practicum/Semester%205/Pemograman%20Web/Module%204/Demo/FlipPlayFrontend/js/quiz.js) | Frontend quiz logic connected to the Laravel API. |

### Modified Files

| File | Change |
| :--- | :--- |
| [Media.php](file:///d:/Campus/Practicum/Semester%205/Pemograman%20Web/Module%204/Demo/FlipPlayLaravel/app/Models/Media.php) | Added `synopsis` to `$fillable` and `quizQuestions()` relationship. |
| [User.php](file:///d:/Campus/Practicum/Semester%205/Pemograman%20Web/Module%204/Demo/FlipPlayLaravel/app/Models/User.php) | Added `quizQuestions()` relationship. |
| [StoreMediaRequest.php](file:///d:/Campus/Practicum/Semester%205/Pemograman%20Web/Module%204/Demo/FlipPlayLaravel/app/Http/Requests/StoreMediaRequest.php) | Added `synopsis` validation rule. |
| [MediaResource.php](file:///d:/Campus/Practicum/Semester%205/Pemograman%20Web/Module%204/Demo/FlipPlayLaravel/app/Http/Resources/MediaResource.php) | Exposed `synopsis` in API media responses. |
| [DatabaseSeeder.php](file:///d:/Campus/Practicum/Semester%205/Pemograman%20Web/Module%204/Demo/FlipPlayLaravel/database/seeders/DatabaseSeeder.php) | Seeded 6 catalog media items with synopses that do not reveal their titles. |
| [api.php](file:///d:/Campus/Practicum/Semester%205/Pemograman%20Web/Module%204/Demo/FlipPlayLaravel/routes/api.php) | Registered `auth:api`-protected quiz endpoints. |
| [auth.js](file:///d:/Campus/Practicum/Semester%205/Pemograman%20Web/Module%204/Demo/FlipPlayFrontend/js/auth.js) | Added `Quiz` navigation link in `renderNavbar()`. |
| [creator-studio.html](file:///d:/Campus/Practicum/Semester%205/Pemograman%20Web/Module%204/Demo/FlipPlayFrontend/creator-studio.html) | Added `synopsis` textarea input to the Creator Studio form. |
| [creator-studio.js](file:///d:/Campus/Practicum/Semester%205/Pemograman%20Web/Module%204/Demo/FlipPlayFrontend/js/creator-studio.js) | Included `synopsis` when populating and submitting the media form. |
| [styles.css](file:///d:/Campus/Practicum/Semester%205/Pemograman%20Web/Module%204/Demo/FlipPlayFrontend/css/styles.css) | Added `textarea` styling and quiz UI classes (`.quiz-card`, `.quiz-synopsis`, `.quiz-options`, `.quiz-option-btn`, `.score-badge`). |

---

## 2. Important Code Snippets & Business Rule Enforcement

### A. Database Schema & Relations (`quiz_questions`)
Stores the question owner (`user_id`), the secret answer (`correct_media_id`), the user's submitted answer (`selected_media_id`), the evaluation result (`is_correct`), and timestamps.

```php
// database/migrations/2026_12_29_123109_create_quiz_questions_table.php
Schema::create('quiz_questions', function (Blueprint $table) {
    $table->id();
    $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
    $table->foreignId('correct_media_id')->constrained('media')->cascadeOnDelete();
    $table->foreignId('selected_media_id')->nullable()->constrained('media')->nullOnDelete();
    $table->boolean('is_correct')->nullable();
    $table->timestamps();
});
```

### B. Random Question Generation Without Exposing Answer or Cover
- Requires at least 4 media items in the catalog and at least 1 with a non-empty `synopsis`.
- Picks 1 random correct media and 3 random distractors, then shuffles them.
- Returns only `id`, `synopsis`, `options` (`id`, `title`), and `created_at` — never `correct_media_id`, `is_correct`, or `file_url`.

```php
// app/Http/Controllers/QuizController.php (store)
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

return response()->json([
    'data' => [
        'id' => $question->id,
        'synopsis' => $correctMedia->synopsis,
        'options' => $options,
        'created_at' => $question->created_at,
    ],
], 201);
```

### C. Ownership Check, Single-Answer Enforcement & Backend Evaluation
- **Ownership**: Only the user who generated the question (`auth:api`) can answer it (`403` otherwise).
- **Single Answer**: Rejects any second submission for the same question with `409 Conflict`.
- **Catalog Validation**: `exists:media,id` rejects unknown media IDs (`422`), while valid catalog IDs outside the 4 options are evaluated as `is_correct = false`.
- **Title Reveal**: `correct_media_id` and `correct_title` are returned only after the answer is evaluated.

```php
// app/Http/Controllers/QuizController.php (answer)
if ((int) $quizQuestion->user_id !== (int) $user->id) {
    return response()->json([
        'message' => 'You are not authorized to answer this quiz question.',
    ], 403);
}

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
```

### D. User-Scoped Score Calculation
Score is derived strictly from the authenticated user's `quiz_questions` records where `is_correct = true`.

```php
// app/Http/Controllers/QuizController.php (score)
$score = QuizQuestion::where('user_id', $user->id)
    ->where('is_correct', true)
    ->count();
```

### E. Frontend Button Locking & Synopsis-Only Display
The frontend disables all option buttons immediately on click and keeps them disabled once answered (or if `409` is returned). No cover image is rendered.

```javascript
// FlipPlayFrontend/js/quiz.js (submitAnswer)
isSubmitting = true;
setOptionButtonsDisabled(true);
hideAlert();

const res = await apiRequest(`/quiz/questions/${currentQuestion.id}/answer`, {
    method: 'POST',
    requireAuth: true,
    body: { media_id: mediaId },
});

isAnswered = true;
updateScoreDisplay(res.data.score);
```

---

## 3. Technical Flow

```text
User (Authenticated)
  │
  ├─► 1. Open quiz.html
  │      └─► syncCurrentUser() verifies JWT via GET /api/auth/me
  │      └─► Parallel calls:
  │            • GET  /api/quiz/score      ──► Displays user's current correct count
  │            • POST /api/quiz/questions  ──► Backend picks 1 media + 3 distractors,
  │                                            saves QuizQuestion (user_id, correct_media_id),
  │                                            returns { id, synopsis, options[4] }
  │
  ├─► 2. Click one of the 4 title buttons
  │      └─► Frontend immediately disables all 4 option buttons
  │      └─► POST /api/quiz/questions/{id}/answer { media_id }
  │            ├─► Checks auth:api user_id === question.user_id (else 403)
  │            ├─► Checks question not yet answered (else 409)
  │            ├─► Validates media_id exists in media table (else 422)
  │            └─► Compares selected_media_id === correct_media_id,
  │                saves result, returns { is_correct, correct_media_id, correct_title, score }
  │      └─► Frontend highlights correct/incorrect option, shows result, updates score
  │
  └─► 3. Click "New Question" (allowed anytime, even before answering current question)
         └─► POST /api/quiz/questions ──► Generates a fresh question & re-enables options
```

---

## 4. API Endpoints Summary

All endpoints require `Authorization: Bearer <token>` (`auth:api` middleware):

- `POST /api/quiz/questions` — Generate a new quiz question (`201 Created`, or `422` if catalog has `< 4` media or no synopsis).
- `POST /api/quiz/questions/{quizQuestion}/answer` — Submit `{ "media_id": <int> }` (`200 OK`, `403` wrong owner, `409` already answered, `422` invalid `media_id`).
- `GET /api/quiz/score` — Get authenticated user's `{ score, total_answered }` (`200 OK`).
