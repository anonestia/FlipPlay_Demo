<?php

namespace App\Http\Controllers;

use App\Http\Resources\UserResource;
use App\Models\Media;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserCollectionController extends Controller
{
    public function index(User $user): UserResource
    {
        $user->load('media');

        return new UserResource($user);
    }

    public function store(Request $request, User $user): JsonResponse
    {
        $validated = $request->validate([
            'media_id' => ['required', 'integer', 'exists:media,id'],
        ]);

        if ($user->media()->where('media.id', $validated['media_id'])->exists()) {
            return response()->json([
                'message' => 'Media is already in the user collection.',
            ], 409);
        }

        $user->media()->attach($validated['media_id']);
        $user->load('media');

        return response()->json([
            'message' => 'Media added to collection successfully.',
            'data' => new UserResource($user),
        ], 200);
    }

    public function destroy(User $user, Media $medium): JsonResponse
    {
        $user->media()->detach($medium->id);
        $user->load('media');

        return response()->json([
            'message' => 'Media removed from collection successfully.',
            'data' => new UserResource($user),
        ], 200);
    }
}