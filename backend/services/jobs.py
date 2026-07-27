from __future__ import annotations

import asyncio
import html
import re
import uuid
from typing import Optional

import httpx

from config import settings


# ── HTML stripping ────────────────────────────────────────────────────────────

def _strip_html(raw: str) -> str:
    if not raw:
        return ""
    text = html.unescape(raw)
    text = re.sub(r'<[^>]+>', ' ', text)
    text = re.sub(r'\s+', ' ', text).strip()
    return text


# ── Company registries ────────────────────────────────────────────────────────
# Only companies whose public boards are verified to return live job postings.

GREENHOUSE_COMPANIES = [
    ("stripe", "Stripe"),
    ("vercel", "Vercel"),
    ("figma", "Figma"),
    ("airtable", "Airtable"),
    ("asana", "Asana"),
    ("lyft", "Lyft"),
    ("pinterest", "Pinterest"),
    ("robinhood", "Robinhood"),
    ("dropbox", "Dropbox"),
    ("datadog", "Datadog"),
    ("anthropic", "Anthropic"),
    ("brex", "Brex"),
    ("airbnb", "Airbnb"),
    ("twilio", "Twilio"),
    ("mongodb", "MongoDB"),
    ("databricks", "Databricks"),
    ("elastic", "Elastic"),
    ("cloudflare", "Cloudflare"),
    ("okta", "Okta"),
    ("pagerduty", "PagerDuty"),
    ("fastly", "Fastly"),
    ("gitlab", "GitLab"),
]

# Ashby: uses /posting-api/job-board/{slug} → { "jobs": [...] }
ASHBY_COMPANIES = [
    ("openai", "OpenAI"),
    ("ramp", "Ramp"),
    ("deel", "Deel"),
    ("cursor", "Cursor"),
    ("perplexity", "Perplexity"),
    ("cohere", "Cohere"),
    ("linear", "Linear"),
    ("notion", "Notion"),
    ("modal", "Modal"),
    ("airbyte", "Airbyte"),
    ("anyscale", "Anyscale"),
]


# ── Mappers ───────────────────────────────────────────────────────────────────

def _map_greenhouse_job(job: dict, company_name: str) -> dict:
    loc = job.get("location") or {}
    location = loc.get("name", "") if isinstance(loc, dict) else str(loc)
    depts = job.get("departments") or []
    department = depts[0].get("name", "") if depts and isinstance(depts[0], dict) else ""
    description = _strip_html(job.get("content") or "")
    return {
        "id": str(job.get("id", uuid.uuid4())),
        "title": job.get("title", ""),
        "company": company_name,
        "location": location,
        "department": department,
        "salary": None,
        "remote": "remote" in location.lower() or "remote" in (job.get("title") or "").lower(),
        "url": job.get("absolute_url", ""),
        "description": description,
        "posted_at": job.get("first_published") or job.get("updated_at") or "",
        "source": "greenhouse",
    }


def _map_ashby_job(job: dict, company_name: str) -> dict:
    location = job.get("location") or ""
    is_remote = job.get("isRemote", False)
    if not location and is_remote:
        location = "Remote"
    dept = job.get("department") or {}
    department = dept.get("name", "") if isinstance(dept, dict) else str(dept)
    # Prefer plain text; fall back to stripping HTML
    description = (job.get("descriptionPlain") or _strip_html(job.get("descriptionHtml") or ""))
    return {
        "id": job.get("id", str(uuid.uuid4())),
        "title": job.get("title", ""),
        "company": company_name,
        "location": location,
        "department": department,
        "salary": None,
        "remote": is_remote or "remote" in location.lower(),
        "url": job.get("jobUrl") or job.get("applyUrl") or "",
        "description": description,
        "posted_at": job.get("publishedAt", ""),
        "source": "ashby",
    }


# ── Platform fetchers ─────────────────────────────────────────────────────────

async def _fetch_greenhouse(
    client: httpx.AsyncClient, slug: str, company_name: str, limit: Optional[int] = None
) -> list[dict]:
    try:
        url = f"https://boards-api.greenhouse.io/v1/boards/{slug}/jobs?content=true"
        r = await client.get(url)
        r.raise_for_status()
        jobs = r.json().get("jobs", [])
        if limit:
            jobs = jobs[:limit]
        return [_map_greenhouse_job(j, company_name) for j in jobs]
    except Exception:
        return []


