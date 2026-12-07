# Campus Resource Hub — Node.js Backend Setup

This branch adds the Node.js/Express backend foundation while retaining the existing HTML/CSS/JavaScript pages.

## Requirements
- Node.js 18 or newer
- XAMPP with MySQL running
- A Gmail account with 2-Step Verification and a Google App Password

## 1. Create the database
1. Start **Apache** (optional for phpMyAdmin) and **MySQL** from XAMPP.
2. Open phpMyAdmin at http://localhost/phpmyadmin.
3. Select the **Import** tab and import `database/schema.sql`.
4. The script creates the `campus_resource_hub` database and its tables.

Alternatively, run the SQL file from the MySQL command line.

## 2. Configure environment variables
1. Copy `.env.example` to a new file named `.env`.
2. For a standard XAMPP installation, use:
   - `DB_HOST=127.0.0.1`
   - `DB_PORT=3306`
   - `DB_USER=root`
   - `DB_PASSWORD=` (blank only if your local XAMPP root account has no password)
   - `DB_NAME=campus_resource_hub`
3. Generate a long random `SESSION_SECRET`.
4. Set `IBA_EMAIL_DOMAINS` to the official email domain used by your university. The starter default is `iba.edu.pk`; confirm it against your actual student email addresses.
5. Configure Gmail SMTP:
   - Enable 2-Step Verification on the Google account.
   - Create a Google App Password.
   - Set `SMTP_USER` to the Gmail address.
   - Set `SMTP_PASS` to the 16-character App Password (spaces may be omitted).
   - Never commit `.env` or share the App Password.

Gmail SMTP uses port 587 with STARTTLS (`SMTP_SECURE=false`).

## 3. Install and run
```bash
npm install
npm run dev
```
Open http://localhost:3000/landing-page.html.

## 4. Initial administrator
Public registration always creates a student account. To promote your own account after registering, run this query in phpMyAdmin (replace the email):
```sql
UPDATE users SET role = 'admin' WHERE email = 'your-official-email@iba.edu.pk';
```
Log out and log in again so the new role is loaded into your session.

## 5. API endpoints currently included
- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `POST /api/auth/forgot-password`
- `POST /api/auth/reset-password`
- `GET /api/resources/categories`
- `GET /api/resources` (approved resources)
- `GET /api/resources/mine`
- `POST /api/resources` (multipart form; file field: `resourceFile`)
- `GET /api/resources/:id/download`
- `GET /api/resources/admin/pending`
- `PATCH /api/resources/admin/:id/review`
- `GET /api/books`
- `POST /api/books`
- `GET /api/books/requests/mine`
- `POST /api/books/:id/requests`
- `PATCH /api/books/requests/:id/respond`
- `GET /api/health`

All API routes except login, registration, password reset, and health require an authenticated session. Admin review routes require the admin role.

## Additional APIs
- `GET /api/system/dashboard`
- `GET/PATCH /api/system/profile`
- `GET/PUT /api/system/preferences`
- `GET /api/system/notifications` and `PATCH /api/system/notifications/:id/read`
- `POST /api/system/reports` and `GET /api/system/reports/mine`
- `POST /api/system/support`
- Admin: `GET /api/system/admin/overview`, `/users`, `/resources`, `/reports`, `/support`, `/books`, `/book-requests`
- Admin actions: approve/reject resources, suspend/activate student accounts, resolve support tickets, review reports, remove book listings
- Book requests: respond, cancel, and mark returned
- Resource owners: remove their own resource listings
- Password: `POST /api/auth/change-password`

## Important notes
- This is the first backend integration stage. The existing page scripts still need to be migrated from localStorage/demo data to these APIs and tested page-by-page.
- Uploaded documents are stored under `uploads/resources`; the database stores their metadata and path. Do not expose the uploads folder through static hosting.
- For production deployment, use HTTPS, a strong session secret, secure cookie settings, backups, and a proper SMTP account configuration.


## Password reset
The login page's Forgot Password form emails a time-limited link. The link opens `reset-password.html`, where the user chooses a new password. Reset tokens are stored as SHA-256 hashes and expire after 30 minutes.
