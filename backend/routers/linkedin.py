from __future__ import annotations

import secrets
import time
from datetime import datetime
from urllib.parse import urlencode

import httpx
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import RedirectResponse
from pydantic import BaseModel

from config import settings
from models.schemas import LinkedInAnalysis
from routers.auth import get_current_user
from services import claude

router = APIRouter()

# ── In-memory OAuth state stores ──────────────────────────────────────────────
# Pending auth: state_token → (user_id, expires_at)
_pending: dict[str, tuple[str, float]] = {}

# Connected profiles: user_id → {profile, connected_at}
_profiles: dict[str, dict] = {}


# ── Existing analyze endpoint ─────────────────────────────────────────────────

class LinkedInText(BaseModel):
    text: str


@router.post("/analyze", response_model=LinkedInAnalysis)
async def analyze_linkedin(
    data: LinkedInText,
    current_user: dict = Depends(get_current_user),
):
    result = await claude.analyze_linkedin(data.text)
    return LinkedInAnalysis(**result)


# ── OAuth: initiate ───────────────────────────────────────────────────────────

@router.get("/connect")
async def linkedin_connect(current_user: dict = Depends(get_current_user)):
    """Return the LinkedIn OAuth authorization URL for the current user."""
    if not settings.LINKEDIN_CLIENT_ID or not settings.LINKEDIN_CLIENT_SECRET:
        raise HTTPException(
            status_code=400,
            detail="LinkedIn OAuth is not configured. Add LINKEDIN_CLIENT_ID and LINKEDIN_CLIENT_SECRET to backend/.env",
        )

    state = secrets.token_urlsafe(20)
    _pending[state] = (current_user["id"], time.time() + 600)  # expires in 10 min

    params = {
        "response_type": "code",
        "client_id": settings.LINKEDIN_CLIENT_ID,
        "redirect_uri": settings.LINKEDIN_REDIRECT_URI,
        "state": state,
        "scope": "openid profile email",
    }
    url = "https://www.linkedin.com/oauth/v2/authorization?" + urlencode(params)
    return {"url": url}


# ── OAuth: callback (browser redirect, no auth header) ───────────────────────

@router.get("/callback")
async def linkedin_callback(
    code: str = Query(None),
    state: str = Query(None),
    error: str = Query(None),
    error_description: str = Query(None),
):
    """LinkedIn redirects here after the user grants/denies access."""
    frontend = settings.FRONTEND_URL

    # User denied access
    if error:
        return RedirectResponse(f"{frontend}/linkedin?li_error={error}")

    if not code or not state:
        return RedirectResponse(f"{frontend}/linkedin?li_error=missing_params")

    # Validate state (CSRF protection)
    entry = _pending.pop(state, None)
    if not entry:
        return RedirectResponse(f"{frontend}/linkedin?li_error=invalid_state")
    user_id, expires_at = entry
    if time.time() > expires_at:
        return RedirectResponse(f"{frontend}/linkedin?li_error=state_expired")

    try:
        async with httpx.AsyncClient(timeout=10) as client:
            # 1. Exchange authorization code for access token
            token_resp = await client.post(
                "https://www.linkedin.com/oauth/v2/accessToken",
                headers={"Content-Type": "application/x-www-form-urlencoded"},
                data={
                    "grant_type": "authorization_code",
                    "code": code,
                    "redirect_uri": settings.LINKEDIN_REDIRECT_URI,
                    "client_id": settings.LINKEDIN_CLIENT_ID,
                    "client_secret": settings.LINKEDIN_CLIENT_SECRET,
                },
            )
            token_resp.raise_for_status()
            token_json = token_resp.json()
            access_token = token_json["access_token"]

            # 2. Fetch profile via OIDC userinfo endpoint
            profile_resp = await client.get(
                "https://api.linkedin.com/v2/userinfo",
                headers={"Authorization": f"Bearer {access_token}"},
            )
            profile_resp.raise_for_status()
            profile = profile_resp.json()

    except Exception:
        return RedirectResponse(f"{frontend}/linkedin?li_error=token_exchange_failed")

    _profiles[user_id] = {
        "profile": profile,
        "connected_at": datetime.utcnow().isoformat(),
    }

    return RedirectResponse(f"{frontend}/linkedin?li_connected=true")


# ── Profile: get / disconnect ─────────────────────────────────────────────────

@router.get("/profile")
async def get_linkedin_profile(current_user: dict = Depends(get_current_user)):
    """Return the connected LinkedIn profile for the current user."""
    data = _profiles.get(current_user["id"])
    if not data:
        return {"connected": False}
    return {
        "connected": True,
        "profile": data["profile"],
        "connected_at": data["connected_at"],
    }


@router.delete("/disconnect")
async def disconnect_linkedin(current_user: dict = Depends(get_current_user)):
    """Remove the stored LinkedIn connection for the current user."""
    _profiles.pop(current_user["id"], None)
    return {"disconnected": True}
