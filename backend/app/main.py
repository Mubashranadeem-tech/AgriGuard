from contextlib import asynccontextmanager
import os
from datetime import datetime, timezone

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.auth import hash_password, router as auth_router, token_router
from app.config import settings
from app.database import db_manager
from app.knowledge_seed import seed_knowledge_base
from app.ml_model import model_service
from app.routes_journal_weather_admin import router as journal_weather_admin_router
from app.routes_pests_assistant import router as pests_assistant_router
from app.routes_scanner import router as scanner_router


def _bootstrap_admin_if_configured() -> None:
    admin_email = os.getenv("ADMIN_EMAIL", "").strip().lower()
    admin_password = os.getenv("ADMIN_PASSWORD", "").strip()
    if not admin_email or not admin_password or db_manager.db is None:
        return
    if not db_manager.db.users.find_one({"email": admin_email}):
        db_manager.db.users.insert_one(
            {
                "full_name": os.getenv("ADMIN_NAME", "AgriGuard Administrator"),
                "email": admin_email,
                "password_hash": hash_password(admin_password),
                "role": "admin",
                "location": os.getenv("ADMIN_LOCATION", "Lahore"),
                "farm_name": "AgriGuard HQ",
                "is_active": True,
                "created_at": datetime.now(timezone.utc),
            }
        )


@asynccontextmanager
async def lifespan(_: FastAPI):
    settings.upload_abs_path.mkdir(parents=True, exist_ok=True)
    model_service.load()
    if db_manager.connect() and db_manager.db is not None:
        seed_knowledge_base(db_manager.db)
        _bootstrap_admin_if_configured()
    yield
    db_manager.close()


app = FastAPI(
    title="AgriGuard AI API",
    description="Smart Insect Identification, Crop Protection & AI Farming Assistant",
    version="1.0.0",
    lifespan=lifespan,
)

origins = list(
    {
        settings.FRONTEND_ORIGIN,
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    }
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

settings.upload_abs_path.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(settings.upload_abs_path)), name="uploads")

app.include_router(token_router)
app.include_router(auth_router)
app.include_router(scanner_router)
app.include_router(pests_assistant_router)
app.include_router(journal_weather_admin_router)


@app.get("/api/health")
def health_check() -> dict:
    return {
        "status": "ok",
        "model_loaded": model_service.loaded,
        "model_error": model_service.error,
        "database_connected": db_manager.connected,
        "database_error": db_manager.error,
    }
