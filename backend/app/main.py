"""FastAPI application entrypoint for the GDGC MSIT Membership & Admin API."""

from __future__ import annotations

import logging

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .core.config import Settings, load_settings
from .routes import admin, auth, health
from .services.store import AuthStore, BackendError, create_store

logger = logging.getLogger("gdgc_backend")


def create_app(store: AuthStore | None = None, settings: Settings | None = None) -> FastAPI:
    """Create and configure the FastAPI application."""
    resolved_settings = settings or load_settings()
    resolved_store = store or create_store(resolved_settings)

    if resolved_store.mode_name == "local-dev-fallback":
        logger.warning(
            "Firebase credentials not detected; running with local SQLite dev fallback (%s). "
            "Set FIREBASE_SERVICE_ACCOUNT_PATH and FIREBASE_WEB_API_KEY in backend/.env to connect Cloud Firebase.",
            resolved_settings.local_db_path,
        )

    app = FastAPI(
        title="GDGC MSIT Membership & Admin API",
        version="1.0.0",
        description="Firebase Authentication + Cloud Firestore backend built with FastAPI.",
    )
    app.state.store = resolved_store
    app.state.settings = resolved_settings

    app.add_middleware(
        CORSMiddleware,
        allow_origins=list(resolved_settings.cors_origins),
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.exception_handler(BackendError)
    async def handle_backend_error(_request: Request, exc: BackendError) -> JSONResponse:
        return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail})

    app.include_router(health.router)
    app.include_router(auth.router)
    app.include_router(admin.router)

    return app


app = create_app()
