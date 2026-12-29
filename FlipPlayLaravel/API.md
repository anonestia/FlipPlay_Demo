# FlipPlay API Endpoint Documentation

Base URL (local): `http://127.0.0.1:8000/api`

All protected endpoints require the HTTP header:
```http
Authorization: Bearer <jwt_token>
```

## Endpoint Summary

| Method | Endpoint | Auth | Role | Description |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | No | Public | Registers a new user account (`user` or `creator` role, defaults to `user`). |
| `POST` | `/api/auth/login` | No | Public | Authenticates credentials and returns user data + JWT access token. |
| `GET` | `/api/auth/me` | Yes (Bearer) | Any (`user`, `creator`) | Returns the currently authenticated user's profile. |
| `POST` | `/api/auth/logout` | Yes (Bearer) | Any (`user`, `creator`) | Revokes the active JWT token and ends the session. |
| `GET` | `/api/media` | No | Public | Lists paginated FlipPlay media items (supports `?title=` search filter). |
| `GET` | `/api/media/{medium}` | No | Public | Displays details of a single media item, including `file_url`. |
| `GET` | `/api/users/{user}/collection` | Yes (Bearer) | Any (`user`, `creator`) | Retrieves the media items saved in a user's collection. |
| `POST` | `/api/users/{user}/collection` | Yes (Bearer) | Any (`user`, `creator`) | Adds a media item (`media_id`) to the user's collection. |
| `DELETE` | `/api/users/{user}/collection/{medium}` | Yes (Bearer) | Any (`user`, `creator`) | Removes a media item from the user's collection. |
| `GET` | `/api/creator-studio/media` | Yes (Bearer) | `creator` | Lists media items in Creator Studio (supports `?title=` search filter). |
| `POST` | `/api/creator-studio/media` | Yes (Bearer) | `creator` | Creates a new media item with optional cover image upload (`multipart/form-data`, `file`: jpg/jpeg/png/webp, max 2MB). |
| `GET` | `/api/creator-studio/media/{medium}` | Yes (Bearer) | `creator` | Retrieves a single media item from Creator Studio. |
| `PUT` / `PATCH` | `/api/creator-studio/media/{medium}` | Yes (Bearer) | `creator` | Updates a media item (use `POST` with `_method=PATCH` when uploading a new `file` via `FormData`). |
| `DELETE` | `/api/creator-studio/media/{medium}` | Yes (Bearer) | `creator` | Deletes a media item and removes its stored cover image from public storage. |

## Validation & Error Codes

- `401 Unauthorized`: Missing, invalid, or expired JWT token.
- `403 Forbidden`: Authenticated user does not have the required `creator` role.
- `409 Conflict`: Media item is already in the user's collection.
- `422 Unprocessable Entity`: Request validation failed; returns field-level messages under `errors`.
