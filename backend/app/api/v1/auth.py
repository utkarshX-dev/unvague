from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, Header, HTTPException, status
from pydantic import BaseModel
from app.core.database import get_database
from app.core.config import get_settings
from app.security.firebase_auth import verify_firebase_token

router = APIRouter(prefix="/auth", tags=["Authentication"])


class DemoLoginRequest(BaseModel):
    email: str = "demo@unvague.dev"
    password: str = "demo1234"


@router.post("/session")
async def create_or_restore_session(authorization: Optional[str] = Header(default=None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail={"code": "MISSING_AUTH_HEADER", "message": "Authorization Bearer token required."})

    token = authorization.split(" ", 1)[1].strip()
    decoded = verify_firebase_token(token)
    firebase_uid = decoded["uid"]
    email = decoded.get("email", "")
    display_name = decoded.get("name") or email.split("@")[0] or "UNVAGUE User"
    photo_url = decoded.get("picture")

    db = get_database()
    now = datetime.now(timezone.utc).isoformat()
    user = await db.users.find_one({"firebase_uid": firebase_uid})

    if not user:
        user_doc = {
            "firebase_uid": firebase_uid,
            "email": email,
            "display_name": display_name,
            "photo_url": photo_url,
            "created_at": now,
            "updated_at": now,
        }
        res = await db.users.insert_one(user_doc)
        user_id = str(res.inserted_id)
    else:
        user_id = str(user["_id"])

    return {
        "user": {
            "id": user_id,
            "firebase_uid": firebase_uid,
            "email": email,
            "display_name": display_name,
            "photo_url": photo_url,
        }
    }


@router.post("/demo-login")
async def demo_login(payload: DemoLoginRequest):
    if payload.email != "demo@unvague.dev" or payload.password != "demo1234":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"code": "INVALID_DEMO_CREDENTIALS", "message": "Invalid demo credentials."},
        )

    db = get_database()
    now = datetime.now(timezone.utc).isoformat()
    demo_uid = "demo-user-unvague"
    user = await db.users.find_one({"firebase_uid": demo_uid})

    if not user:
        user_doc = {
            "firebase_uid": demo_uid,
            "email": "demo@unvague.dev",
            "display_name": "Demo User",
            "photo_url": None,
            "created_at": now,
            "updated_at": now,
        }
        res = await db.users.insert_one(user_doc)
        user_id = str(res.inserted_id)
    else:
        user_id = str(user["_id"])

    return {
        "user": {
            "id": user_id,
            "firebase_uid": demo_uid,
            "email": "demo@unvague.dev",
            "display_name": "Demo User",
            "photo_url": None,
        }
    }
