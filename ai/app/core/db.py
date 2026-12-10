import logging
from typing import Generator

from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session, declarative_base, sessionmaker

from app.core.config import settings

logger = logging.getLogger(__name__)

_db_uri = settings.sqlalchemy_database_uri
_is_postgres = _db_uri.startswith("postgresql")

engine = create_engine(
    _db_uri,
    pool_pre_ping=True,
    echo=False,  # Set to True for debugging SQL queries
    **(
        {
            "pool_size": 5,
            "max_overflow": 5,
            "pool_recycle": 300,
            "connect_args": {"connect_timeout": 10},
        }
        if _is_postgres
        else {}
    ),
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db() -> Generator[Session, None, None]:
    """
    FastAPI dependency that yields a SQLAlchemy session.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db() -> None:
    """
    Create all tables defined in Base metadata.
    Uses a transaction-scoped PostgreSQL advisory lock when supported,
    safe across both direct connections and connection poolers.
    """
    import app.models  # noqa: F401

    try:
        if engine.dialect.name == "postgresql":
            with engine.begin() as conn:
                try:
                    conn.execute(text("SELECT pg_advisory_xact_lock(74219)"))
                except Exception as lock_err:
                    logger.warning(
                        f"Skipping advisory lock during init_db (restricted DB role or unsupported pooler): {lock_err}"
                    )
                Base.metadata.create_all(bind=conn)
        else:
            Base.metadata.create_all(bind=engine)
        logger.info("Database tables initialized (if not already existing).")
    except Exception as e:
        logger.error(f"Failed to initialize database tables: {e}")
        raise