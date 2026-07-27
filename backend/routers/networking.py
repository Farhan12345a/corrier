from __future__ import annotations

import asyncio
import uuid
from datetime import datetime

import httpx
from fastapi import APIRouter, Depends, Query

from config import settings
from routers.auth import get_current_user

router = APIRouter()


# ── Geocoding (Nominatim, no API key required) ────────────────────────────────

async def _geocode(city: str) -> tuple[float, float] | None:
    try:
        async with httpx.AsyncClient(timeout=5) as client:
            r = await client.get(
                "https://nominatim.openstreetmap.org/search",
                params={"q": city, "format": "json", "limit": 1},
                headers={"User-Agent": "CareerForge/1.0"},
            )
            r.raise_for_status()
            data = r.json()
            if data:
                return float(data[0]["lat"]), float(data[0]["lon"])
    except Exception:
        pass
    return None


# ── Eventbrite ────────────────────────────────────────────────────────────────

async def _fetch_eventbrite(city: str, online: bool = False) -> list[dict]:
    if not settings.EVENTBRITE_API_KEY:
        return []
    try:
        params: dict = {
            "q": "tech career networking job fair",
            "expand": "venue",
            "page_size": 12,
            "sort_by": "date",
        }
        if online:
            params["online_event"] = "true"
        else:
            params["location.address"] = city
            params["location.within"] = "40mi"

        async with httpx.AsyncClient(timeout=10) as client:
            r = await client.get(
                "https://www.eventbriteapi.com/v3/events/search/",
                headers={"Authorization": f"Bearer {settings.EVENTBRITE_API_KEY}"},
                params=params,
            )
            r.raise_for_status()
            events = []
            for ev in r.json().get("events", []):
                venue = ev.get("venue") or {}
                addr = venue.get("address") or {}
                location = addr.get("localized_address_display") or city
                start = (ev.get("start") or {}).get("utc", "")
                events.append({
                    "id": f"eb-{ev.get('id', uuid.uuid4())}",
                    "name": (ev.get("name") or {}).get("text", ""),
                    "description": ((ev.get("description") or {}).get("text") or "")[:280],
                    "location": location,
                    "url": ev.get("url", ""),
                    "date": start,
                    "source": "eventbrite",
                    "online": ev.get("online_event", False),
                    "attendees": None,
                    "free": ev.get("is_free", False),
                })
            return events
    except Exception:
        return []


# ── Meetup ────────────────────────────────────────────────────────────────────

async def _fetch_meetup(lat: float, lon: float) -> list[dict]:
    if not settings.MEETUP_API_KEY:
        return []
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            r = await client.get(
                "https://api.meetup.com/find/events",
                params={
                    "key": settings.MEETUP_API_KEY,
                    "text": "tech career networking job",
                    "lat": lat,
                    "lon": lon,
                    "radius": 30,
                    "page": 12,
                    "order": "time",
                },
            )
            r.raise_for_status()
            raw = r.json()
            if not isinstance(raw, list):
                return []
            events = []
            for ev in raw:
                group = ev.get("group") or {}
                venue = ev.get("venue") or {}
                location = (
                    venue.get("city")
                    or group.get("localized_location")
                    or "See event page"
                )
                ts = ev.get("time", 0)
                date = datetime.utcfromtimestamp(ts / 1000).isoformat() if ts else ""
                events.append({
                    "id": f"mu-{ev.get('id', uuid.uuid4())}",
                    "name": ev.get("name", ""),
                    "description": (ev.get("description") or "")[:280],
                    "location": location,
                    "url": ev.get("link", ""),
                    "date": date,
                    "source": "meetup",
                    "online": ev.get("is_online_event", False),
                    "attendees": ev.get("yes_rsvp_count"),
                    "free": True,
                })
            return events
    except Exception:
        return []


# ── Luma ──────────────────────────────────────────────────────────────────────

async def _fetch_luma(city: str, online: bool = False) -> list[dict]:
    if not settings.LUMA_API_KEY:
        return []
    try:
        params: dict = {
            "query": "tech career networking job",
            "pagination_limit": 12,
        }
        if online:
            params["event_type"] = "virtual"
        else:
            params["location_query"] = city

        async with httpx.AsyncClient(timeout=10) as client:
            r = await client.get(
                "https://api.lu.ma/public/v1/discover/events",
                headers={"x-luma-api-key": settings.LUMA_API_KEY},
                params=params,
            )
            r.raise_for_status()
            events = []
            for entry in r.json().get("entries", []):
                ev = entry.get("event") or entry
                geo = ev.get("geo_address_info") or {}
                location = geo.get("full_address") or geo.get("city") or city
                slug = ev.get("url") or ev.get("api_id", "")
                url = f"https://lu.ma/{slug}" if slug and not slug.startswith("http") else slug
                events.append({
                    "id": f"lu-{ev.get('api_id', uuid.uuid4())}",
                    "name": ev.get("name", ""),
                    "description": (ev.get("description") or "")[:280],
                    "location": location if not online else "Online",
                    "url": url,
                    "date": ev.get("start_at", ""),
                    "source": "luma",
                    "online": ev.get("event_type") == "virtual" or online,
                    "attendees": ev.get("guest_count"),
                    "free": ev.get("ticket_info", {}).get("is_free", True) if ev.get("ticket_info") else True,
                })
            return events
    except Exception:
        return []


# ── Active source check ───────────────────────────────────────────────────────

def _active_sources() -> list[str]:
    sources = []
    if settings.EVENTBRITE_API_KEY:
        sources.append("eventbrite")
    if settings.MEETUP_API_KEY:
        sources.append("meetup")
    if settings.LUMA_API_KEY:
        sources.append("luma")
    return sources


# ── Endpoints ─────────────────────────────────────────────────────────────────

@router.get("/events")
async def get_networking_events(
    city: str = Query("San Francisco"),
    current_user: dict = Depends(get_current_user),
):
    coords = await _geocode(city)

    tasks: list = [
        _fetch_eventbrite(city, online=False),
        _fetch_luma(city, online=False),
    ]
    if coords:
        tasks.append(_fetch_meetup(coords[0], coords[1]))

    results = await asyncio.gather(*tasks)
    all_events: list[dict] = []
    for batch in results:
        all_events.extend(batch)

    all_events.sort(key=lambda e: e.get("date") or "")

    return {
        "events": all_events,
        "active_sources": _active_sources(),
        "location": city,
        "geocoded": coords is not None,
    }


@router.get("/online-events")
async def get_online_events(current_user: dict = Depends(get_current_user)):
    results = await asyncio.gather(
        _fetch_eventbrite("", online=True),
        _fetch_luma("", online=True),
    )
    all_events: list[dict] = []
    for batch in results:
        all_events.extend(batch)

    all_events.sort(key=lambda e: e.get("date") or "")

    return {
        "events": all_events,
        "active_sources": _active_sources(),
    }
