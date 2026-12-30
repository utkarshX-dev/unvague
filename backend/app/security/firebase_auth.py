from typing import Optional, Dict, Any
import firebase_admin
from firebase_admin import auth as firebase_auth, credentials
from fastapi import HTTPException, status
from app.core.config import get_settings
from app.core.logging import logger

_firebase_app: Optional[firebase_admin.App] = None


def init_firebase() -> Optional[firebase_admin.App]:
    global _firebase_app
    if _firebase_app is not None:
        return _firebase_app
    settings = get_settings()
    if not settings.is_firebase_configured:
        return None
    try:
        cred = credentials.Certificate({
            "type": "service_account",
            "project_id": settings.FIREBASE_PROJECT_ID,
            "client_email": settings.FIREBASE_CLIENT_EMAIL,
            "private_key": settings.FIREBASE_PRIVATE_KEY.replace("\\n", "\n"),
            "token_uri": "https://oauth2.googleapis.com/token",
        })
        _firebase_app = firebase_admin.initialize_app(cred)
        logger.info("Firebase Admin SDK initialized.")
        return _firebase_app
    except Exception as exc:
        logger.error(f"Firebase init failed: {exc}")
        return None


def verify_firebase_token(id_token: str) -> Dict[str, Any]:
    settings = get_settings()
    if not settings.is_firebase_configured:
        raise HTTPException(status_code=503, detail={"code": "FIREBASE_NOT_CONFIGURED", "message": "Firebase Admin SDK not configured."})
    init_firebase()
    try:
        return firebase_auth.verify_id_token(id_token)
    except Exception as exc:
        logger.warning(
            "Firebase ID token verification failed (%s): %s",
            type(exc).__name__,
            exc,
        )
        raise HTTPException(status_code=401, detail={"code": "INVALID_TOKEN", "message": "Invalid or expired Firebase ID token."})
