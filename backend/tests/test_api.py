"""API tests for member registration, login, and restricted admin endpoints."""

from __future__ import annotations

import sys
from pathlib import Path
from types import SimpleNamespace

import httpx
import pytest
from fastapi.testclient import TestClient

BACKEND_ROOT = Path(__file__).resolve().parent.parent
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.core.config import Settings
from app.main import create_app
from app.services.store import FirebaseBackend, LocalDevBackend


def make_settings(tmp_path: Path, **overrides) -> Settings:
    defaults = dict(
        backend_mode="local",
        firebase_service_account_path="",
        firebase_credentials_json="",
        firebase_project_id="gdgc-msit-test",
        firebase_web_api_key="test-web-api-key",
        firestore_emulator_host="",
        firebase_auth_emulator_host="",
        admin_emails=frozenset({"admin@gdgcmsit.dev"}),
        local_db_path=tmp_path / "test_members.db",
        local_admin_email="admin@gdgcmsit.dev",
        local_admin_password="AdminPassword#123",
        app_secret="test-secret-key-for-hmac",
        cors_origins=("http://localhost:5173",),
    )
    defaults.update(overrides)
    return Settings(**defaults)


def sample_member_payload(email: str = "aarav@msit.edu.in") -> dict[str, str]:
    return {
        "full_name": "Aarav Sen",
        "email": email,
        "password": "StrongPassword#1",
        "phone": "+91 9876543210",
        "student_id": "MSIT-CSE-2024-042",
        "department": "CSE",
        "year": "2nd Year",
        "track": "Web & Cloud",
        "profile_url": "https://github.com/aaravsen",
        "motivation": "Excited to build campus web tools with GDGC MSIT.",
    }


