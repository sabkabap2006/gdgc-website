"""FastAPI dependencies for extracting and authorizing authenticated actors."""

from __future__ import annotations

from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from ..services.store import AuthStore, AuthenticatedActor

bearer_scheme = HTTPBearer(auto_error=False)


def get_store(request: Request) -> AuthStore:
    """Return the active storage/authentication backend from FastAPI state."""
    return request.app.state.store


def require_actor(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    active_store: AuthStore = Depends(get_store),
) -> AuthenticatedActor:
    """Verify the Bearer token and return the authenticated caller."""
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Provide a Bearer token.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return active_store.verify_token(credentials.credentials)


def require_admin(actor: AuthenticatedActor = Depends(require_actor)) -> AuthenticatedActor:
    """Ensure the authenticated caller holds administrator privileges."""
    if actor.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required. Only authorized administrators may access this resource.",
        )
    return actor
