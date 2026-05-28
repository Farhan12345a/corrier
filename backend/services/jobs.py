import uuid
from typing import Optional

import httpx

from config import settings


async def search_jobs(query: str, location: str, remote: bool) -> list[dict]:
    """Search jobs via JSearch RapidAPI."""
    params = {
        "query": f"{query} in {location}" if location else query,
        "page": "1",
        "num_pages": "1",
    }
    if remote:
        params["query"] = params["query"] + " remote"

    headers = {
        "X-RapidAPI-Key": settings.JSEARCH_API_KEY,
        "X-RapidAPI-Host": "jsearch.p.rapidapi.com",
    }

    try:
        async with httpx.AsyncClient(timeout=10) as client:
            response = await client.get(
                "https://jsearch.p.rapidapi.com/search",
                headers=headers,
                params=params,
            )
            response.raise_for_status()
            data = response.json()
            jobs = data.get("data", [])
            return [_map_jsearch_job(j) for j in jobs]
    except Exception:
        return []


def _map_jsearch_job(job: dict) -> dict:
    salary_min = job.get("job_min_salary")
    salary_max = job.get("job_max_salary")
    salary = None
    if salary_min and salary_max:
        salary = f"${int(salary_min):,} - ${int(salary_max):,}"
    elif salary_min:
        salary = f"${int(salary_min):,}+"

    return {
        "id": job.get("job_id", str(uuid.uuid4())),
        "title": job.get("job_title", ""),
        "company": job.get("employer_name", ""),
        "location": job.get("job_city", "") + ", " + job.get("job_state", ""),
        "salary": salary,
        "remote": job.get("job_is_remote", False),
        "url": job.get("job_apply_link", ""),
        "description": job.get("job_description", "")[:500],
        "posted_at": job.get("job_posted_at_datetime_utc", ""),
    }


GREENHOUSE_COMPANIES = [
    ("stripe", "Stripe"),
    ("notion", "Notion"),
    ("vercel", "Vercel"),
    ("linear", "Linear"),
    ("figma", "Figma"),
]


async def get_featured_jobs() -> list[dict]:
    """Fetch featured jobs from Greenhouse API for known companies."""
    all_jobs = []
    async with httpx.AsyncClient(timeout=10) as client:
        for slug, company_name in GREENHOUSE_COMPANIES:
            try:
                url = f"https://boards-api.greenhouse.io/v1/boards/{slug}/jobs"
                response = await client.get(url)
                response.raise_for_status()
                data = response.json()
                jobs = data.get("jobs", [])[:3]
                for job in jobs:
                    all_jobs.append(_map_greenhouse_job(job, company_name))
            except Exception:
                continue
    return all_jobs


def _map_greenhouse_job(job: dict, company_name: str) -> dict:
    location = ""
    if job.get("location"):
        location = job["location"].get("name", "")

    return {
        "id": str(job.get("id", uuid.uuid4())),
        "title": job.get("title", ""),
        "company": company_name,
        "location": location,
        "salary": None,
        "remote": "remote" in location.lower() or "remote" in job.get("title", "").lower(),
        "url": job.get("absolute_url", ""),
        "description": job.get("content", "")[:500] if job.get("content") else "",
        "posted_at": job.get("updated_at", ""),
    }
