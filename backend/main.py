from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config import settings
from routers import (
    auth,
    interview,
    jobs,
    linkedin,
    networking,
    news,
    persistence,
    recruiters,
    resume,
    tracker,
)

app = FastAPI(title="CareerForge API", version="1.0.0")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL, "http://localhost:1420"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(auth.router, prefix="/auth", tags=["auth"])
app.include_router(resume.router, prefix="/resume", tags=["resume"])
app.include_router(interview.router, prefix="/interview", tags=["interview"])
app.include_router(jobs.router, prefix="/jobs", tags=["jobs"])
app.include_router(tracker.router, prefix="/tracker", tags=["tracker"])
app.include_router(persistence.router, prefix="/persistence", tags=["persistence"])
app.include_router(linkedin.router, prefix="/linkedin", tags=["linkedin"])
app.include_router(networking.router, prefix="/networking", tags=["networking"])
app.include_router(recruiters.router, prefix="/recruiters", tags=["recruiters"])
app.include_router(news.router, prefix="/news", tags=["news"])

# WebSocket route (also registered inside recruiters router)
# The WS endpoint is defined in recruiters.py as /ws/recruiter/{recruiter_id}
# and needs to be mounted at the app level
from routers.recruiters import websocket_recruiter
app.add_api_websocket_route("/ws/recruiter/{recruiter_id}", websocket_recruiter)


@app.get("/health")
async def health():
    return {"status": "ok", "service": "CareerForge API"}
