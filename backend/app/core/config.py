from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")
    APP_NAME: str = "UNVAGUE"
    API_V1_PREFIX: str = "/api/v1"
    GROQ_API_KEY: str = ""
    DEFAULT_GROQ_MODEL: str = "llama-3.3-70b-versatile"
    ALLOWED_GROQ_MODELS: str = ""
    MONGODB_URI: str = "mongodb://localhost:27017/unvague"
    MONGODB_DB_NAME: str = "unvague"
    FIREBASE_PROJECT_ID: str = ""
    FIREBASE_CLIENT_EMAIL: str = ""
    FIREBASE_PRIVATE_KEY: str = ""
    FRONTEND_URL: str = "http://localhost:3000"
    BACKEND_URL: str = "http://localhost:8000"
    MAX_UPLOAD_SIZE_MB: int = 25

    @property
    def allowed_models_list(self) -> List[str]:
        return [m.strip() for m in self.ALLOWED_GROQ_MODELS.split(",") if m.strip()]

    @property
    def is_firebase_configured(self) -> bool:
        return bool(self.FIREBASE_PROJECT_ID and self.FIREBASE_CLIENT_EMAIL and self.FIREBASE_PRIVATE_KEY)

    @property
    def is_groq_configured(self) -> bool:
        return bool(self.GROQ_API_KEY and self.GROQ_API_KEY.strip())


@lru_cache
def get_settings() -> Settings:
    return Settings()
