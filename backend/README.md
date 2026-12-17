# GDGC MSIT FastAPI + Firebase Backend

This backend connects the GDGC MSIT website to **Firebase Authentication** and **Cloud Firestore** via **FastAPI**.

## Endpoints

- `GET /api/health` — Backend status and active storage mode (`firebase` or `local-dev-fallback`)
- `POST /api/auth/register` — Register a new GDGC MSIT member (Firebase Auth user + Firestore `members/{uid}` document)
- `POST /api/auth/login` — Sign in as a registered member
- `GET /api/auth/me` — Fetch the authenticated member's profile
- `POST /api/admin/login` — Restricted administrator login (requires `role == "admin"` claim, `admins/{uid}` record, or `ADMIN_EMAILS`)
- `GET /api/admin/me` — Verify the authenticated administrator
- `GET /api/admin/members` — View all registered members and summary stats (admin-only)
- `PATCH /api/admin/members/{uid}/status` — Update a member's status (`active`, `pending`, `inactive`) (admin-only)

## Setup with Cloud Firebase

1. Copy `.env.example` to `.env` inside `backend/`:
   ```sh
   cp backend/.env.example backend/.env
   ```
2. In Firebase Console:
   - Enable **Authentication → Email/Password**.
   - Create a **Cloud Firestore** database and deploy `backend/firebase/firestore.rules`.
   - Download a Service Account JSON (`Project Settings → Service Accounts → Generate new private key`) to `backend/serviceAccountKey.json`.
   - Copy your **Web API Key** (`Project Settings → General`) into `FIREBASE_WEB_API_KEY`.
3. Update `backend/.env`:
   ```env
   BACKEND_MODE=firebase
   FIREBASE_SERVICE_ACCOUNT_PATH=./serviceAccountKey.json
   FIREBASE_WEB_API_KEY=your-web-api-key
   ADMIN_EMAILS=admin@gdgcmsit.dev
   ```
4. Seed your authorized admin user in Firebase:
   ```sh
   backend/.venv/bin/python backend/scripts/seed_admin.py --email admin@gdgcmsit.dev --password "YourStrongPassword"
   ```

## Running Locally

Start FastAPI (port `8000`) and Vite (port `5173`, proxies `/api` to `8000`) from the project root:

```sh
npm run dev:backend
npm run dev:frontend
```

If Firebase credentials are not configured yet (`BACKEND_MODE=auto`), the backend runs in local SQLite dev fallback (`backend/local_dev.db`) using the `LOCAL_ADMIN_EMAIL` / `LOCAL_ADMIN_PASSWORD` values in `backend/.env.example` so you can test the entire member & admin flow immediately.
