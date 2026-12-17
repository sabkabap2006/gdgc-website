"""Configuration loader for the GDGC MSIT FastAPI + Firebase backend."""

from __future__ import annotations

import os
import secrets
from dataclasses import dataclass
from pathlib import Path
from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent.parent
load_dotenv(BACKEND_DIR / ".env")


@dataclass(frozen=True)
class Settings:
    """Application runtime settings resolved from environment variables."""

    backend_mode: str
    firebase_service_account_path: str
    firebase_credentials_json: str
    firebase_project_id: str
    firebase_web_api_key: str
    firestore_emulator_host: str
    firebase_auth_emulator_host: str
    admin_emails: frozenset[str]
    local_db_path: Path
    local_admin_email: str
    local_admin_password: str
    app_secret: str
    cors_origins: tuple[str, ...]

    @property
    def has_firebase_config(self) -> bool:
        """Return True when Firebase credentials or emulator settings are configured."""
        return bool(
            self.firebase_service_account_path
            or self.firebase_credentials_json
            or self.firestore_emulator_host
            or os.getenv("GOOGLE_APPLICATION_CREDENTIALS")
        )


def _parse_csv(raw: str) -> tuple[str, ...]:
    return tuple(item.strip() for item in raw.split(",") if item.strip())


def load_settings() -> Settings:
    """Load settings from environment variables with sensible local defaults."""
    raw_db = os.getenv("LOCAL_DB_PATH", "./local_dev.db").strip() or "./local_dev.db"
    db_path = Path(raw_db)
    if not db_path.is_absolute():
        db_path = (BACKEND_DIR / db_path).resolve()

    admin_emails = frozenset(email.lower() for email in _parse_csv(os.getenv("ADMIN_EMAILS", "admin@gdgcmsit.dev")))
    cors = _parse_csv(os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"))

    return Settings(
        backend_mode=os.getenv("BACKEND_MODE", "auto").strip().lower() or "auto",
        firebase_service_account_path=os.getenv("FIREBASE_SERVICE_ACCOUNT_PATH", "").strip(),
        firebase_credentials_json=os.getenv("FIREBASE_CREDENTIALS_JSON", "").strip(),
        firebase_project_id=os.getenv("FIREBASE_PROJECT_ID", "").strip(),
        firebase_web_api_key=os.getenv("FIREBASE_WEB_API_KEY", "").strip(),
        firestore_emulator_host=os.getenv("FIRESTORE_EMULATOR_HOST", "").strip(),
        firebase_auth_emulator_host=os.getenv("FIREBASE_AUTH_EMULATOR_HOST", "").strip(),
        admin_emails=admin_emails,
        local_db_path=db_path,
        local_admin_email=os.getenv("LOCAL_ADMIN_EMAIL", "admin@gdgcmsit.dev").strip().lower(),
        local_admin_password=os.getenv("LOCAL_ADMIN_PASSWORD", "GdgcAdmin#2026"),
        app_secret=os.getenv("APP_SECRET", "").strip() or secrets.token_urlsafe(32),
        cors_origins=cors or ("http://localhost:5173", "http://127.0.0.1:5173"),
    )
