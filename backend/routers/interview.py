import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from supabase import create_client

from config import settings
from models.schemas import InterviewMessage, InterviewSession
from routers.auth import get_current_user
from services import claude

router = APIRouter()


def _supabase():
    return create_client(settings.SUPABASE_URL, settings.SUPABASE_SERVICE_KEY)


class SessionCreate(BaseModel):
    type: str = "behavioral"


class MessageRequest(BaseModel):
    session_id: str
    user_message: str


@router.post("/session", response_model=InterviewSession)
async def create_session(
    data: SessionCreate,
    current_user: dict = Depends(get_current_user),
):
    session_id = str(uuid.uuid4())
    now = datetime.utcnow().isoformat()

    # Opening message from Alex
    opening_messages = {
        "behavioral": "Hi! I'm Alex, your interviewer today. Let's start with a behavioral question: Tell me about a time you faced a significant challenge at work. How did you handle it?",
        "technical": "Hi! I'm Alex. Let's dive into some technical questions. Can you explain the difference between a stack and a queue, and when you'd use each?",
        "company": "Hi! I'm Alex. I'll be asking you some company-specific and culture-fit questions. First: Why are you interested in joining our company, and what do you know about us?",
        "salary": "Hi! I'm Alex. Let's talk about compensation. What are your salary expectations for this role, and how did you arrive at that number?",
    }

    session_type = data.type if data.type in opening_messages else "behavioral"
    opening = opening_messages[session_type]

    session = {
        "id": session_id,
        "user_id": current_user["id"],
        "type": session_type,
        "messages": [{"role": "assistant", "content": opening}],
        "created_at": now,
    }

    try:
        sb = _supabase()
        sb.table("interview_sessions").insert(session).execute()
    except Exception:
        pass

    return InterviewSession(
        id=session_id,
        type=session_type,
        messages=[InterviewMessage(role="assistant", content=opening)],
        created_at=now,
    )


@router.post("/message")
async def send_message(
    data: MessageRequest,
    current_user: dict = Depends(get_current_user),
):
    # Fetch session
    messages = []
    session_type = "behavioral"
    try:
        sb = _supabase()
        result = (
            sb.table("interview_sessions")
            .select("*")
            .eq("id", data.session_id)
            .eq("user_id", current_user["id"])
            .single()
            .execute()
        )
        if result.data:
            messages = result.data.get("messages", [])
            session_type = result.data.get("type", "behavioral")
    except Exception:
        pass

    # Append user message
    messages.append({"role": "user", "content": data.user_message})

    async def event_stream():
        collected = []
        async for chunk in claude.generate_interview_response(messages, session_type):
            collected.append(chunk)
            yield f"data: {chunk}\n\n"
        yield "data: [DONE]\n\n"

        # Persist updated messages
        full_reply = "".join(collected)
        messages.append({"role": "assistant", "content": full_reply})
        try:
            sb = _supabase()
            sb.table("interview_sessions").update({"messages": messages}).eq(
                "id", data.session_id
            ).execute()
        except Exception:
            pass

    return StreamingResponse(event_stream(), media_type="text/event-stream")


@router.get("/sessions")
async def list_sessions(current_user: dict = Depends(get_current_user)):
    try:
        sb = _supabase()
        result = (
            sb.table("interview_sessions")
            .select("id, type, created_at")
            .eq("user_id", current_user["id"])
            .order("created_at", desc=True)
            .execute()
        )
        return result.data or []
    except Exception:
        return []
