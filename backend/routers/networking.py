import uuid
from datetime import datetime, timedelta

import httpx
from fastapi import APIRouter, Depends, Query

from config import settings
from models.schemas import NetworkingEvent
from routers.auth import get_current_user

router = APIRouter()

CURATED_IN_PERSON = [
    {
        "id": "curated-1",
        "name": "Tech Networking Mixer",
        "description": "Connect with engineers, PMs, and founders at this casual mixer.",
        "location": "San Francisco, CA",
        "url": "https://www.meetup.com/",
        "date": (datetime.utcnow() + timedelta(days=7)).isoformat(),
        "type": "networking",
        "city": "San Francisco",
    },
    {
        "id": "curated-2",
        "name": "NYC Tech Professionals Happy Hour",
        "description": "Weekly happy hour for tech professionals in NYC.",
        "location": "New York, NY",
        "url": "https://www.meetup.com/",
        "date": (datetime.utcnow() + timedelta(days=3)).isoformat(),
        "type": "networking",
        "city": "New York",
    },
    {
        "id": "curated-3",
        "name": "Software Engineers Lunch & Learn",
        "description": "Presentations and open discussion on software engineering topics.",
        "location": "Austin, TX",
        "url": "https://www.meetup.com/",
        "date": (datetime.utcnow() + timedelta(days=10)).isoformat(),
        "type": "workshop",
        "city": "Austin",
    },
    {
        "id": "curated-4",
        "name": "Women in Tech Seattle",
        "description": "Empowering women in technology through community and mentorship.",
        "location": "Seattle, WA",
        "url": "https://www.meetup.com/",
        "date": (datetime.utcnow() + timedelta(days=14)).isoformat(),
        "type": "networking",
        "city": "Seattle",
    },
    {
        "id": "curated-5",
        "name": "Chicago Startup Founders Meetup",
        "description": "For founders and aspiring entrepreneurs in the Chicago tech scene.",
        "location": "Chicago, IL",
        "url": "https://www.meetup.com/",
        "date": (datetime.utcnow() + timedelta(days=5)).isoformat(),
        "type": "networking",
        "city": "Chicago",
    },
    {
        "id": "curated-6",
        "name": "AI/ML Practitioners Meetup",
        "description": "Deep dives into AI and machine learning with working practitioners.",
        "location": "Boston, MA",
        "url": "https://www.meetup.com/",
        "date": (datetime.utcnow() + timedelta(days=21)).isoformat(),
        "type": "workshop",
        "city": "Boston",
    },
]

CURATED_VIRTUAL = [
    {
        "id": "virtual-1",
        "name": "Virtual Tech Career Fair",
        "description": "Connect with top employers hiring remote software engineers.",
        "location": "Online",
        "url": "https://www.eventbrite.com/",
        "date": (datetime.utcnow() + timedelta(days=4)).isoformat(),
        "type": "career_fair",
        "city": "Online",
    },
    {
        "id": "virtual-2",
        "name": "Remote Work Success Webinar",
        "description": "Best practices for thriving in a remote-first environment.",
        "location": "Online",
        "url": "https://www.eventbrite.com/",
        "date": (datetime.utcnow() + timedelta(days=8)).isoformat(),
        "type": "webinar",
        "city": "Online",
    },
    {
        "id": "virtual-3",
        "name": "Salary Negotiation Masterclass",
        "description": "Learn proven strategies to negotiate your best offer.",
        "location": "Online",
        "url": "https://www.eventbrite.com/",
        "date": (datetime.utcnow() + timedelta(days=12)).isoformat(),
        "type": "workshop",
        "city": "Online",
    },
    {
        "id": "virtual-4",
        "name": "Global Tech Networking Night",
        "description": "Meet software engineers from around the world in virtual breakout rooms.",
        "location": "Online",
        "url": "https://www.eventbrite.com/",
        "date": (datetime.utcnow() + timedelta(days=15)).isoformat(),
        "type": "networking",
        "city": "Online",
    },
]


def _parse_eventbrite_events(data: dict, city: str) -> list[dict]:
    events = []
    for ev in data.get("events", []):
        start = ev.get("start", {}).get("utc", "")
        venue = ev.get("venue", {}) or {}
        location = venue.get("address", {}).get("localized_address_display", city)
        events.append(
            {
                "id": ev.get("id", str(uuid.uuid4())),
                "name": ev.get("name", {}).get("text", ""),
                "description": (ev.get("description", {}) or {}).get("text", "")[:300],
                "location": location,
                "url": ev.get("url", ""),
                "date": start,
                "type": "networking",
                "city": city,
            }
        )
    return events


@router.get("/events")
async def get_networking_events(
    city: str = Query("San Francisco"),
    current_user: dict = Depends(get_current_user),
):
    try:
        if not settings.EVENTBRITE_API_KEY:
            raise ValueError("No API key")
        async with httpx.AsyncClient(timeout=10) as client:
            response = await client.get(
                "https://www.eventbriteapi.com/v3/events/search/",
                headers={"Authorization": f"Bearer {settings.EVENTBRITE_API_KEY}"},
                params={
                    "q": "tech networking career",
                    "location.address": city,
                    "location.within": "25mi",
                    "categories": "102",
                    "expand": "venue",
                    "page_size": 6,
                },
            )
            response.raise_for_status()
            events = _parse_eventbrite_events(response.json(), city)
            if events:
                return events
    except Exception:
        pass

    # Return curated fallback filtered by city if possible
    curated = CURATED_IN_PERSON
    filtered = [e for e in curated if city.lower() in e["city"].lower()]
    return filtered if filtered else curated


@router.get("/online-events")
async def get_online_events(current_user: dict = Depends(get_current_user)):
    try:
        if not settings.EVENTBRITE_API_KEY:
            raise ValueError("No API key")
        async with httpx.AsyncClient(timeout=10) as client:
            response = await client.get(
                "https://www.eventbriteapi.com/v3/events/search/",
                headers={"Authorization": f"Bearer {settings.EVENTBRITE_API_KEY}"},
                params={
                    "q": "tech career virtual webinar",
                    "online_event": True,
                    "categories": "102",
                    "page_size": 4,
                },
            )
            response.raise_for_status()
            events = _parse_eventbrite_events(response.json(), "Online")
            if events:
                return events
    except Exception:
        pass

    return CURATED_VIRTUAL
