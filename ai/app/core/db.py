import logging
from typing import Generator

from sqlalchemy import create_engine, inspect, text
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


def _sync_org_config_columns(conn) -> None:
    """Idempotently add model and masked-preview columns to organization_ai_configs."""
    inspector = inspect(conn)
    if not inspector.has_table("organization_ai_configs"):
        return
    existing_cols = {
        col["name"] for col in inspector.get_columns("organization_ai_configs")
    }
    migrations = (
        ("openai_model", "VARCHAR(255)"),
        ("anthropic_model", "VARCHAR(255)"),
        ("xai_model", "VARCHAR(255)"),
        ("openai_api_key_mask", "VARCHAR(32)"),
        ("anthropic_api_key_mask", "VARCHAR(32)"),
        ("xai_api_key_mask", "VARCHAR(32)"),
        ("private_llm_api_key_mask", "VARCHAR(32)"),
        ("custom_endpoints_json", "TEXT"),
    )
    for col_name, col_type in migrations:
        if col_name not in existing_cols:
            conn.execute(
                text(
                    f"ALTER TABLE organization_ai_configs ADD COLUMN {col_name} {col_type}"
                )
            )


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
                _sync_org_config_columns(conn)
        else:
            Base.metadata.create_all(bind=engine)
            with engine.begin() as conn:
                _sync_org_config_columns(conn)
        logger.info("Database tables initialized (if not already existing).")
    except Exception as e:
        logger.error(f"Failed to initialize database tables: {e}")
        raise