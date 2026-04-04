from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from .database import engine, Base
from . import models
from .routers import teacher, auth, student, admin, profile, live, ai

# Create all tables in the database
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Teacher and Student Dashboard API",
    description="Backend API for the school management platform",
    version="1.0.0"
)

# Setup CORS
origins = [
    "http://localhost:5173", # Vite default port
    # Add other origins as needed
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(teacher.router)
app.include_router(auth.router)
app.include_router(student.router)
app.include_router(admin.router)
app.include_router(profile.router)
app.include_router(live.router)
app.include_router(ai.router)

@app.on_event("startup")
def run_migrations():
    """Safely add new columns without losing existing data."""
    with engine.connect() as conn:
        for stmt in [
            "ALTER TABLE online_classes ADD COLUMN IF NOT EXISTS meeting_id VARCHAR UNIQUE",
            "ALTER TABLE online_classes ADD COLUMN IF NOT EXISTS is_live BOOLEAN DEFAULT FALSE",
        ]:
            try:
                conn.execute(text(stmt))
                conn.commit()
            except Exception:
                pass

@app.get("/")
def read_root():
    return {"message": "Welcome to the Teacher and Student Dashboard API"}

@app.get("/health")
def read_health():
    return {"status": "ok"}