async def _fetch_ashby(
    client: httpx.AsyncClient, slug: str, company_name: str, limit: Optional[int] = None
) -> list[dict]:
    try:
        url = f"https://api.ashbyhq.com/posting-api/job-board/{slug}"
        r = await client.get(url)
        r.raise_for_status()
        # Ashby returns { "jobs": [...] }  (NOT "jobPostings")
        jobs = r.json().get("jobs", [])
        if limit:
            jobs = jobs[:limit]
        return [_map_ashby_job(j, company_name) for j in jobs]
    except Exception:
        return []


# ── Public endpoints ──────────────────────────────────────────────────────────

async def get_featured_jobs() -> list[dict]:
    """Fetch jobs from every registered company board concurrently."""
    async with httpx.AsyncClient(timeout=20) as client:
        tasks = (
            [_fetch_greenhouse(client, s, n, limit=30) for s, n in GREENHOUSE_COMPANIES]
            + [_fetch_ashby(client, s, n, limit=50) for s, n in ASHBY_COMPANIES]
        )
        results = await asyncio.gather(*tasks)
    all_jobs: list[dict] = []
    for batch in results:
        all_jobs.extend(batch)
    return all_jobs


async def search_public_jobs(query: str, remote_only: bool = False) -> list[dict]:
    """Return all jobs keyword-filtered across every board."""
    q = query.lower().strip()
    async with httpx.AsyncClient(timeout=20) as client:
        tasks = (
            [_fetch_greenhouse(client, s, n, limit=30) for s, n in GREENHOUSE_COMPANIES]
            + [_fetch_ashby(client, s, n, limit=50) for s, n in ASHBY_COMPANIES]
        )
        results = await asyncio.gather(*tasks)
    all_jobs: list[dict] = []
    for batch in results:
        all_jobs.extend(batch)
    if q:
        all_jobs = [
            j for j in all_jobs
            if q in j["title"].lower()
            or q in j["company"].lower()
            or q in (j.get("department") or "").lower()
            or q in (j.get("description") or "").lower()
        ]
    if remote_only:
        all_jobs = [j for j in all_jobs if j["remote"]]
    return all_jobs


# ── JSearch (paid, optional) ──────────────────────────────────────────────────

async def search_jobs(query: str, location: str, remote: bool) -> list[dict]:
    if not settings.JSEARCH_API_KEY:
        return []
    params = {
        "query": f"{query} in {location}" if location else query,
        "page": "1",
        "num_pages": "1",
    }
    if remote:
        params["query"] += " remote"
    headers = {
        "X-RapidAPI-Key": settings.JSEARCH_API_KEY,
        "X-RapidAPI-Host": "jsearch.p.rapidapi.com",
    }
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            r = await client.get(
                "https://jsearch.p.rapidapi.com/search",
                headers=headers,
                params=params,
            )
            r.raise_for_status()
            return [_map_jsearch_job(j) for j in r.json().get("data", [])]
    except Exception:
        return []


def _map_jsearch_job(job: dict) -> dict:
    s_min = job.get("job_min_salary")
    s_max = job.get("job_max_salary")
    salary = None
    if s_min and s_max:
        salary = f"${int(s_min):,} – ${int(s_max):,}"
    elif s_min:
        salary = f"${int(s_min):,}+"
    city = job.get("job_city", "")
    state = job.get("job_state", "")
    location = ", ".join(filter(None, [city, state]))
    return {
        "id": job.get("job_id", str(uuid.uuid4())),
        "title": job.get("job_title", ""),
        "company": job.get("employer_name", ""),
        "location": location,
        "department": "",
        "salary": salary,
        "remote": job.get("job_is_remote", False),
        "url": job.get("job_apply_link", ""),
        "description": _strip_html(job.get("job_description") or ""),
        "posted_at": job.get("job_posted_at_datetime_utc", ""),
        "source": "jsearch",
    }
