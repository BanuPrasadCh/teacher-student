from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .database import engine, Base
from . import models
from .routers import teacher, auth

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

@app.get("/")
def read_root():
    return {"message": "Welcome to the Teacher and Student Dashboard API"}

@app.get("/health")
def read_health():
    return {"status": "ok"}
