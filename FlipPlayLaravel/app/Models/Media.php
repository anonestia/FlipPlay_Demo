<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Media extends Model
{
    protected $fillable = [
        'title',
        'synopsis',
        'type',
        'genre',
        'rating',
        'is_available',
        'duration_minutes',
        'director',
        'platform',
        'developer',
        'file_path',
    ];

    protected $casts = [
        'rating' => 'float',
        'is_available' => 'boolean',
        'duration_minutes' => 'integer',
    ];

    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'media_user')->withTimestamps();
    }

    public function quizQuestions(): HasMany
    {
        return $this->hasMany(QuizQuestion::class, 'correct_media_id');
    }
}