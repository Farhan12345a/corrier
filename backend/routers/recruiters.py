from __future__ import annotations

import uuid
from datetime import datetime
from typing import Dict, List

from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect
from pydantic import BaseModel
from supabase import create_client

from config import settings
from models.schemas import Recruiter, RecruiterMessage
from routers.auth import get_current_user
from services import claude

router = APIRouter()

# In-memory WebSocket connections per recruiter room
_connections: Dict[str, List[WebSocket]] = {}


def _supabase():
    return create_client(settings.SUPABASE_URL, settings.SUPABASE_SERVICE_KEY)


@router.get("", response_model=List[Recruiter])
async def list_recruiters(current_user: dict = Depends(get_current_user)):
    try:
        sb = _supabase()
        result = sb.table("recruiter_profiles").select("*").execute()
        return result.data or []
    except Exception:
        return []


@router.get("/{recruiter_id}/messages", response_model=List[RecruiterMessage])
async def get_messages(
    recruiter_id: str,
    current_user: dict = Depends(get_current_user),
):
    try:
        sb = _supabase()
        result = (
            sb.table("recruiter_messages")
            .select("*")
            .eq("recruiter_id", recruiter_id)
            .order("created_at", desc=False)
            .execute()
        )
        return result.data or []
    except Exception:
        return []


class MessageCreate(BaseModel):
    content: str


@router.post("/{recruiter_id}/messages", response_model=RecruiterMessage)
async def send_message(
    recruiter_id: str,
    data: MessageCreate,
    current_user: dict = Depends(get_current_user),
):
    record = {
        "id": str(uuid.uuid4()),
        "recruiter_id": recruiter_id,
        "sender": "user",
        "content": data.content,
        "created_at": datetime.utcnow().isoformat(),
    }
    try:
        sb = _supabase()
        result = sb.table("recruiter_messages").insert(record).execute()
        return result.data[0]
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/{recruiter_id}/intro")
async def generate_intro(
    recruiter_id: str,
    current_user: dict = Depends(get_current_user),
):
    # Fetch recruiter info
    recruiter_name = "the recruiter"
    company = "your company"
    role = "the open role"
    try:
        sb = _supabase()
        result = (
            sb.table("recruiter_profiles")
            .select("*")
            .eq("id", recruiter_id)
            .single()
            .execute()
        )
        if result.data:
            recruiter_name = result.data.get("name", recruiter_name)
            company = result.data.get("company", company)
            role = result.data.get("role", role)
    except Exception:
        pass

    intro_text = await claude.generate_email(
        "networking",
        {
            "recipient_name": recruiter_name,
            "company": company,
            "role": role,
            "custom_note": "I'm reaching out to introduce myself and express my interest in opportunities at your company.",
        },
    )

    # Save as message
    record = {
        "id": str(uuid.uuid4()),
        "recruiter_id": recruiter_id,
        "sender": "user",
        "content": intro_text,
        "created_at": datetime.utcnow().isoformat(),
    }
    try:
        sb = _supabase()
        sb.table("recruiter_messages").insert(record).execute()
    except Exception:
        pass

    return {"message": intro_text}


@router.websocket("/ws/recruiter/{recruiter_id}")
async def websocket_recruiter(websocket: WebSocket, recruiter_id: str):
    await websocket.accept()
    if recruiter_id not in _connections:
        _connections[recruiter_id] = []
    _connections[recruiter_id].append(websocket)
    try:
        while True:
            data = await websocket.receive_text()
            # Broadcast to all connected clients in this room
            dead = []
            for conn in _connections.get(recruiter_id, []):
                try:
                    await conn.send_text(data)
                except Exception:
                    dead.append(conn)
            for d in dead:
                _connections[recruiter_id].remove(d)
    except WebSocketDisconnect:
        if recruiter_id in _connections:
            try:
                _connections[recruiter_id].remove(websocket)
            except ValueError:
                pass
