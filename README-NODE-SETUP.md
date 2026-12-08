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

If you already created the database using an older version of the schema, run `database/migrations/2026-12-interactive-data.sql` once to add the interactive profile, book, report, announcement, and support tables/columns. Do not run that one-time migration after importing the updated schema into a new database.

Existing databases also need `database/migrations/2026-12-resource-covers.sql` to add optional resource cover photos.

## 2. Configure environment variables
1. Copy `.env.example` to a new file named `.env`.
2. For a standard XAMPP installation, use:
   - `DB_HOST=127.0.0.1`
   - `DB_PORT=3306`
   - `DB_USER=root`
   - `DB_PASSWORD=` (blank only if your local XAMPP root account has no password)
   - `DB_NAME=campus_resource_hub`
3. Generate a long random `SESSION_SECRET`.
4. `IBA_EMAIL_DOMAINS` defaults to `iba-suk.edu.pk`. If your institution uses more than one official domain, list them comma-separated.
5. Configure Gmail SMTP:
   - Enable 2-Step Verification on the Google account.
   - Create a Google App Password.
   - Set `SMTP_USER` to the Gmail address.
   - Set `SMTP_PASS` to the 16-character App Password (spaces may be omitted).
   - Never commit `.env` or share the App Password.

Gmail SMTP uses port 587 with STARTTLS (`SMTP_SECURE=false`).
Signup requires a six-digit email verification code. Configure valid SMTP credentials before requesting a code; it expires after 10 minutes and can be entered up to five times.

## 3. Install and run
```bash
npm install
npm run dev
```
Open http://localhost:3000/landing-page.html.

## 4. Initial administrator
Public registration always creates a student account. To promote your own account after registering, run this query in phpMyAdmin (replace the email):
```sql
UPDATE users SET role = 'admin' WHERE email = 'your-official-email@iba-suk.edu.pk';
```
Log in with that same account email and password; there is no separate or hard-coded admin password. The login API reads the role from MySQL and redirects admins to `admin.html`. Log out and back in after promoting the account so the new role is loaded into the session.

## 5. API endpoints currently included
- `POST /api/auth/signup-otp`
- `POST /api/auth/verify-signup-otp`
- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `POST /api/auth/forgot-password`
- `POST /api/auth/reset-password`
- `GET /api/users/profile`
- `PUT /api/users/profile`
- `GET /api/users/profile-photo`
- `POST /api/users/profile-photo` (multipart form; file field: `photo`)
- `POST /api/users/password`
- `GET /api/users/preferences`
- `PUT /api/users/preferences`
- `GET /api/users/notifications`
- `PATCH /api/users/notifications/:id/read`
- `GET /api/users/reports`
- `POST /api/users/reports`
- `POST /api/users/support-messages`
- `GET /api/users/bookmarks`
- `PUT /api/users/bookmarks/:id`
- `DELETE /api/users/bookmarks/:id`
- `GET /api/admin/overview`
- `GET /api/admin/:section`
- `PATCH /api/admin/:section/:id`
- `POST /api/admin/announcements`
- `GET /api/announcements`
- `GET /api/resources/categories`
- `GET /api/resources` (approved resources)
- `GET /api/resources/mine`
- `POST /api/resources` (multipart form; file field: `resourceFile`)
- `GET /api/resources/:id/download`
- `GET /api/resources/admin/pending`
- `PATCH /api/resources/admin/:id/review`
- `GET /api/books`
- `POST /api/books`
- `GET /api/books/:id`
- `GET /api/books/requests/mine`
- `POST /api/books/:id/requests`
- `PATCH /api/books/requests/:id/respond`
- `PATCH /api/books/requests/:id/cancel`
- `PATCH /api/books/requests/:id/return`
- `GET /api/health`

All API routes except login, registration, password reset, and health require an authenticated session. Admin review routes require the admin role.

## Important notes
- Interactive dashboard, resource, book, settings, report, support, notification, and admin data is loaded from MySQL through these APIs. Informational page copy remains static.
- Existing installations must run the one-time migration described above before using the new profile, report, book, announcement, and support workflows.
- Uploaded documents and profile photos are stored under `uploads`; the database stores their metadata and paths. Do not expose the uploads folder through static hosting.
- For production deployment, use HTTPS, a strong session secret, secure cookie settings, backups, and a proper SMTP account configuration.


## Password reset
The login page's Forgot Password form emails a time-limited link. The link opens `reset-password.html`, where the user chooses a new password. Reset tokens are stored as SHA-256 hashes and expire after 30 minutes.
