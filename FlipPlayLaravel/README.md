# FlipPlay API & Frontend

FlipPlay is a full-stack media catalog and Creator Studio application built with a Laravel REST API (JWT authentication, role-based middleware, file storage, and CORS) and a pure-JavaScript frontend.

## Technologies Used

- **Backend:** PHP 8.3+, Laravel 13, `tymon/jwt-auth` (JWT Authentication), MySQL
- **Frontend:** HTML5, CSS3, Vanilla JavaScript (`fetch`, `FormData`, `localStorage`)
- **Testing & Docs:** Postman Collection v2.1, Pest / PHPUnit

## Folder Structure

```text
Demo/
├── FlipPlayLaravel/                 # Laravel REST API backend
│   ├── app/
│   │   ├── Http/
│   │   │   ├── Controllers/         # AuthController, MediaController, CreatorStudioController, UserCollectionController
│   │   │   ├── Middleware/          # RoleMiddleware (role-based authorization)
│   │   │   ├── Requests/            # RegisterRequest, LoginRequest, StoreMediaRequest
│   │   │   └── Resources/           # MediaResource (includes file_url), UserResource
│   │   └── Models/                  # User (JWTSubject), Media
│   ├── config/                      # auth.php (jwt guard), cors.php, jwt.php, filesystems.php
│   ├── database/migrations/         # users, media, media_user, role, file_path
│   ├── routes/api.php               # Public, authenticated, and Creator Studio API routes
│   ├── API.md                       # Full API endpoint documentation
│   ├── FlipPlay_API.postman_collection.json
│   └── .env.example
└── FlipPlayFrontend/                # Pure-JavaScript static frontend
    ├── index.html                   # Public catalog & authenticated user collection
    ├── login.html                   # Login page (stores JWT in localStorage)
    ├── register.html                # Registration page (user / creator role)
    ├── creator-studio.html          # Creator-only CRUD + FormData file upload
    ├── css/styles.css               # Application styling
    ├── env.example.js               # Example frontend environment override
    └── js/
        ├── config.js                # Centralized API_BASE_URL configuration
        ├── api.js                   # fetch() wrapper, Bearer token attachment, error helpers
        ├── auth.js                  # Login, register, logout, /auth/me sync, role-based navbar
        ├── catalog.js               # Catalog search & user collection management
        └── creator-studio.js        # Role guard & Creator Studio CRUD + file upload
```

## Installation Steps

### 1. Backend (`FlipPlayLaravel`)

1. Navigate to the backend folder:
   ```bash
   cd FlipPlayLaravel
   ```
2. Install PHP dependencies:
   ```bash
   composer install
   ```
3. Copy the environment file and configure your database credentials:
   ```bash
   cp .env.example .env
   ```
4. Generate the Laravel application key and JWT secret:
   ```bash
   php artisan key:generate
   php artisan jwt:secret
   ```
5. Run database migrations:
   ```bash
   php artisan migrate
   ```
6. Create the public storage symlink for uploaded cover images:
   ```bash
   php artisan storage:link
   ```

### 2. Frontend (`FlipPlayFrontend`)

1. (Optional for production) Copy `env.example.js` to `env.js` and update `API_BASE_URL` to your deployed backend URL:
   ```bash
   cd FlipPlayFrontend
   cp env.example.js env.js
   ```
   By default, `js/config.js` points to `http://127.0.0.1:8000/api`.

## How to Run

1. **Start the Laravel backend server:**
   ```bash
   cd FlipPlayLaravel
   php artisan serve
   ```
   The API will be available at `http://127.0.0.1:8000/api`.

2. **Start the frontend static server:**
   Open `FlipPlayFrontend/index.html` using VS Code **Live Server**, or serve it with Python/Node:
   ```bash
   cd FlipPlayFrontend
   npx serve . -l 5500
   ```
   Then open `http://localhost:5500` in your browser.

## API Documentation & Postman

- Full endpoint documentation (Method, Endpoint, Auth, Role, Description, and payloads): see [API.md](./API.md).
- Importable Postman collection: [FlipPlay_API.postman_collection.json](./FlipPlay_API.postman_collection.json).
