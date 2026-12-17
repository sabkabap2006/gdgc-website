"""CLI helper to create or promote an authorized GDGC MSIT admin user in Firebase."""

from __future__ import annotations

import argparse
import sys
from datetime import datetime, timezone
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core.config import load_settings
from app.services.store import FirebaseBackend


def main() -> None:
    parser = argparse.ArgumentParser(description="Create or promote a GDGC MSIT admin user in Firebase.")
    parser.add_argument("--email", required=True, help="Admin email address")
    parser.add_argument("--password", required=True, help="Admin password (min 8 chars)")
    parser.add_argument("--name", default="GDGC MSIT Admin", help="Admin display name")
    args = parser.parse_args()

    settings = load_settings()
    if not settings.has_firebase_config:
        raise SystemExit(
            "Firebase credentials are not configured. Set FIREBASE_SERVICE_ACCOUNT_PATH or "
            "FIRESTORE_EMULATOR_HOST in backend/.env first."
        )

    backend = FirebaseBackend(settings)
    fb_auth = backend._fb_auth
    app = backend._app
    email = args.email.strip().lower()

    try:
        user = fb_auth.get_user_by_email(email, app=app)
        fb_auth.update_user(user.uid, password=args.password, display_name=args.name, app=app)
        action = "Updated existing Firebase user"
    except fb_auth.UserNotFoundError:
        user = fb_auth.create_user(email=email, password=args.password, display_name=args.name, app=app)
        action = "Created new Firebase user"

    fb_auth.set_custom_user_claims(user.uid, {"role": "admin"}, app=app)
    backend._db.collection("admins").document(user.uid).set(
        {
            "uid": user.uid,
            "email": email,
            "full_name": args.name,
            "role": "admin",
            "active": True,
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }
    )
    print(f"{action} and granted admin role: {email} (uid={user.uid})")


if __name__ == "__main__":
    main()
