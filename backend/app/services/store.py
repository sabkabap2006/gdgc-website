"""Database & authentication backends (Firebase Auth + Firestore, with local SQLite fallback)."""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import sqlite3
import threading
import time
import uuid
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from typing import Protocol

import httpx

from ..core.config import BACKEND_DIR, Settings
from ..schemas import (
    AdminMemberListResponse,
    AdminMemberStats,
    AdminProfile,
    AuthResponse,
    MemberProfile,
    MemberRegisterRequest,
    MemberStatusType,
    RoleType,
)


class BackendError(Exception):
    """Domain error translated into HTTP responses by FastAPI."""

    def __init__(self, status_code: int, detail: str) -> None:
        super().__init__(detail)
        self.status_code = status_code
        self.detail = detail


class AuthenticatedActor:
    """Verified caller identity extracted from a Bearer token."""

    def __init__(self, uid: str, email: str, role: RoleType) -> None:
        self.uid = uid
        self.email = email
        self.role = role


class AuthStore(Protocol):
    """Storage and authentication contract implemented by Firebase and local backends."""

    mode_name: str
    firebase_configured: bool

    def register_member(self, payload: MemberRegisterRequest) -> AuthResponse: ...
    def login_member(self, email: str, password: str) -> AuthResponse: ...
    def login_admin(self, email: str, password: str) -> AuthResponse: ...
    def verify_token(self, token: str) -> AuthenticatedActor: ...
    def get_member_profile(self, uid: str) -> MemberProfile: ...
    def list_members(self) -> AdminMemberListResponse: ...
    def update_member_status(self, uid: str, status: MemberStatusType) -> MemberProfile: ...


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _build_stats(members: list[MemberProfile]) -> AdminMemberStats:
    return AdminMemberStats(
        total=len(members),
        by_track=dict(Counter(member.track for member in members)),
        by_year=dict(Counter(member.year for member in members)),
        by_department=dict(Counter(member.department for member in members)),
        by_status=dict(Counter(member.status for member in members)),
    )


