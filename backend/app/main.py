
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routes.auth import router as auth_router
from app.services.auth_service import create_user_indexes

from app.database.connection import (
    connect_to_mongodb,
    close_mongodb_connection,
    get_database,
)

@asynccontextmanager
async def lifespan(app: FastAPI):
    connect_to_mongodb()
    create_user_indexes()

    yield

    close_mongodb_connection()


app = FastAPI(
    title="TweetSense API",
    description="Backend API for TweetSense Sentiment Analysis Platform",
    version="1.0.0",
    lifespan=lifespan,
)

# Frontend integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)

@app.get("/")
def root():
    return {
        "message": "Welcome to TweetSense API",
        "status": "running",
    }


@app.get("/api/v1/health")
def health_check():
    return {
        "status": "healthy",
        "application": "TweetSense",
    }


@app.get("/api/v1/health/database")
def database_health():
    database = get_database()

    database.command("ping")

    return {
        "status": "connected",
        "database": database.name,
    }
