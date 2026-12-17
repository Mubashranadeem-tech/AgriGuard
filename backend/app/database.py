from typing import Optional
from fastapi import HTTPException, status
from pymongo import MongoClient, ASCENDING, DESCENDING
from pymongo.database import Database
from pymongo.errors import PyMongoError

from app.config import settings


class DatabaseManager:
    def __init__(self) -> None:
        self.client: Optional[MongoClient] = None
        self.db: Optional[Database] = None
        self.connected: bool = False
        self.error: Optional[str] = None

    def connect(self) -> bool:
        try:
            self.client = MongoClient(
                settings.MONGODB_URI,
                serverSelectionTimeoutMS=5000,
                connectTimeoutMS=5000,
            )
            self.client.admin.command("ping")
            # Respect database name from URI if provided (e.g. .../agri_db), otherwise fallback
            self.db = self.client.get_default_database(default=settings.MONGODB_DB_NAME)
            self._ensure_indexes()
            self.connected = True
            self.error = None
            return True
        except PyMongoError as exc:
            self.connected = False
            self.db = None
            self.error = str(exc)
            return False

    def _ensure_indexes(self) -> None:
        if self.db is None:
            return
        self.db.users.create_index([("email", ASCENDING)], unique=True)
        self.db.scans.create_index([("user_id", ASCENDING), ("created_at", DESCENDING)])
        self.db.crop_journal.create_index([("user_id", ASCENDING), ("observation_date", DESCENDING)])
        self.db.pest_knowledge.create_index([("slug", ASCENDING)], unique=True)
        self.db.pest_knowledge.create_index([("ip102_class_id", ASCENDING)])

    def close(self) -> None:
        if self.client is not None:
            self.client.close()
            self.client = None
            self.db = None
            self.connected = False


db_manager = DatabaseManager()


def get_db() -> Database:
    if not db_manager.connected or db_manager.db is None:
        if not db_manager.connect() or db_manager.db is None:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=(
                    "Database connection failed. Verify MONGO_URI in .env and network access. "
                    f"Details: {db_manager.error}"
                ),
            )
    return db_manager.db
