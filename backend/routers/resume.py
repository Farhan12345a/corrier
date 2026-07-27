import io
import uuid
from datetime import datetime

import aiofiles
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from supabase import create_client

from config import settings
from models.schemas import ResumeScanResult
from routers.auth import get_current_user
from services import claude

router = APIRouter()


def _supabase():
    return create_client(settings.SUPABASE_URL, settings.SUPABASE_SERVICE_KEY)


def _extract_text_from_pdf(content: bytes) -> str:
    try:
        import PyPDF2

        reader = PyPDF2.PdfReader(io.BytesIO(content))
        text = ""
        for page in reader.pages:
            text += page.extract_text() or ""
        return text
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to parse PDF: {e}")


def _extract_text_from_docx(content: bytes) -> str:
    try:
        import docx

        doc = docx.Document(io.BytesIO(content))
        return "\n".join([para.text for para in doc.paragraphs])
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to parse DOCX: {e}")


@router.post("/scan", response_model=ResumeScanResult)
async def scan_resume(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user),
):
    content = await file.read()
    filename = (file.filename or "").lower()

    if filename.endswith(".pdf"):
        text = _extract_text_from_pdf(content)
    elif filename.endswith(".docx"):
        text = _extract_text_from_docx(content)
    else:
        # Treat as plain text
        try:
            text = content.decode("utf-8")
        except Exception:
            text = content.decode("latin-1", errors="replace")

    if not text.strip():
        raise HTTPException(status_code=400, detail="Could not extract text from file")

    result = await claude.scan_resume(text)

    # Persist to Supabase
    try:
        sb = _supabase()
        sb.table("resume_scans").insert(
            {
                "id": str(uuid.uuid4()),
                "user_id": current_user["id"],
                "filename": file.filename,
                "overall_score": result.get("overall_score", 0),
                "result": result,
                "created_at": datetime.utcnow().isoformat(),
            }
        ).execute()
    except Exception:
        pass  # Non-fatal

    return ResumeScanResult(**result)


@router.get("/scans")
async def list_scans(current_user: dict = Depends(get_current_user)):
    try:
        sb = _supabase()
        response = (
            sb.table("resume_scans")
            .select("id, filename, overall_score, created_at")
            .eq("user_id", current_user["id"])
            .order("created_at", desc=True)
            .execute()
        )
        return response.data or []
    except Exception:
        return []


@router.delete("/scans/{scan_id}", status_code=204)
async def delete_scan(scan_id: str, current_user: dict = Depends(get_current_user)):
    try:
        sb = _supabase()
        sb.table("resume_scans").delete().eq("id", scan_id).eq("user_id", current_user["id"]).execute()
    except Exception:
        pass
