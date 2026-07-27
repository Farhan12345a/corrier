from __future__ import annotations

import praw

from config import settings


def _get_reddit_client() -> praw.Reddit:
    return praw.Reddit(
        client_id=settings.REDDIT_CLIENT_ID,
        client_secret=settings.REDDIT_CLIENT_SECRET,
        user_agent=settings.REDDIT_USER_AGENT,
    )


def _categorize_post(title: str, subreddit: str) -> str:
    title_lower = title.lower()
    if any(w in title_lower for w in ["hiring", "job posting", "we're hiring", "open role"]):
        return "hiring"
    if any(w in title_lower for w in ["salary", "compensation", "pay", "raise", "offer"]):
        return "salaries"
    if any(w in title_lower for w in ["interview", "leetcode", "technical", "coding challenge"]):
        return "career"
    if subreddit == "remotework":
        return "remote"
    return "community"


async def get_career_posts() -> list[dict]:
    posts = []
    subreddits_config = [
        ("cscareerquestions", 10),
        ("jobs", 5),
        ("remotework", 5),
    ]

    try:
        reddit = _get_reddit_client()
        for sub, limit in subreddits_config:
            try:
                subreddit = reddit.subreddit(sub)
                for post in subreddit.hot(limit=limit):
                    posts.append(
                        {
                            "id": post.id,
                            "title": post.title,
                            "url": f"https://reddit.com{post.permalink}",
                            "score": post.score,
                            "created_at": str(post.created_utc),
                            "subreddit": sub,
                            "category": _categorize_post(post.title, sub),
                            "num_comments": post.num_comments,
                            "selftext": post.selftext[:200] if post.selftext else "",
                        }
                    )
            except Exception:
                continue
    except Exception:
        pass

    return posts
