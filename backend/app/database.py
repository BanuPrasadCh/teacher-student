import os
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    DATABASE_URL: str = "postgresql://neondb_owner:npg_iXO1qQaH7flK@ep-lingering-sun-a1z5oexd-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require"
    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()

# SQLAlchemy engine
engine = create_engine(
    settings.DATABASE_URL,
    pool_pre_ping=True,
    pool_recycle=300
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
