import csv
import io
import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from supabase import create_client

from config import settings
from models.schemas import (
    Application,
    ApplicationCreate,
    ApplicationUpdate,
    EmailRequest,
    Interview,
    InterviewCreate,
    InterviewUpdate,
)
from routers.auth import get_current_user
from services import claude

router = APIRouter()


def _supabase():
    return create_client(settings.SUPABASE_URL, settings.SUPABASE_SERVICE_KEY)


# ─── Applications ─────────────────────────────────────────────────────────────


@router.get("/applications")
async def list_applications(current_user: dict = Depends(get_current_user)):
    try:
        sb = _supabase()
        result = (
            sb.table("applications")
            .select("*")
            .eq("user_id", current_user["id"])
            .order("applied_at", desc=True)
            .execute()
        )
        return result.data or []
    except Exception:
        return []


@router.post("/applications", response_model=Application)
async def create_application(
    data: ApplicationCreate,
    current_user: dict = Depends(get_current_user),
):
    record = {
        "id": str(uuid.uuid4()),
        "user_id": current_user["id"],
        "job_title": data.job_title,
        "company": data.company,
        "status": data.status,
        "notes": data.notes,
        "url": data.url,
        "applied_at": datetime.utcnow().isoformat(),
    }
    try:
        sb = _supabase()
        result = sb.table("applications").insert(record).execute()
        return result.data[0]
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.put("/applications/{app_id}", response_model=Application)
async def update_application(
    app_id: str,
    data: ApplicationUpdate,
    current_user: dict = Depends(get_current_user),
):
    updates = {k: v for k, v in data.dict().items() if v is not None}
    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update")
    try:
        sb = _supabase()
        result = (
            sb.table("applications")
            .update(updates)
            .eq("id", app_id)
            .eq("user_id", current_user["id"])
            .execute()
        )
        if not result.data:
            raise HTTPException(status_code=404, detail="Application not found")
        return result.data[0]
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.delete("/applications/{app_id}")
async def delete_application(
    app_id: str,
    current_user: dict = Depends(get_current_user),
):
    try:
        sb = _supabase()
        sb.table("applications").delete().eq("id", app_id).eq(
            "user_id", current_user["id"]
        ).execute()
        return {"ok": True}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


# ─── Interviews ───────────────────────────────────────────────────────────────


@router.get("/interviews")
async def list_interviews(current_user: dict = Depends(get_current_user)):
    try:
        sb = _supabase()
        result = (
            sb.table("interviews")
            .select("*")
            .eq("user_id", current_user["id"])
            .order("date", desc=True)
            .execute()
        )
        return result.data or []
    except Exception:
        return []


@router.post("/interviews", response_model=Interview)
async def create_interview(
    data: InterviewCreate,
    current_user: dict = Depends(get_current_user),
):
    record = {
        "id": str(uuid.uuid4()),
        "user_id": current_user["id"],
        **data.dict(),
    }
    try:
        sb = _supabase()
        result = sb.table("interviews").insert(record).execute()
        return result.data[0]
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.put("/interviews/{interview_id}", response_model=Interview)
async def update_interview(
    interview_id: str,
    data: InterviewUpdate,
    current_user: dict = Depends(get_current_user),
):
    updates = {k: v for k, v in data.dict().items() if v is not None}
    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update")
    try:
        sb = _supabase()
        result = (
            sb.table("interviews")
            .update(updates)
            .eq("id", interview_id)
            .eq("user_id", current_user["id"])
            .execute()
        )
        if not result.data:
            raise HTTPException(status_code=404, detail="Interview not found")
        return result.data[0]
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.delete("/interviews/{interview_id}")
async def delete_interview(
    interview_id: str,
    current_user: dict = Depends(get_current_user),
):
    try:
        sb = _supabase()
        sb.table("interviews").delete().eq("id", interview_id).eq(
            "user_id", current_user["id"]
        ).execute()
        return {"ok": True}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/interviews/{interview_id}/email")
async def generate_email_for_interview(
    interview_id: str,
    data: EmailRequest,
    current_user: dict = Depends(get_current_user),
):
    email_text = await claude.generate_email(
        data.template_type,
        {
            "recipient_name": data.recipient_name,
            "company": data.company,
            "role": data.role,
            "custom_note": data.custom_note or "",
        },
    )
    return {"email": email_text}


@router.get("/interviews/export/csv")
async def export_interviews_csv(current_user: dict = Depends(get_current_user)):
    try:
        sb = _supabase()
        result = (
            sb.table("interviews")
            .select("*")
            .eq("user_id", current_user["id"])
            .order("date", desc=True)
            .execute()
        )
        rows = result.data or []
    except Exception:
        rows = []

    output = io.StringIO()
    fieldnames = ["id", "company", "role", "date", "type", "status", "notes", "application_id"]
    writer = csv.DictWriter(output, fieldnames=fieldnames, extrasaction="ignore")
    writer.writeheader()
    writer.writerows(rows)
    output.seek(0)

    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=interviews.csv"},
    )
