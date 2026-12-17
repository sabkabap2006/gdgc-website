# GDGC MSIT Website

Full-stack project for GDGC MSIT organized into a clean `frontend/` and `backend/` layout.

## Structure

```text
gdgc-website/
├── frontend/                 # React + TypeScript + Vite + Tailwind app
│   ├── public/               # Static images, fonts, favicon
│   └── src/
│       ├── api/              # Typed HTTP client
│       └── components/
│           ├── layout/       # Header, footer, curtain, chapter mark
│           ├── sections/     # Landing page sections
│           └── portal/       # Member registration/login & Admin dashboard
├── backend/                  # FastAPI + Firebase Auth & Cloud Firestore
│   ├── app/
│   │   ├── core/             # Environment config & auth dependencies
│   │   ├── routes/           # Modular API routers (health, auth, admin)
│   │   ├── services/         # Firebase & local dev storage backends
│   │   ├── schemas.py        # Pydantic models & validation
│   │   └── main.py           # FastAPI app entrypoint
│   ├── firebase/             # firebase.json & firestore.rules
│   ├── scripts/              # seed_admin.py CLI
│   └── tests/                # Pytest API & integration tests
└── package.json              # Root workspace scripts
```

## Quick Start

From the project root:

```sh
# 1. Start FastAPI backend (http://127.0.0.1:8000)
npm run dev:backend

# 2. Start Vite frontend (http://localhost:5173, proxies /api -> 8000)
npm run dev:frontend
```

## Verification

```sh
npm run test:backend
npm run typecheck
npm run build
```

## Hosting

- **Frontend (Firebase Hosting)**: Configure `frontend/.env.production` with `VITE_API_BASE_URL=https://<your-render-service>.onrender.com`, select your project inside `frontend/` (`firebase login && firebase use --add`), and run `npm run deploy:frontend`.
- **Backend (Render)**: Deploy `backend/` as a Python Web Service (`pip install -r requirements.txt` / `uvicorn app.main:app --host 0.0.0.0 --port $PORT`) and include `https://<project-id>.web.app,https://<project-id>.firebaseapp.com` in `CORS_ORIGINS`.
