from pathlib import Path
from pydantic import AliasChoices, Field
from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parent.parent
ROOT_DIR = BASE_DIR.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(str(BASE_DIR / ".env"), str(ROOT_DIR / ".env")),
        env_file_encoding="utf-8",
        extra="ignore",
        populate_by_name=True,
    )

    MONGODB_URI: str = Field(
        default="mongodb://localhost:27017",
        validation_alias=AliasChoices("MONGO_URI", "MONGODB_URI"),
    )
    MONGODB_DB_NAME: str = "agri_db"

    JWT_SECRET_KEY: str = Field(
        default="agriguard-dev-secret-key-change-in-production",
        validation_alias=AliasChoices("JWT_SECRET", "JWT_SECRET_KEY"),
    )
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30

    MODEL_PATH: str = "models/resnet50_ip102_finetuned.pth"
    CONFIDENCE_THRESHOLD: float = 0.45
    UPLOAD_DIR: str = "uploads"
    MAX_UPLOAD_MB: int = 10

    FRONTEND_ORIGIN: str = "http://localhost:3000"

    GROQ_API_KEY: str = Field(
        default="",
        validation_alias=AliasChoices("GROQ_API_KEY", "LLM_API_KEY"),
    )
    GROQ_MODEL: str = "openai/gpt-oss-120b"

    @property
    def model_abs_path(self) -> Path:
        p = Path(self.MODEL_PATH)
        return p if p.is_absolute() else (BASE_DIR / p)

    @property
    def upload_abs_path(self) -> Path:
        p = Path(self.UPLOAD_DIR)
        return p if p.is_absolute() else (BASE_DIR / p)


settings = Settings()
