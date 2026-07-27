from __future__ import annotations

import uuid
from datetime import date, datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException
from supabase import create_client

from config import settings
from models.schemas import PersistenceStats, WeeklyGoals
from routers.auth import get_current_user

router = APIRouter()


def _supabase():
    return create_client(settings.SUPABASE_URL, settings.SUPABASE_SERVICE_KEY)


def _compute_streak(activity_dates: list[date]) -> tuple[int, int]:
    """Return (current_streak, longest_streak)."""
    if not activity_dates:
        return 0, 0

    sorted_dates = sorted(set(activity_dates), reverse=True)
    today = date.today()

    # Current streak
    current_streak = 0
    check = today
    for d in sorted_dates:
        if d == check:
            current_streak += 1
            check -= timedelta(days=1)
        elif d < check:
            break

    # Longest streak
    longest = 1
    current = 1
    for i in range(1, len(sorted_dates)):
        if (sorted_dates[i - 1] - sorted_dates[i]).days == 1:
            current += 1
            longest = max(longest, current)
        else:
            current = 1

    return current_streak, longest


def _build_heatmap(activity_dates: list[date]) -> list[dict]:
    """Build 182-day heatmap."""
    today = date.today()
    date_set = set(activity_dates)
    heatmap = []
    for i in range(181, -1, -1):
        d = today - timedelta(days=i)
        heatmap.append({"date": d.isoformat(), "count": 1 if d in date_set else 0})
    return heatmap


def _compute_badges(streak: int, longest_streak: int, total_days: int) -> list[dict]:
    badges = []
    if total_days >= 1:
        badges.append({"id": "first_day", "name": "First Step", "description": "Logged your first day", "earned": True})
    if streak >= 3:
        badges.append({"id": "streak_3", "name": "On Fire", "description": "3-day streak", "earned": True})
    if streak >= 7:
        badges.append({"id": "streak_7", "name": "Week Warrior", "description": "7-day streak", "earned": True})
    if streak >= 30:
        badges.append({"id": "streak_30", "name": "Monthly Master", "description": "30-day streak", "earned": True})
    if total_days >= 10:
        badges.append({"id": "days_10", "name": "Dedicated", "description": "10 total active days", "earned": True})
    return badges


@router.get("/stats", response_model=PersistenceStats)
async def get_stats(current_user: dict = Depends(get_current_user)):
    try:
        sb = _supabase()
        result = (
            sb.table("activity_log")
            .select("activity_date")
            .eq("user_id", current_user["id"])
            .execute()
        )
        activity_dates = [
            date.fromisoformat(r["activity_date"]) for r in (result.data or [])
        ]
    except Exception:
        activity_dates = []

    streak, longest = _compute_streak(activity_dates)
    total_days = len(set(activity_dates))
    heatmap = _build_heatmap(activity_dates)
    badges = _compute_badges(streak, longest, total_days)

    return PersistenceStats(
        streak=streak,
        longest_streak=longest,
        total_days=total_days,
        heatmap=heatmap,
        badges=badges,
    )


@router.post("/log-activity")
async def log_activity(current_user: dict = Depends(get_current_user)):
    today = date.today().isoformat()
    try:
        sb = _supabase()
        # Upsert activity for today
        existing = (
            sb.table("activity_log")
            .select("id")
            .eq("user_id", current_user["id"])
            .eq("activity_date", today)
            .execute()
        )
        if not existing.data:
            sb.table("activity_log").insert(
                {
                    "id": str(uuid.uuid4()),
                    "user_id": current_user["id"],
                    "activity_date": today,
                    "created_at": datetime.utcnow().isoformat(),
                }
            ).execute()
        return {"logged": True, "date": today}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/goals", response_model=WeeklyGoals)
async def get_goals(current_user: dict = Depends(get_current_user)):
    try:
        sb = _supabase()
        result = (
            sb.table("weekly_goals")
            .select("*")
            .eq("user_id", current_user["id"])
            .order("week_start", desc=True)
            .limit(1)
            .execute()
        )
        if result.data:
            return WeeklyGoals(**{k: v for k, v in result.data[0].items() if k in WeeklyGoals.__fields__})
    except Exception:
        pass
    return WeeklyGoals()


@router.put("/goals", response_model=WeeklyGoals)
async def update_goals(
    data: WeeklyGoals,
    current_user: dict = Depends(get_current_user),
):
    # Get start of current week (Monday)
    today = date.today()
    week_start = (today - timedelta(days=today.weekday())).isoformat()

    record = {
        "user_id": current_user["id"],
        "week_start": week_start,
        **data.dict(),
    }
    try:
        sb = _supabase()
        existing = (
            sb.table("weekly_goals")
            .select("id")
            .eq("user_id", current_user["id"])
            .eq("week_start", week_start)
            .execute()
        )
        if existing.data:
            sb.table("weekly_goals").update(record).eq("id", existing.data[0]["id"]).execute()
        else:
            record["id"] = str(uuid.uuid4())
            sb.table("weekly_goals").insert(record).execute()
        return data
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
