from typing import Optional
from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase
from pymongo import ASCENDING
from app.core.config import get_settings
from app.core.logging import logger


class DatabaseManager:
    client: Optional[AsyncIOMotorClient] = None
    db: Optional[AsyncIOMotorDatabase] = None


db_manager = DatabaseManager()


async def connect_to_mongo() -> None:
    settings = get_settings()
    db_manager.client = AsyncIOMotorClient(settings.MONGODB_URI, serverSelectionTimeoutMS=5000)
    db_manager.db = db_manager.client[settings.MONGODB_DB_NAME]
    try:
        await db_manager.db.users.create_index([("firebase_uid", ASCENDING)], unique=True)
    except Exception as exc:
        logger.warning(f"Index creation skipped: {exc}")
    logger.info("MongoDB connected.")


async def close_mongo_connection() -> None:
    if db_manager.client is not None:
        db_manager.client.close()
        db_manager.client = None
        db_manager.db = None


def get_database() -> AsyncIOMotorDatabase:
    if db_manager.db is None:
        raise RuntimeError("Database not initialized.")
    return db_manager.db
