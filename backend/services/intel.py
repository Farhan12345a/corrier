from __future__ import annotations

import httpx
import praw

from config import settings


def _get_reddit_client() -> praw.Reddit:
    return praw.Reddit(
        client_id=settings.REDDIT_CLIENT_ID,
        client_secret=settings.REDDIT_CLIENT_SECRET,
        user_agent=settings.REDDIT_USER_AGENT,
    )


async def get_company_intel(company: str) -> dict:
    reddit_posts = await _fetch_reddit_company_posts(company)
    hn_posts = await _fetch_hn_posts(company)
    return {"reddit_posts": reddit_posts, "hn_posts": hn_posts}


async def _fetch_reddit_company_posts(company: str) -> list[dict]:
    posts = []
    try:
        reddit = _get_reddit_client()
        subreddits = ["cscareerquestions", "jobs"]
        for sub in subreddits:
            try:
                results = reddit.subreddit(sub).search(
                    company, limit=5, sort="relevance", time_filter="year"
                )
                for post in results:
                    posts.append(
                        {
                            "title": post.title,
                            "url": f"https://reddit.com{post.permalink}",
                            "score": post.score,
                            "created_at": str(post.created_utc),
                            "subreddit": sub,
                            "body": post.selftext[:300] if post.selftext else "",
                        }
                    )
            except Exception:
                continue
    except Exception:
        pass
    return posts


async def _fetch_hn_posts(company: str) -> list[dict]:
    posts = []
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            url = f"https://hn.algolia.com/api/v1/search?query={company}+interview&tags=story&hitsPerPage=10"
            response = await client.get(url)
            response.raise_for_status()
            data = response.json()
            for hit in data.get("hits", []):
                posts.append(
                    {
                        "title": hit.get("title", ""),
                        "url": hit.get("url", f"https://news.ycombinator.com/item?id={hit.get('objectID')}"),
                        "points": hit.get("points", 0),
                        "created_at": hit.get("created_at", ""),
                        "objectID": hit.get("objectID", ""),
                    }
                )
    except Exception:
        pass
    return posts