class FirebaseBackend:
    """Production backend powered by Firebase Authentication and Cloud Firestore."""

    mode_name = "firebase"
    firebase_configured = True

    def __init__(self, settings: Settings, app_name: str = "gdgc-msit-backend") -> None:
        import firebase_admin
        from firebase_admin import auth as fb_auth
        from firebase_admin import credentials, firestore

        self._settings = settings
        self._fb_auth = fb_auth

        try:
            self._app = firebase_admin.get_app(app_name)
        except ValueError:
            cred = self._build_credential(credentials)
            options = {"projectId": settings.firebase_project_id} if settings.firebase_project_id else None
            self._app = firebase_admin.initialize_app(credential=cred, options=options, name=app_name)

        self._db = firestore.client(app=self._app)

    def _build_credential(self, credentials_module):
        if self._settings.firebase_credentials_json:
            info = json.loads(self._settings.firebase_credentials_json)
            return credentials_module.Certificate(info)
        if self._settings.firebase_service_account_path:
            path = Path(self._settings.firebase_service_account_path)
            if not path.is_absolute():
                path = (BACKEND_DIR / path).resolve()
            if not path.exists():
                raise RuntimeError(f"Firebase service account file not found: {path}")
            return credentials_module.Certificate(str(path))
        if os.getenv("GOOGLE_APPLICATION_CREDENTIALS"):
            return credentials_module.ApplicationDefault()
        if self._settings.firestore_emulator_host:
            return None
        raise RuntimeError("No Firebase credentials configured.")

    def _verify_id_token(self, id_token: str) -> dict:
        try:
            return self._fb_auth.verify_id_token(id_token, app=self._app, clock_skew_seconds=10)
        except Exception as exc:
            raise BackendError(401, "Invalid or expired authentication token.") from exc

    def _sign_in_with_password(self, email: str, password: str) -> tuple[str, int]:
        emulator_host = self._settings.firebase_auth_emulator_host
        api_key = self._settings.firebase_web_api_key

        if emulator_host:
            endpoint = (
                f"http://{emulator_host}/identitytoolkit.googleapis.com/v1/"
                f"accounts:signInWithPassword?key={api_key or 'fake-api-key'}"
            )
        elif api_key:
            endpoint = f"https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key={api_key}"
        else:
            raise BackendError(
                503,
                "FIREBASE_WEB_API_KEY is not configured. Add it to backend/.env to enable Firebase password sign-in.",
            )

        try:
            response = httpx.post(
                endpoint,
                json={"email": email, "password": password, "returnSecureToken": True},
                timeout=10.0,
            )
        except httpx.HTTPError as exc:
            raise BackendError(502, f"Unable to reach Firebase Authentication: {exc}") from exc

        if response.status_code != 200:
            message = ""
            try:
                message = response.json().get("error", {}).get("message", "")
            except ValueError:
                message = ""
            if message in {"EMAIL_NOT_FOUND", "INVALID_PASSWORD", "INVALID_LOGIN_CREDENTIALS"}:
                raise BackendError(401, "Invalid email or password.")
            if message == "USER_DISABLED":
                raise BackendError(403, "This account has been disabled.")
            if message == "OPERATION_NOT_ALLOWED":
                raise BackendError(503, "Email/Password sign-in is disabled in Firebase Authentication.")
            if "API_KEY_INVALID" in message or "API key not valid" in message:
                raise BackendError(503, "Server Firebase Web API key is invalid or misconfigured.")
            raise BackendError(401, message or "Authentication failed.")

        data = response.json()
        return data["idToken"], int(data.get("expiresIn", 3600))

    def _is_admin_record(self, uid: str, email: str, claims: dict) -> bool:
        if claims.get("role") == "admin":
            return True
        if email.lower() in self._settings.admin_emails:
            return True
        admin_doc = self._db.collection("admins").document(uid).get()
        if admin_doc.exists:
            data = admin_doc.to_dict() or {}
            return data.get("active", True) is True
        return False

    def register_member(self, payload: MemberRegisterRequest) -> AuthResponse:
        if payload.email in self._settings.admin_emails:
            raise BackendError(403, "This email is reserved for chapter administrators.")

        try:
            self._fb_auth.get_user_by_email(payload.email, app=self._app)
            raise BackendError(409, "An account with this email is already registered.")
        except self._fb_auth.UserNotFoundError:
            pass

        user_record = self._fb_auth.create_user(
            email=payload.email,
            password=payload.password,
            display_name=payload.full_name,
            app=self._app,
        )
        try:
            self._fb_auth.set_custom_user_claims(user_record.uid, {"role": "member"}, app=self._app)
            profile = MemberProfile(
                uid=user_record.uid,
                full_name=payload.full_name,
                email=payload.email,
                phone=payload.phone,
                student_id=payload.student_id,
                department=payload.department,
                year=payload.year,
                track=payload.track,
                profile_url=payload.profile_url,
                motivation=payload.motivation,
                role="member",
                status="active",
                created_at=_utc_now_iso(),
            )
            self._db.collection("members").document(user_record.uid).set(profile.model_dump())
        except Exception as exc:
            self._fb_auth.delete_user(user_record.uid, app=self._app)
            raise BackendError(500, f"Failed to persist member registration in Firestore: {exc}") from exc

        id_token, expires_in = self._sign_in_with_password(payload.email, payload.password)
        return AuthResponse(
            access_token=id_token,
            expires_in=expires_in,
            role="member",
            backend_mode=self.mode_name,
            user=profile,
        )

    def login_member(self, email: str, password: str) -> AuthResponse:
        id_token, expires_in = self._sign_in_with_password(email, password)
        decoded = self._verify_id_token(id_token)
        uid = decoded["uid"]
        doc = self._db.collection("members").document(uid).get()
        if not doc.exists:
            if self._is_admin_record(uid, email, decoded):
                raise BackendError(403, "Administrator accounts must sign in via the Admin Login portal.")
            raise BackendError(404, "Member profile not found in Firestore.")
        profile = MemberProfile.model_validate(doc.to_dict())
        return AuthResponse(
            access_token=id_token,
            expires_in=expires_in,
            role="member",
            backend_mode=self.mode_name,
            user=profile,
        )

    def login_admin(self, email: str, password: str) -> AuthResponse:
        id_token, expires_in = self._sign_in_with_password(email, password)
        decoded = self._verify_id_token(id_token)
        uid = decoded["uid"]
        resolved_email = (decoded.get("email") or email).lower()

        if not self._is_admin_record(uid, resolved_email, decoded):
            raise BackendError(403, "Access denied: this account does not have administrator privileges.")

        if decoded.get("role") != "admin":
            self._fb_auth.set_custom_user_claims(uid, {"role": "admin"}, app=self._app)

        admin_doc = self._db.collection("admins").document(uid).get()
        admin_data = admin_doc.to_dict() if admin_doc.exists else {}
        admin_profile = AdminProfile(
            uid=uid,
            email=resolved_email,
            full_name=(admin_data or {}).get("full_name") or decoded.get("name") or "Chapter Admin",
        )
        return AuthResponse(
            access_token=id_token,
            expires_in=expires_in,
            role="admin",
            backend_mode=self.mode_name,
            user=admin_profile,
        )

    def verify_token(self, token: str) -> AuthenticatedActor:
        decoded = self._verify_id_token(token)
        uid = decoded["uid"]
        email = (decoded.get("email") or "").lower()
        role: RoleType = "admin" if self._is_admin_record(uid, email, decoded) else "member"
        return AuthenticatedActor(uid=uid, email=email, role=role)

    def get_member_profile(self, uid: str) -> MemberProfile:
        doc = self._db.collection("members").document(uid).get()
        if not doc.exists:
            raise BackendError(404, "Member profile not found.")
        return MemberProfile.model_validate(doc.to_dict())

    def list_members(self) -> AdminMemberListResponse:
        docs = self._db.collection("members").stream()
        members = [MemberProfile.model_validate(doc.to_dict()) for doc in docs]
        members.sort(key=lambda m: m.created_at, reverse=True)
        return AdminMemberListResponse(
            total=len(members),
            members=members,
            stats=_build_stats(members),
            backend_mode=self.mode_name,
        )

    def update_member_status(self, uid: str, status: MemberStatusType) -> MemberProfile:
        ref = self._db.collection("members").document(uid)
        doc = ref.get()
        if not doc.exists:
            raise BackendError(404, "Member not found.")
        ref.update({"status": status})
        updated = ref.get().to_dict()
        return MemberProfile.model_validate(updated)


