# FlipPlay

## Deskripsi Proyek

FlipPlay adalah aplikasi katalog media full-stack untuk menjelajahi film, game, dan media lainnya. Proyek ini terdiri dari:

- **Frontend:** aplikasi web statis berbasis HTML, CSS, dan JavaScript modern.
- **Backend:** REST API berbasis Laravel yang menggunakan autentikasi JWT, role-based authorization, dan penyimpanan cover image.

Pengguna dapat membuat akun sebagai `user` atau `creator`. Akun `user` dapat mencari media dan menyimpan media ke koleksi pribadi. Akun `creator` memiliki akses tambahan ke Creator Studio untuk membuat, mengubah, dan menghapus media beserta cover image-nya.

## Struktur Folder

```text
Demo/
├── FlipPlayLaravel/       # Backend REST API Laravel
└── FlipPlayFrontend/      # Frontend HTML, CSS, dan JavaScript
```

## Teknologi

- PHP 8.3+
- Laravel 13
- JWT Auth (`tymon/jwt-auth`)
- MySQL atau SQLite
- HTML5, CSS3, dan JavaScript Vanilla
- FormData dan Fetch API
- Pest/PHPUnit untuk pengujian backend

## Prasyarat

Pastikan perangkat telah memiliki:

- PHP 8.3 atau lebih baru beserta ekstensi yang diperlukan Laravel
- Composer
- Node.js dan npm (opsional; digunakan untuk server frontend atau build aset)
- MySQL atau SQLite
- Browser modern

Untuk penggunaan lokal, terminal PowerShell dapat dijalankan dari folder root proyek.

## Instalasi dan Konfigurasi

### 1. Konfigurasi Backend

Masuk ke folder backend:

```powershell
cd .\FlipPlayLaravel
```

Install dependensi PHP:

```powershell
composer install
```

Salin file environment:

```powershell
Copy-Item .env.example .env
```

Buat application key dan JWT secret:

```powershell
php artisan key:generate
php artisan jwt:secret
```

Konfigurasikan database pada file `.env`.

Untuk MySQL, contoh konfigurasinya:

```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=flipplay
DB_USERNAME=root
DB_PASSWORD=
```

Buat database `flipplay` terlebih dahulu di MySQL, kemudian jalankan migrasi:

```powershell
php artisan migrate
```

Untuk SQLite, ubah konfigurasi `.env` menjadi:

```env
DB_CONNECTION=sqlite
DB_DATABASE=D:/lokasi/proyek/FlipPlayLaravel/database/database.sqlite
```

Kemudian jalankan:

```powershell
php artisan migrate
```

Buat symlink agar cover image dapat diakses melalui URL publik:

```powershell
php artisan storage:link
```

### 2. Konfigurasi Frontend

Masuk ke folder frontend:

```powershell
cd ..\FlipPlayFrontend
```

Frontend secara bawaan menggunakan API lokal:

```text
http://127.0.0.1:8000/api
```

Untuk deployment atau ketika API berada pada URL lain, salin file environment:

```powershell
Copy-Item env.example.js env.js
```

Edit `env.js` dan sesuaikan nilai `API_BASE_URL`:

```javascript
window.__ENV__ = {
    API_BASE_URL: 'http://127.0.0.1:8000/api',
};
```

## Menjalankan Proyek

Jalankan backend pada terminal pertama:

```powershell
cd .\FlipPlayLaravel
php artisan serve
```

Backend tersedia di `http://127.0.0.1:8000`.

Jalankan frontend pada terminal kedua. Salah satu opsi yang disarankan adalah server statis dari Node.js:

```powershell
cd .\FlipPlayFrontend
npx serve . -l 5500
```

Buka `http://localhost:5500` pada browser. Alternatif lain adalah menggunakan Live Server di VS Code.

## Fitur dan Cara Penggunaan

### Registrasi Akun

1. Buka halaman `Register`.
2. Masukkan nama, email, dan password minimal 6 karakter.
3. Pilih peran `User` atau `Creator`.
4. Tekan tombol **Register**.
5. Setelah berhasil, pengguna diarahkan ke halaman login.

### Login dan Logout

1. Buka halaman `Login`.
2. Masukkan email dan password akun.
3. Setelah login berhasil, JWT disimpan di `localStorage` browser.
4. Gunakan tombol **Logout** pada navigasi untuk mengakhiri sesi. Sesi di browser akan dihapus.

### Melihat dan Mencari Katalog

1. Buka halaman utama **Catalog**.
2. Semua media yang tersimpan ditampilkan sebagai kartu.
3. Ketik judul pada kolom pencarian, lalu tekan **Search**.
4. Tekan **Reset** untuk menampilkan kembali seluruh katalog.
5. Pencarian dapat digunakan tanpa login.

### Menambah dan Menghapus Koleksi

1. Login menggunakan akun berperan `user` atau `creator`.
2. Pada halaman **Catalog**, tekan **+ Add to Collection** pada kartu media yang diinginkan.
3. Media yang ditambahkan akan muncul pada bagian **My Collection**.
4. Tekan **Remove** pada kartu di **My Collection** untuk menghapusnya.
5. Media yang sama tidak dapat ditambahkan dua kali.

### Creator Studio

Fitur ini hanya dapat diakses oleh akun yang memilih peran `creator`.

1. Login menggunakan akun `creator`.
2. Buka menu **Creator Studio** pada navigasi.
3. Isi form media pada bagian **Add New Media**:
   - Judul dan genre wajib diisi.
   - Jenis, rating, durasi, sutradara, platform, developer, dan cover image bersifat opsional sesuai jenis media.
   - Cover image harus berformat JPG, JPEG, PNG, atau WEBP dengan ukuran maksimal 2 MB.
4. Tekan **Save Media** untuk membuat media baru.
5. Pada tabel **Published Media**, tekan **Edit** untuk mengisi form dengan data lama, ubah data yang diperlukan, lalu tekan **Update Media**.
6. Tekan **Cancel Edit** untuk membatalkan perubahan.
7. Tekan **Delete** untuk menghapus media beserta cover image-nya.

Akun `user` yang membuka halaman Creator Studio akan mendapatkan pesan akses ditolak dan tidak dapat menggunakan CRUD media.

## Ringkasan API

Dokumentasi endpoint lengkap tersedia di:

- [FlipPlayLaravel/API.md](./FlipPlayLaravel/API.md)
- [FlipPlayLaravel/FlipPlay_API.postman_collection.json](./FlipPlayLaravel/FlipPlay_API.postman_collection.json)

Contoh endpoint utama:

| Metode | Endpoint | Keterangan |
|---|---|---|
| `POST` | `/api/auth/register` | Registrasi akun |
| `POST` | `/api/auth/login` | Login dan memperoleh JWT |
| `GET` | `/api/auth/me` | Profil pengguna aktif |
| `POST` | `/api/auth/logout` | Logout |
| `GET` | `/api/media` | Melihat dan mencari katalog |
| `GET/POST/DELETE` | `/api/users/{user}/collection` | Melihat atau mengubah koleksi pribadi |
| `GET/POST/PATCH/DELETE` | `/api/creator-studio/media` | CRUD media untuk akun creator |

Endpoint yang dilindungi memerlukan header:

```http
Authorization: Bearer <jwt_token>
```

## Pengujian

Jalankan pengujian backend dari folder backend:

```powershell
cd .\FlipPlayLaravel
php artisan test
```
