"""Health check endpoint."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from ..core.dependencies import get_store
from ..schemas import HealthResponse
from ..services.store import AuthStore

router = APIRouter(prefix="/api", tags=["System"])


@router.api_route("/health", methods=["GET", "HEAD"], response_model=HealthResponse)
def health(active_store: AuthStore = Depends(get_store)) -> HealthResponse:
    """Return service status and active Firebase configuration state."""
    return HealthResponse(
        backend_mode=active_store.mode_name,
        firebase_configured=active_store.firebase_configured,
    )
