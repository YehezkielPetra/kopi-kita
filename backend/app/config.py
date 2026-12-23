import os
from functools import lru_cache
from pydantic import BaseModel


class Settings(BaseModel):
    app_name: str = "Kopi Kita API"
    database_url: str = os.getenv(
        "DATABASE_URL",
        "postgresql+psycopg://kopikita:kopikita_secret@localhost:5432/kopikita",
    )
    allow_sqlite_fallback: bool = (
        os.getenv("ALLOW_SQLITE_FALLBACK", "false").lower() == "true"
    )
    jwt_secret_key: str = os.getenv(
        "JWT_SECRET_KEY",
        "kopi-kita-dev-secret-change-in-production",
    )
    jwt_expire_minutes: int = int(os.getenv("JWT_EXPIRE_MINUTES", "1440"))
    cors_origins: list[str] = [
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173",
        ).split(",")
        if origin.strip()
    ]


@lru_cache
def get_settings() -> Settings:
    return Settings()