class LocalDevBackend:
    """SQLite-backed fallback for local development when Firebase credentials are not yet configured."""

    mode_name = "local-dev-fallback"
    firebase_configured = False

    def __init__(self, settings: Settings) -> None:
        self._settings = settings
        self._db_path = settings.local_db_path
        self._db_path.parent.mkdir(parents=True, exist_ok=True)
        self._lock = threading.Lock()
        self._init_db()
        self._ensure_seed_admin()

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self._db_path, check_same_thread=False)
        conn.row_factory = sqlite3.Row
        return conn

    def _init_db(self) -> None:
        with self._lock, self._connect() as conn:
            conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS users (
                    uid TEXT PRIMARY KEY,
                    email TEXT UNIQUE NOT NULL,
                    password_hash TEXT NOT NULL,
                    role TEXT NOT NULL,
                    full_name TEXT NOT NULL,
                    created_at TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS members (
                    uid TEXT PRIMARY KEY REFERENCES users(uid) ON DELETE CASCADE,
                    full_name TEXT NOT NULL,
                    email TEXT UNIQUE NOT NULL,
                    phone TEXT NOT NULL,
                    student_id TEXT NOT NULL,
                    department TEXT NOT NULL,
                    year TEXT NOT NULL,
                    track TEXT NOT NULL,
                    profile_url TEXT NOT NULL DEFAULT '',
                    motivation TEXT NOT NULL DEFAULT '',
                    role TEXT NOT NULL DEFAULT 'member',
                    status TEXT NOT NULL DEFAULT 'active',
                    created_at TEXT NOT NULL
                );
                """
            )

    def _ensure_seed_admin(self) -> None:
        if not self._settings.local_admin_email or not self._settings.local_admin_password:
            return
        with self._lock, self._connect() as conn:
            existing = conn.execute("SELECT uid FROM users WHERE role = 'admin' LIMIT 1").fetchone()
            if existing:
                return
            uid = f"admin_{uuid.uuid4().hex[:16]}"
            conn.execute(
                "INSERT INTO users (uid, email, password_hash, role, full_name, created_at) VALUES (?, ?, ?, 'admin', ?, ?)",
                (
                    uid,
                    self._settings.local_admin_email,
                    self._hash_password(self._settings.local_admin_password),
                    "GDGC MSIT Admin",
                    _utc_now_iso(),
                ),
            )
            conn.commit()

    @staticmethod
    def _hash_password(password: str) -> str:
        salt = os.urandom(16)
        derived = hashlib.scrypt(password.encode("utf-8"), salt=salt, n=16384, r=8, p=1)
        return f"scrypt${salt.hex()}${derived.hex()}"

    @staticmethod
    def _verify_password(password: str, stored: str) -> bool:
        try:
            algo, salt_hex, hash_hex = stored.split("$", 2)
            if algo != "scrypt":
                return False
            derived = hashlib.scrypt(password.encode("utf-8"), salt=bytes.fromhex(salt_hex), n=16384, r=8, p=1)
            return hmac.compare_digest(derived.hex(), hash_hex)
        except Exception:
            return False

    def _issue_token(self, uid: str, email: str, role: RoleType, ttl: int = 3600) -> str:
        header = base64.urlsafe_b64encode(json.dumps({"alg": "HS256", "typ": "JWT"}).encode()).rstrip(b"=").decode()
        payload_data = {"uid": uid, "email": email, "role": role, "exp": int(time.time()) + ttl}
        payload = base64.urlsafe_b64encode(json.dumps(payload_data).encode()).rstrip(b"=").decode()
        signing_input = f"{header}.{payload}".encode()
        sig = hmac.new(self._settings.app_secret.encode("utf-8"), signing_input, hashlib.sha256).digest()
        sig_b64 = base64.urlsafe_b64encode(sig).rstrip(b"=").decode()
        return f"{header}.{payload}.{sig_b64}"

    def _decode_token(self, token: str) -> dict:
        try:
            header_b64, payload_b64, sig_b64 = token.split(".", 2)
            signing_input = f"{header_b64}.{payload_b64}".encode()
            expected_sig = hmac.new(self._settings.app_secret.encode("utf-8"), signing_input, hashlib.sha256).digest()
            actual_sig = base64.urlsafe_b64decode(sig_b64 + "=" * (-len(sig_b64) % 4))
            if not hmac.compare_digest(expected_sig, actual_sig):
                raise ValueError("Invalid signature")
            payload = json.loads(base64.urlsafe_b64decode(payload_b64 + "=" * (-len(payload_b64) % 4)))
            if int(payload.get("exp", 0)) < int(time.time()):
                raise ValueError("Token expired")
            return payload
        except Exception as exc:
            raise BackendError(401, "Invalid or expired authentication token.") from exc

    def register_member(self, payload: MemberRegisterRequest) -> AuthResponse:
        if payload.email in self._settings.admin_emails or payload.email == self._settings.local_admin_email:
            raise BackendError(403, "This email is reserved for chapter administrators.")

        uid = f"mem_{uuid.uuid4().hex[:16]}"
        created_at = _utc_now_iso()
        profile = MemberProfile(
            uid=uid,
            full_name=payload.full_name,
            email=payload.email,
            phone=payload.phone,
            student_id=payload.student_id,
            department=payload.department,
            year=payload.year,
            track=payload.track,
            profile_url=payload.profile_url,
            motivation=payload.motivation,
            role="member",
            status="active",
            created_at=created_at,
        )

        with self._lock, self._connect() as conn:
            existing = conn.execute("SELECT 1 FROM users WHERE email = ?", (payload.email,)).fetchone()
            if existing:
                raise BackendError(409, "An account with this email is already registered.")
            conn.execute(
                "INSERT INTO users (uid, email, password_hash, role, full_name, created_at) VALUES (?, ?, ?, 'member', ?, ?)",
                (uid, payload.email, self._hash_password(payload.password), payload.full_name, created_at),
            )
            conn.execute(
                """
                INSERT INTO members (
                    uid, full_name, email, phone, student_id, department, year, track,
                    profile_url, motivation, role, status, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'member', 'active', ?)
                """,
                (
                    uid,
                    profile.full_name,
                    profile.email,
                    profile.phone,
                    profile.student_id,
                    profile.department,
                    profile.year,
                    profile.track,
                    profile.profile_url,
                    profile.motivation,
                    created_at,
                ),
            )
            conn.commit()

        token = self._issue_token(uid, profile.email, "member")
        return AuthResponse(
            access_token=token,
            expires_in=3600,
            role="member",
            backend_mode=self.mode_name,
            user=profile,
        )

    def login_member(self, email: str, password: str) -> AuthResponse:
        with self._lock, self._connect() as conn:
            user = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
            if not user or not self._verify_password(password, user["password_hash"]):
                raise BackendError(401, "Invalid email or password.")
            if user["role"] == "admin":
                raise BackendError(403, "Administrator accounts must sign in via the Admin Login portal.")
            member = conn.execute("SELECT * FROM members WHERE uid = ?", (user["uid"],)).fetchone()
            if not member:
                raise BackendError(404, "Member profile not found.")
            profile = MemberProfile.model_validate(dict(member))

        token = self._issue_token(profile.uid, profile.email, "member")
        return AuthResponse(
            access_token=token,
            expires_in=3600,
            role="member",
            backend_mode=self.mode_name,
            user=profile,
        )

    def login_admin(self, email: str, password: str) -> AuthResponse:
        with self._lock, self._connect() as conn:
            user = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
            if not user or not self._verify_password(password, user["password_hash"]):
                raise BackendError(401, "Invalid email or password.")
            if user["role"] != "admin":
                raise BackendError(403, "Access denied: this account does not have administrator privileges.")
            admin_profile = AdminProfile(uid=user["uid"], email=user["email"], full_name=user["full_name"])

        token = self._issue_token(admin_profile.uid, admin_profile.email, "admin")
        return AuthResponse(
            access_token=token,
            expires_in=3600,
            role="admin",
            backend_mode=self.mode_name,
            user=admin_profile,
        )

    def verify_token(self, token: str) -> AuthenticatedActor:
        payload = self._decode_token(token)
        uid = str(payload.get("uid", ""))
        email = str(payload.get("email", "")).lower()
        role = payload.get("role")
        if role not in ("member", "admin") or not uid:
            raise BackendError(401, "Invalid authentication token.")
        with self._lock, self._connect() as conn:
            user = conn.execute("SELECT role FROM users WHERE uid = ?", (uid,)).fetchone()
            if not user or user["role"] != role:
                raise BackendError(401, "Authentication session is no longer valid.")
        return AuthenticatedActor(uid=uid, email=email, role=role)

    def get_member_profile(self, uid: str) -> MemberProfile:
        with self._lock, self._connect() as conn:
            row = conn.execute("SELECT * FROM members WHERE uid = ?", (uid,)).fetchone()
            if not row:
                raise BackendError(404, "Member profile not found.")
            return MemberProfile.model_validate(dict(row))

    def list_members(self) -> AdminMemberListResponse:
        with self._lock, self._connect() as conn:
            rows = conn.execute("SELECT * FROM members ORDER BY created_at DESC").fetchall()
            members = [MemberProfile.model_validate(dict(row)) for row in rows]
        return AdminMemberListResponse(
            total=len(members),
            members=members,
            stats=_build_stats(members),
            backend_mode=self.mode_name,
        )

    def update_member_status(self, uid: str, status: MemberStatusType) -> MemberProfile:
        with self._lock, self._connect() as conn:
            cursor = conn.execute("UPDATE members SET status = ? WHERE uid = ?", (status, uid))
            if cursor.rowcount == 0:
                raise BackendError(404, "Member not found.")
            conn.commit()
            row = conn.execute("SELECT * FROM members WHERE uid = ?", (uid,)).fetchone()
            return MemberProfile.model_validate(dict(row))


def create_store(settings: Settings) -> AuthStore:
    """Instantiate the configured backend (Firebase or local dev fallback)."""
    mode = settings.backend_mode
    if mode == "firebase":
        return FirebaseBackend(settings)
    if mode == "local":
        return LocalDevBackend(settings)
    if mode == "auto":
        if settings.has_firebase_config:
            return FirebaseBackend(settings)
        return LocalDevBackend(settings)
    raise ValueError(f"Unsupported BACKEND_MODE: {mode}")
