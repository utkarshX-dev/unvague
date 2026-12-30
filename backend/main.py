from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import get_settings
from app.core.database import connect_to_mongo, close_mongo_connection
from app.security.firebase_auth import init_firebase
from app.api.v1 import auth, brief


@asynccontextmanager
async def lifespan(app: FastAPI):
    await connect_to_mongo()
    init_firebase()
    yield
    await close_mongo_connection()


settings = get_settings()
app = FastAPI(title="UNVAGUE API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL, "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health_check():
    return {
        "status": "ok",
        "service": "unvague-backend",
        "groq_configured": settings.is_groq_configured,
        "firebase_configured": settings.is_firebase_configured,
    }


app.include_router(auth.router, prefix=settings.API_V1_PREFIX)
app.include_router(brief.router, prefix=settings.API_V1_PREFIX)
