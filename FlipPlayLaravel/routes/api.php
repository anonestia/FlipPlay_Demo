<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\CreatorStudioController;
use App\Http\Controllers\MediaController;
use App\Http\Controllers\QuizController;
use App\Http\Controllers\UserCollectionController;
use Illuminate\Support\Facades\Route;

// 1. Authentication Routes
Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);

    Route::middleware('auth:api')->group(function () {
        Route::get('/me', [AuthController::class, 'me']);
        Route::post('/logout', [AuthController::class, 'logout']);
    });
});

// 2. Public Routes (Catalog browsing without login)
Route::get('/media', [MediaController::class, 'index']);
Route::get('/media/{medium}', [MediaController::class, 'show']);

// 3. Protected Routes (Any logged-in user: 'user' or 'creator')
Route::middleware('auth:api')->group(function () {
    Route::get('/users/{user}/collection', [UserCollectionController::class, 'index']);
    Route::post('/users/{user}/collection', [UserCollectionController::class, 'store']);
    Route::delete('/users/{user}/collection/{medium}', [UserCollectionController::class, 'destroy']);

    // Quiz routes (Media Title Guessing)
    Route::post('/quiz/questions', [QuizController::class, 'store']);
    Route::post('/quiz/questions/{quizQuestion}/answer', [QuizController::class, 'answer']);
    Route::get('/quiz/score', [QuizController::class, 'score']);
});

// 4. Creator Studio Routes (Protected by JWT + 'creator' role middleware)
Route::prefix('creator-studio')
    ->middleware(['auth:api', 'role:creator'])
    ->group(function () {
        Route::apiResource('media', CreatorStudioController::class);
    });