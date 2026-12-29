<?php

namespace Database\Seeders;

use App\Models\Media;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        User::firstOrCreate(
            ['email' => 'test@example.com'],
            [
                'name' => 'Test User',
                'password' => 'password',
                'role' => 'user',
            ]
        );

        $mediaItems = [
            [
                'title' => 'Interstellar',
                'synopsis' => 'A former NASA pilot embarks on a perilous journey through a wormhole near Saturn with a team of researchers to find a new habitable planet as Earth faces ecological collapse.',
                'type' => 'movie',
                'genre' => 'Sci-Fi',
                'rating' => 8.7,
                'duration_minutes' => 169,
                'director' => 'Christopher Nolan',
            ],
            [
                'title' => 'Inception',
                'synopsis' => 'A skilled thief who extracts secrets from people\'s subconscious during their dreams is offered a chance to have his criminal record erased if he can plant an idea into a target\'s mind.',
                'type' => 'movie',
                'genre' => 'Sci-Fi',
                'rating' => 8.8,
                'duration_minutes' => 148,
                'director' => 'Christopher Nolan',
            ],
            [
                'title' => 'The Witcher 3: Wild Hunt',
                'synopsis' => 'A monster slayer for hire travels across a war-torn continent searching for his adopted daughter, who is being pursued by a spectral cavalry from another world.',
                'type' => 'game',
                'genre' => 'RPG',
                'rating' => 9.5,
                'platform' => 'PC / PS5 / Switch',
                'developer' => 'CD Projekt Red',
            ],
            [
                'title' => 'Hollow Knight',
                'synopsis' => 'A silent insectoid wanderer descends into a vast, ruined subterranean kingdom plagued by a mysterious infection, uncovering ancient secrets and battling corrupted creatures.',
                'type' => 'game',
                'genre' => 'Metroidvania',
                'rating' => 9.2,
                'platform' => 'PC / Switch',
                'developer' => 'Team Cherry',
            ],
            [
                'title' => 'Spirited Away',
                'synopsis' => 'A young girl becomes trapped in a mysterious spirit world after her parents are transformed into pigs, and must work in a magical bathhouse to free them and return home.',
                'type' => 'movie',
                'genre' => 'Animation',
                'rating' => 8.6,
                'duration_minutes' => 125,
                'director' => 'Hayao Miyazaki',
            ],
            [
                'title' => 'Elden Ring',
                'synopsis' => 'An exiled warrior returns to a shattered realm guided by grace to mend a fractured cosmic order and claim the title of lord by defeating demigod rulers.',
                'type' => 'game',
                'genre' => 'Action RPG',
                'rating' => 9.4,
                'platform' => 'PC / PS5 / Xbox',
                'developer' => 'FromSoftware',
            ],
        ];

        foreach ($mediaItems as $item) {
            Media::updateOrCreate(
                ['title' => $item['title']],
                $item
            );
        }
    }
}
