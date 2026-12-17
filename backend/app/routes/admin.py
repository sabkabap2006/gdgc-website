"""Restricted administrator authentication and member directory endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from ..core.dependencies import get_store, require_admin
from ..schemas import (
    AdminMemberListResponse,
    AdminProfile,
    AuthResponse,
    LoginRequest,
    MemberProfile,
    MemberStatusUpdateRequest,
)
from ..services.store import AuthStore, AuthenticatedActor

router = APIRouter(prefix="/api/admin", tags=["Admin"])


@router.post("/login", response_model=AuthResponse)
def login_admin(
    payload: LoginRequest,
    active_store: AuthStore = Depends(get_store),
) -> AuthResponse:
    """Authenticate an authorized administrator account."""
    return active_store.login_admin(payload.email, payload.password)


@router.get("/me", response_model=AdminProfile)
def read_admin_me(actor: AuthenticatedActor = Depends(require_admin)) -> AdminProfile:
    """Verify and return the current administrator identity."""
    return AdminProfile(uid=actor.uid, email=actor.email)


@router.get("/members", response_model=AdminMemberListResponse)
def list_members(
    _admin: AuthenticatedActor = Depends(require_admin),
    active_store: AuthStore = Depends(get_store),
) -> AdminMemberListResponse:
    """Return all registered members and aggregated statistics (admin-only)."""
    return active_store.list_members()


@router.patch("/members/{uid}/status", response_model=MemberProfile)
def update_member_status(
    uid: str,
    payload: MemberStatusUpdateRequest,
    _admin: AuthenticatedActor = Depends(require_admin),
    active_store: AuthStore = Depends(get_store),
) -> MemberProfile:
    """Update a registered member's status (admin-only)."""
    return active_store.update_member_status(uid, payload.status)
