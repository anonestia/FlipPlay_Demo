<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreMediaRequest;
use App\Http\Resources\MediaResource;
use App\Models\Media;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Storage;

class CreatorStudioController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Media::with('users');

        if ($request->filled('title')) {
            $query->where('title', 'like', '%' . $request->query('title') . '%');
        }

        return MediaResource::collection($query->paginate(10));
    }

    public function store(StoreMediaRequest $request): JsonResponse
    {
        $data = $request->validated();
        unset($data['file']);

        if ($request->hasFile('file')) {
            $data['file_path'] = $request->file('file')->store('media', 'public');
        }

        $media = Media::create($data);

        return (new MediaResource($media))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Media $medium): MediaResource
    {
        $medium->load('users');

        return new MediaResource($medium);
    }

    public function update(StoreMediaRequest $request, Media $medium): MediaResource
    {
        $data = $request->validated();
        unset($data['file']);

        if ($request->hasFile('file')) {
            if ($medium->file_path && Storage::disk('public')->exists($medium->file_path)) {
                Storage::disk('public')->delete($medium->file_path);
            }
            $data['file_path'] = $request->file('file')->store('media', 'public');
        }

        $medium->update($data);
        $medium->load('users');

        return new MediaResource($medium);
    }

    public function destroy(Media $medium): JsonResponse
    {
        if ($medium->file_path && Storage::disk('public')->exists($medium->file_path)) {
            Storage::disk('public')->delete($medium->file_path);
        }

        $medium->delete();

        return response()->json([
            'message' => 'Media deleted from Creator Studio successfully.',
        ], 200);
    }
}