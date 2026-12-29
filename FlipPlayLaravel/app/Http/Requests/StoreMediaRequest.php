<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreMediaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $isPatch = $this->isMethod('PATCH');
        $mediaId = $this->route('medium')?->id ?? $this->route('media')?->id ?? $this->route('media');

        $titleRule = Rule::unique('media', 'title');
        if ($mediaId) {
            $titleRule = $titleRule->ignore($mediaId);
        }

        return [
            'title' => $isPatch
                ? ['sometimes', 'string', 'max:255', $titleRule]
                : ['required', 'string', 'max:255', $titleRule],
            'synopsis' => ['sometimes', 'nullable', 'string'],
            'type' => $isPatch
                ? ['sometimes', 'nullable', 'string', 'max:100']
                : ['nullable', 'string', 'max:100'],
            'genre' => $isPatch
                ? ['sometimes', 'string', 'max:100']
                : ['required', 'string', 'max:100'],
            'rating' => ['sometimes', 'nullable', 'numeric', 'min:0', 'max:10'],
            'is_available' => ['sometimes', 'boolean'],
            'duration_minutes' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'director' => ['sometimes', 'nullable', 'string', 'max:255'],
            'platform' => ['sometimes', 'nullable', 'string', 'max:255'],
            'developer' => ['sometimes', 'nullable', 'string', 'max:255'],
            'file' => ['sometimes', 'nullable', 'file', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ];
    }

    public function messages(): array
    {
        return [
            'title.required' => 'The media title is required.',
            'title.unique' => 'A media item with this title already exists.',
            'genre.required' => 'The media genre is required.',
            'file.mimes' => 'The file must be a jpg, jpeg, png, or webp image.',
            'file.max' => 'The file size may not exceed 2MB (2048 KB).',
        ];
    }
}