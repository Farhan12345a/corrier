from fastapi import APIRouter, Depends, Query

from routers.auth import get_current_user
from services import claude, intel, jobs

router = APIRouter()


@router.get("/search")
async def search_jobs(
    q: str = Query("software engineer"),
    location: str = Query(""),
    remote: bool = Query(False),
    current_user: dict = Depends(get_current_user),
):
    results = await jobs.search_jobs(q, location, remote)
    if not results:
        results = await jobs.search_public_jobs(q, remote)
    return results


@router.get("/featured")
async def featured_jobs(current_user: dict = Depends(get_current_user)):
    return await jobs.get_featured_jobs()


@router.get("/intel/{company}")
async def company_intel(company: str, current_user: dict = Depends(get_current_user)):
    raw_intel = await intel.get_company_intel(company)
    summary = await claude.summarize_company_intel(
        raw_intel.get("reddit_posts", []),
        raw_intel.get("hn_posts", []),
        company,
    )
    return {
        "company": company,
        "reddit_posts": raw_intel.get("reddit_posts", []),
        "hn_posts": raw_intel.get("hn_posts", []),
        **summary,
    }
