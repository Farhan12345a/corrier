from fastapi import APIRouter, Depends
from pydantic import BaseModel

from models.schemas import LinkedInAnalysis
from routers.auth import get_current_user
from services import claude

router = APIRouter()


class LinkedInText(BaseModel):
    text: str


@router.post("/analyze", response_model=LinkedInAnalysis)
async def analyze_linkedin(
    data: LinkedInText,
    current_user: dict = Depends(get_current_user),
):
    result = await claude.analyze_linkedin(data.text)
    return LinkedInAnalysis(**result)
