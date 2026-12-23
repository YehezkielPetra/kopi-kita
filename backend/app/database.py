import logging
from sqlalchemy import create_engine, text
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from app.config import get_settings

logger = logging.getLogger("kopi_kita.db")


class Base(DeclarativeBase):
    pass


def _build_engine():
    settings = get_settings()
    url = settings.database_url
    try:
        connect_args = {"check_same_thread": False} if url.startswith("sqlite") else {}
        eng = create_engine(url, pool_pre_ping=True, connect_args=connect_args)
        with eng.connect() as conn:
            conn.execute(text("SELECT 1"))
        logger.info("Connected to database: %s", url.split("@")[-1])
        return eng
    except Exception as exc:
        if settings.allow_sqlite_fallback and not url.startswith("sqlite"):
            fallback_url = "sqlite:///./kopikita_local.db"
            logger.warning(
                "PostgreSQL unreachable (%s); falling back to %s because ALLOW_SQLITE_FALLBACK=true",
                exc,
                fallback_url,
            )
            return create_engine(
                fallback_url,
                connect_args={"check_same_thread": False},
            )
        raise


engine = _build_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
