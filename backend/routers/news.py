from __future__ import annotations

import asyncio
import re
import uuid
import xml.etree.ElementTree as ET
from collections import Counter
from datetime import datetime

import httpx
from fastapi import APIRouter, Depends, Query

from routers.auth import get_current_user
from services.reddit import get_career_posts

router = APIRouter()

RSS_FEEDS = [
    ("TechCrunch", "https://techcrunch.com/feed/"),
    ("The Verge", "https://www.theverge.com/rss/index.xml"),
    ("VentureBeat", "https://venturebeat.com/feed/"),
]

CATEGORY_KEYWORDS = {
    "hiring": ["hiring", "job posting", "open role", "we're hiring", "job opening", "layoff", "layoffs", "fired"],
    "tech": ["ai", "machine learning", "cloud", "software", "startup", "funding", "product", "launch", "api", "developer"],
    "career": ["career", "interview", "resume", "skill", "learn", "certification", "promotion", "offer letter"],
    "salaries": ["salary", "compensation", "pay", "raise", "negotiate", "stock", "equity", "bonus"],
    "community": ["community", "reddit", "discussion", "advice", "rant", "question", "experience"],
}


def _categorize(title: str, default: str = "tech") -> str:
    title_lower = title.lower()
    for category, keywords in CATEGORY_KEYWORDS.items():
        if any(kw in title_lower for kw in keywords):
            return category
    return default


async def _fetch_rss(client: httpx.AsyncClient, source: str, url: str) -> list[dict]:
    items = []
    try:
        response = await client.get(url, timeout=10, follow_redirects=True)
        response.raise_for_status()
        root = ET.fromstring(response.text)

        # Handle both RSS and Atom
        ns = {"atom": "http://www.w3.org/2005/Atom"}
        channel = root.find("channel")
        if channel is not None:
            entries = channel.findall("item")
        else:
            entries = root.findall("atom:entry", ns) or root.findall("entry")

        for entry in entries[:10]:
            # RSS
            title_el = entry.find("title")
            link_el = entry.find("link")
            pub_el = entry.find("pubDate") or entry.find("published")

            title = title_el.text if title_el is not None else ""
            # In Atom, link might be an attribute
            if link_el is not None:
                link = link_el.text or link_el.get("href", "")
            else:
                link = ""
            pub = pub_el.text if pub_el is not None else datetime.utcnow().isoformat()

            if not title:
                continue

            items.append(
                {
                    "id": str(uuid.uuid4()),
                    "title": title.strip(),
                    "source": source,
                    "url": link.strip() if link else "",
                    "published_at": pub.strip() if pub else datetime.utcnow().isoformat(),
                    "category": _categorize(title),
                    "summary": None,
                }
            )
    except Exception:
        pass
    return items


async def _fetch_hn_top() -> list[dict]:
    items = []
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.get(
                "https://hacker-news.firebaseio.com/v1/topstories.json"
            )
            resp.raise_for_status()
            ids = resp.json()[:20]

            async def fetch_item(item_id: int) -> dict | None:
                try:
                    r = await client.get(
                        f"https://hacker-news.firebaseio.com/v1/item/{item_id}.json",
                        timeout=5,
                    )
                    r.raise_for_status()
                    return r.json()
                except Exception:
                    return None

            results = await asyncio.gather(*[fetch_item(i) for i in ids])
            for item in results:
                if not item or item.get("type") != "story":
                    continue
                title = item.get("title", "")
                if not title:
                    continue
                item_id = item.get("id", "")
                url = item.get("url") or f"https://news.ycombinator.com/item?id={item_id}"
                published_at = datetime.utcfromtimestamp(
                    item.get("time", 0)
                ).isoformat()
                items.append(
                    {
                        "id": str(uuid.uuid4()),
                        "title": title,
                        "source": "Hacker News",
                        "url": url,
                        "published_at": published_at,
                        "category": _categorize(title),
                        "summary": None,
                    }
                )
    except Exception:
        pass
    return items


def _extract_trending(items: list[dict], n: int = 5) -> list[str]:
    STOP_WORDS = {
        "the", "a", "an", "and", "or", "but", "in", "on", "at", "to", "for",
        "of", "with", "is", "it", "this", "that", "are", "was", "be", "by",
        "from", "as", "how", "why", "what", "who", "new", "has", "have",
        "will", "can", "its", "not", "more", "after", "says", "over",
    }
    words = []
    for item in items:
        tokens = re.findall(r"[a-zA-Z]{4,}", item["title"].lower())
        words.extend(t for t in tokens if t not in STOP_WORDS)
    counter = Counter(words)
    return [word for word, _ in counter.most_common(n)]


@router.get("/feed")
async def news_feed(
    category: str = Query(""),
    current_user: dict = Depends(get_current_user),
):
    all_items: list[dict] = []

    # RSS feeds
    async with httpx.AsyncClient() as client:
        rss_results = await asyncio.gather(
            *[_fetch_rss(client, source, url) for source, url in RSS_FEEDS]
        )
    for batch in rss_results:
        all_items.extend(batch)

    # Reddit
    try:
        reddit_posts = await get_career_posts()
        for post in reddit_posts:
            all_items.append(
                {
                    "id": post.get("id", str(uuid.uuid4())),
                    "title": post.get("title", ""),
                    "source": f"r/{post.get('subreddit', 'reddit')}",
                    "url": post.get("url", ""),
                    "published_at": post.get("created_at", datetime.utcnow().isoformat()),
                    "category": post.get("category", "community"),
                    "summary": post.get("selftext", "")[:200] or None,
                }
            )
    except Exception:
        pass

    # HN
    hn_items = await _fetch_hn_top()
    all_items.extend(hn_items)

    # Filter by category
    if category:
        all_items = [i for i in all_items if i["category"] == category]

    # Sort by published_at descending (best-effort)
    def _sort_key(item):
        try:
            return item["published_at"]
        except Exception:
            return ""

    all_items.sort(key=_sort_key, reverse=True)

    trending = _extract_trending(all_items)

    return {"items": all_items, "trending": trending}
