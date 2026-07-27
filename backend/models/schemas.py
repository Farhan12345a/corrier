from __future__ import annotations

from datetime import datetime
from typing import Any, Optional
from pydantic import BaseModel


# Auth
class UserRegister(BaseModel):
    email: str
    password: str
    full_name: str


class UserLogin(BaseModel):
    email: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: dict


class OAuthExchange(BaseModel):
    access_token: str


# Resume
class ResumeScoreSection(BaseModel):
    name: str
    score: int
    findings: list[str]
    suggestions: list[str]


class ResumeScanResult(BaseModel):
    overall_score: int
    sections: list[ResumeScoreSection]
    keywords_present: list[str]
    keywords_missing: list[str]
    rewrite_suggestions: list[str]


# Interview
class InterviewMessage(BaseModel):
    role: str
    content: str


class InterviewSession(BaseModel):
    id: str
    type: str
    messages: list[InterviewMessage] = []
    created_at: str


# Jobs
class JobResult(BaseModel):
    id: str
    title: str
    company: str
    location: str
    salary: Optional[str] = None
    remote: bool = False
    url: str
    description: str
    posted_at: Optional[str] = None


# Applications
class ApplicationCreate(BaseModel):
    job_title: str
    company: str
    status: str = "applied"
    notes: Optional[str] = None
    url: Optional[str] = None


class ApplicationUpdate(BaseModel):
    job_title: Optional[str] = None
    company: Optional[str] = None
    status: Optional[str] = None
    notes: Optional[str] = None
    url: Optional[str] = None


class Application(BaseModel):
    id: str
    job_title: str
    company: str
    status: str
    applied_at: str
    notes: Optional[str] = None
    url: Optional[str] = None


# Interviews (tracker)
class InterviewCreate(BaseModel):
    company: str
    role: str
    date: str
    type: str
    status: str = "scheduled"
    notes: Optional[str] = None
    application_id: Optional[str] = None


class InterviewUpdate(BaseModel):
    company: Optional[str] = None
    role: Optional[str] = None
    date: Optional[str] = None
    type: Optional[str] = None
    status: Optional[str] = None
    notes: Optional[str] = None


class Interview(BaseModel):
    id: str
    company: str
    role: str
    date: str
    type: str
    status: str
    notes: Optional[str] = None
    application_id: Optional[str] = None


# Email
class EmailRequest(BaseModel):
    template_type: str
    recipient_name: str
    company: str
    role: str
    custom_note: Optional[str] = None


# Persistence
class PersistenceStats(BaseModel):
    streak: int
    longest_streak: int
    total_days: int
    heatmap: list[dict]
    badges: list[dict]


class WeeklyGoals(BaseModel):
    applications_target: int = 5
    interviews_target: int = 2
    networking_target: int = 3
    study_target: int = 4
    applications_done: int = 0
    interviews_done: int = 0
    networking_done: int = 0
    study_done: int = 0


# LinkedIn
class LinkedInAnalysis(BaseModel):
    overall_score: int
    headline_score: int
    about_score: int
    experience_score: int
    skills_score: int
    priority_fixes: list[dict]
    headline_suggestion: str
    about_suggestion: str


# Networking
class NetworkingEvent(BaseModel):
    id: str
    name: str
    description: str
    location: str
    url: str
    date: str
    type: str
    city: str


# Recruiters
class Recruiter(BaseModel):
    id: str
    name: str
    company: str
    role: str
    active: bool = True
    response_rate: Optional[float] = None
    last_active: Optional[str] = None


class RecruiterMessage(BaseModel):
    id: str
    recruiter_id: str
    sender: str
    content: str
    created_at: str


# News
class NewsItem(BaseModel):
    id: str
    title: str
    source: str
    url: str
    published_at: str
    category: str
    summary: Optional[str] = None
