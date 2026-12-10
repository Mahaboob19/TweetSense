from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database.connection import (
    close_mongodb_connection,
    connect_to_mongodb,
    get_database,
)
from app.routes.analyses import router as analyses_router
from app.routes.assistant import router as assistant_router
from app.routes.auth import router as auth_router
from app.routes.business import router as business_router
from app.routes.dashboard import router as dashboard_router
from app.routes.notifications import router as notifications_router
from app.routes.users import router as users_router
from app.services.analysis_service import create_analysis_indexes
from app.services.assistant_service import create_assistant_indexes
from app.services.auth_service import create_user_indexes
from app.services.business_service import create_business_indexes
from app.services.notification_service import create_notification_indexes


@asynccontextmanager
async def lifespan(app: FastAPI):
    connect_to_mongodb()
    create_user_indexes()
    create_analysis_indexes()
    create_notification_indexes()
    create_assistant_indexes()
    create_business_indexes()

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
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(users_router)
app.include_router(analyses_router)
app.include_router(dashboard_router)
app.include_router(business_router)
app.include_router(notifications_router)
app.include_router(assistant_router)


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
