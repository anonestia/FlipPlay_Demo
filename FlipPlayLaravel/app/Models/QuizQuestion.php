<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class QuizQuestion extends Model
{
    protected $fillable = [
        'user_id',
        'correct_media_id',
        'selected_media_id',
        'is_correct',
    ];

    protected $casts = [
        'is_correct' => 'boolean',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function correctMedia(): BelongsTo
    {
        return $this->belongsTo(Media::class, 'correct_media_id');
    }

    public function selectedMedia(): BelongsTo
    {
        return $this->belongsTo(Media::class, 'selected_media_id');
    }
}
