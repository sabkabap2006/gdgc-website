"""Member registration, login, and profile endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status

from ..core.dependencies import get_store, require_actor
from ..schemas import AuthResponse, LoginRequest, MemberProfile, MemberRegisterRequest
from ..services.store import AuthStore, AuthenticatedActor

router = APIRouter(prefix="/api/auth", tags=["Members"])


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register_member(
    payload: MemberRegisterRequest,
    active_store: AuthStore = Depends(get_store),
) -> AuthResponse:
    """Register a new GDGC MSIT member."""
    return active_store.register_member(payload)


@router.post("/login", response_model=AuthResponse)
def login_member(
    payload: LoginRequest,
    active_store: AuthStore = Depends(get_store),
) -> AuthResponse:
    """Authenticate an existing member account."""
    return active_store.login_member(payload.email, payload.password)


@router.get("/me", response_model=MemberProfile)
def read_member_me(
    actor: AuthenticatedActor = Depends(require_actor),
    active_store: AuthStore = Depends(get_store),
) -> MemberProfile:
    """Return the authenticated member's registration profile."""
    if actor.role != "member":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Member profile endpoint is for members only.",
        )
    return active_store.get_member_profile(actor.uid)
