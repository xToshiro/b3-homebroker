from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.db.session import engine, Base
from app.api import auth, stocks, watchlist, alerts, portfolio

# Auto-create tables (SQLite migrations shortcut)
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="B3 Homebroker Dashboard API",
    description="Backend API for B3 self-hosted portfolio and alert monitoring dashboard",
    version="1.0.0"
)

# CORS configurations
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For homelab ease, restrict in production if needed
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API endpoints
app.include_router(auth.router, prefix="/api")
app.include_router(stocks.router, prefix="/api")
app.include_router(watchlist.router, prefix="/api")
app.include_router(alerts.router, prefix="/api")
app.include_router(portfolio.router, prefix="/api")

@app.get("/health")
def health_check():
    return {"status": "ok", "service": "B3 Homebroker API"}
