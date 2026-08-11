from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers.translation_router import router as translation_router

from app.database import engine, Base, ensure_beneficiary_columns
from app.routers import (
    auth_router,
    beneficiary_router,
    dealer_router,
    admin_router,
    ai_router,
    session_router,
    delivery_router
)

app = FastAPI(
    title="AnnaSetu PDS API",
    description="Production-Ready Full-Stack AI-Powered Smart Ration Distribution & Queue Management System Backend",
    version="2.0.0"
)

origins = [
    "*",
    "http://localhost:5173",
    "http://localhost:3000",
    "http://127.0.0.1:5173"
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router.router)
app.include_router(beneficiary_router.router)
app.include_router(dealer_router.router)
app.include_router(admin_router.router)
app.include_router(ai_router.router)
app.include_router(session_router.router)
app.include_router(delivery_router.router)
app.include_router(translation_router)


@app.on_event("startup")
def startup_event():
    Base.metadata.create_all(bind=engine)
    ensure_beneficiary_columns()


@app.get("/")
def root():
    return {
        "status": "online",
        "system": "AnnaSetu Smart Ration Distribution & Queue Management API",
        "version": "2.0.0",
        "documentation": "/docs"
    }