import os
from pathlib import Path
from dotenv import load_dotenv
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

BASE_DIR = Path(__file__).resolve().parents[1]
load_dotenv(BASE_DIR / ".env")

DEFAULT_SUPABASE_URL = "postgresql://postgres.lvvktpmwhjcyhblzphzh:Lakxshmi%402107@aws-0-ap-south-1.pooler.supabase.com:6543/postgres"

DATABASE_URL = os.getenv("DATABASE_URL", DEFAULT_SUPABASE_URL)

if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgres://", 1)

connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}

engine = None
try:
    engine = create_engine(
        DATABASE_URL,
        connect_args=connect_args,
        pool_pre_ping=True,
        pool_recycle=300,
        pool_size=10,
        max_overflow=20,
        echo=False
    )
    with engine.connect() as conn:
        pass
    print("SUCCESS: Connected to Supabase PostgreSQL Database!")
except Exception as err:
    print(f"NOTICE: Connection attempt to Supabase: {err}")
    print("FALLBACK: Embedded SQLite database (annasetu.db) active for guaranteed uptime.")
    DATABASE_URL = "sqlite:///./annasetu.db"
    engine = create_engine(
        DATABASE_URL,
        connect_args={"check_same_thread": False},
        echo=False
    )

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def ensure_beneficiary_columns():
    try:
        with engine.begin() as conn:
            conn.execute(text("ALTER TABLE beneficiaries ADD COLUMN IF NOT EXISTS father_name VARCHAR;"))
            conn.execute(text("ALTER TABLE beneficiaries ADD COLUMN IF NOT EXISTS mother_name VARCHAR;"))
            conn.execute(text("ALTER TABLE beneficiaries ADD COLUMN IF NOT EXISTS pincode VARCHAR DEFAULT '560001';"))
            conn.execute(text("ALTER TABLE shops ADD COLUMN IF NOT EXISTS pincode VARCHAR DEFAULT '560001';"))
            conn.execute(text("ALTER TABLE tokens ADD COLUMN IF NOT EXISTS grace_period_minutes INTEGER DEFAULT 30;"))
            conn.execute(text("ALTER TABLE tokens ADD COLUMN IF NOT EXISTS expired_at TIMESTAMP;"))
        print("SUCCESS: Auto-migration for missing DB columns completed.")
    except Exception as exc:
        print(f"NOTICE: Could not ensure database columns: {exc}")


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