def test_member_registration_login_and_admin_isolation(tmp_path: Path) -> None:
    settings = make_settings(tmp_path)
    app = create_app(store=LocalDevBackend(settings), settings=settings)
    client = TestClient(app)

    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.json()["backend_mode"] == "local-dev-fallback"
    assert client.head("/api/health").status_code == 200

    # 1. Register a member
    reg = client.post("/api/auth/register", json=sample_member_payload())
    assert reg.status_code == 201
    reg_data = reg.json()
    assert reg_data["role"] == "member"
    assert reg_data["user"]["email"] == "aarav@msit.edu.in"
    assert "password" not in reg_data["user"]
    assert "password_hash" not in reg_data["user"]
    member_token = reg_data["access_token"]

    # 2. Duplicate registration fails with 409
    dup = client.post("/api/auth/register", json=sample_member_payload())
    assert dup.status_code == 409

    # 3. Reserved admin email cannot self-register as member
    reserved = client.post("/api/auth/register", json=sample_member_payload(email="admin@gdgcmsit.dev"))
    assert reserved.status_code == 403

    # 4. Member profile requires auth and works with member token
    assert client.get("/api/auth/me").status_code == 401
    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {member_token}"})
    assert me.status_code == 200
    assert me.json()["student_id"] == "MSIT-CSE-2024-042"

    # 5. Member login works and wrong password fails
    bad_login = client.post("/api/auth/login", json={"email": "aarav@msit.edu.in", "password": "wrong"})
    assert bad_login.status_code == 401
    good_login = client.post("/api/auth/login", json={"email": "aarav@msit.edu.in", "password": "StrongPassword#1"})
    assert good_login.status_code == 200
    assert good_login.json()["user"]["full_name"] == "Aarav Sen"

    # 6. Member cannot use admin login or access admin member list
    member_as_admin = client.post("/api/admin/login", json={"email": "aarav@msit.edu.in", "password": "StrongPassword#1"})
    assert member_as_admin.status_code == 403
    unauth_admin = client.get("/api/admin/members")
    assert unauth_admin.status_code == 401
    forbidden_admin = client.get("/api/admin/members", headers={"Authorization": f"Bearer {member_token}"})
    assert forbidden_admin.status_code == 403

    # 7. Authorized admin can sign in and view all registered members
    admin_login = client.post(
        "/api/admin/login",
        json={"email": "admin@gdgcmsit.dev", "password": "AdminPassword#123"},
    )
    assert admin_login.status_code == 200
    admin_token = admin_login.json()["access_token"]
    assert admin_login.json()["role"] == "admin"

    # Register a second member to verify full organized directory
    reg2 = client.post(
        "/api/auth/register",
        json={
            **sample_member_payload(email="priya@msit.edu.in"),
            "full_name": "Priya Roy",
            "student_id": "MSIT-IT-2023-011",
            "department": "IT",
            "year": "3rd Year",
            "track": "AI & Machine Learning",
        },
    )
    assert reg2.status_code == 201

    directory = client.get("/api/admin/members", headers={"Authorization": f"Bearer {admin_token}"})
    assert directory.status_code == 200
    body = directory.json()
    assert body["total"] == 2
    assert {m["email"] for m in body["members"]} == {"aarav@msit.edu.in", "priya@msit.edu.in"}
    assert body["stats"]["by_track"]["Web & Cloud"] == 1
    assert body["stats"]["by_track"]["AI & Machine Learning"] == 1

    # 8. Admin can update member status; member cannot
    uid = body["members"][0]["uid"]
    assert (
        client.patch(
            f"/api/admin/members/{uid}/status",
            json={"status": "pending"},
            headers={"Authorization": f"Bearer {member_token}"},
        ).status_code
        == 403
    )
    updated = client.patch(
        f"/api/admin/members/{uid}/status",
        json={"status": "pending"},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert updated.status_code == 200
    assert updated.json()["status"] == "pending"


def test_validation_rejects_bad_member_fields(tmp_path: Path) -> None:
    settings = make_settings(tmp_path)
    app = create_app(store=LocalDevBackend(settings), settings=settings)
    client = TestClient(app)

    bad_phone = {**sample_member_payload(), "phone": "123"}
    assert client.post("/api/auth/register", json=bad_phone).status_code == 422

    bad_url = {**sample_member_payload(), "profile_url": "javascript:alert(1)"}
    assert client.post("/api/auth/register", json=bad_url).status_code == 422


class _FakeDocSnapshot:
    def __init__(self, data: dict | None) -> None:
        self._data = data
        self.exists = data is not None

    def to_dict(self) -> dict | None:
        return dict(self._data) if self._data is not None else None


class _FakeDocRef:
    def __init__(self, bucket: dict[str, dict], doc_id: str) -> None:
        self._bucket = bucket
        self._doc_id = doc_id

    def get(self) -> _FakeDocSnapshot:
        return _FakeDocSnapshot(self._bucket.get(self._doc_id))

    def set(self, data: dict) -> None:
        self._bucket[self._doc_id] = dict(data)

    def update(self, patch: dict) -> None:
        self._bucket[self._doc_id].update(patch)


class _FakeCollection:
    def __init__(self, bucket: dict[str, dict]) -> None:
        self._bucket = bucket

    def document(self, doc_id: str) -> _FakeDocRef:
        return _FakeDocRef(self._bucket, doc_id)

    def stream(self):
        return [_FakeDocSnapshot(v) for v in self._bucket.values()]


class _FakeFirestore:
    def __init__(self) -> None:
        self.collections: dict[str, dict[str, dict]] = {"members": {}, "admins": {}}

    def collection(self, name: str) -> _FakeCollection:
        return _FakeCollection(self.collections.setdefault(name, {}))


class _UserNotFoundError(Exception):
    pass


class _FakeFirebaseAuth:
    UserNotFoundError = _UserNotFoundError

    def __init__(self) -> None:
        self.users_by_email: dict[str, dict] = {}
        self.users_by_uid: dict[str, dict] = {}
        self.claims: dict[str, dict] = {}

    def get_user_by_email(self, email: str, app=None):
        if email not in self.users_by_email:
            raise _UserNotFoundError(email)
        return SimpleNamespace(**self.users_by_email[email])

    def create_user(self, email: str, password: str, display_name: str, app=None):
        uid = f"fb_{len(self.users_by_uid) + 1}"
        rec = {"uid": uid, "email": email, "password": password, "name": display_name}
        self.users_by_email[email] = rec
        self.users_by_uid[uid] = rec
        return SimpleNamespace(**rec)

    def set_custom_user_claims(self, uid: str, claims: dict, app=None) -> None:
        self.claims[uid] = dict(claims)

    def delete_user(self, uid: str, app=None) -> None:
        rec = self.users_by_uid.pop(uid, None)
        if rec:
            self.users_by_email.pop(rec["email"], None)

    def verify_id_token(self, token: str, app=None, clock_skew_seconds: int = 0) -> dict:
        if not token.startswith("idtok:"):
            raise ValueError("Bad token")
        uid = token.split(":", 1)[1]
        rec = self.users_by_uid.get(uid)
        if not rec:
            raise ValueError("Unknown user")
        claims = self.claims.get(uid, {})
        return {"uid": uid, "email": rec["email"], "name": rec["name"], **claims}


def test_firebase_backend_integration(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    settings = make_settings(tmp_path, backend_mode="firebase")
    fake_auth = _FakeFirebaseAuth()
    fake_db = _FakeFirestore()

    # Seed an authorized Firebase admin
    admin_rec = fake_auth.create_user("admin@gdgcmsit.dev", "FirebaseAdmin#1", "Chapter Lead")
    fake_auth.set_custom_user_claims(admin_rec.uid, {"role": "admin"})
    fake_db.collection("admins").document(admin_rec.uid).set(
        {"uid": admin_rec.uid, "email": "admin@gdgcmsit.dev", "full_name": "Chapter Lead", "active": True}
    )

    backend = FirebaseBackend.__new__(FirebaseBackend)
    backend._settings = settings
    backend._fb_auth = fake_auth
    backend._app = object()
    backend._db = fake_db

    def fake_httpx_post(url: str, json: dict, timeout: float):
        rec = fake_auth.users_by_email.get(json["email"])
        if not rec or rec["password"] != json["password"]:
            return httpx.Response(400, json={"error": {"message": "INVALID_LOGIN_CREDENTIALS"}})
        return httpx.Response(200, json={"idToken": f"idtok:{rec['uid']}", "expiresIn": "3600"})

    monkeypatch.setattr(httpx, "post", fake_httpx_post)

    app = create_app(store=backend, settings=settings)
    client = TestClient(app)

    assert client.get("/api/health").json() == {
        "status": "ok",
        "backend_mode": "firebase",
        "firebase_configured": True,
    }

    reg = client.post("/api/auth/register", json=sample_member_payload())
    assert reg.status_code == 201
    member_uid = reg.json()["user"]["uid"]
    member_token = reg.json()["access_token"]
    assert fake_auth.claims[member_uid] == {"role": "member"}
    assert fake_db.collections["members"][member_uid]["student_id"] == "MSIT-CSE-2024-042"

    # Member rejected from admin endpoints
    assert client.post("/api/admin/login", json={"email": "aarav@msit.edu.in", "password": "StrongPassword#1"}).status_code == 403
    assert client.get("/api/admin/members", headers={"Authorization": f"Bearer {member_token}"}).status_code == 403

    # Admin login & member listing against Firestore
    admin_res = client.post("/api/admin/login", json={"email": "admin@gdgcmsit.dev", "password": "FirebaseAdmin#1"})
    assert admin_res.status_code == 200
    admin_token = admin_res.json()["access_token"]
    members_res = client.get("/api/admin/members", headers={"Authorization": f"Bearer {admin_token}"})
    assert members_res.status_code == 200
    assert members_res.json()["total"] == 1
    assert members_res.json()["members"][0]["email"] == "aarav@msit.edu.in"
