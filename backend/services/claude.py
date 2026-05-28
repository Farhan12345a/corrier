import json
import re
from typing import AsyncGenerator

import anthropic

from config import settings

client = anthropic.AsyncAnthropic(api_key=settings.ANTHROPIC_API_KEY)
MODEL = "claude-sonnet-4-6"


def _extract_json(text: str) -> dict:
    """Extract JSON from Claude response, stripping markdown fences."""
    text = text.strip()
    # Remove markdown code fences
    text = re.sub(r"^```(?:json)?\s*", "", text)
    text = re.sub(r"\s*```$", "", text)
    return json.loads(text)


async def scan_resume(text: str) -> dict:
    prompt = f"""You are an expert resume reviewer. Analyze the following resume and return a JSON object with this exact structure:
{{
  "overall_score": <integer 0-100>,
  "sections": [
    {{
      "name": "Summary",
      "score": <integer 0-100>,
      "findings": ["<finding1>", "<finding2>"],
      "suggestions": ["<suggestion1>", "<suggestion2>"]
    }},
    {{
      "name": "Experience",
      "score": <integer 0-100>,
      "findings": ["<finding1>"],
      "suggestions": ["<suggestion1>"]
    }},
    {{
      "name": "Education",
      "score": <integer 0-100>,
      "findings": ["<finding1>"],
      "suggestions": ["<suggestion1>"]
    }},
    {{
      "name": "Skills",
      "score": <integer 0-100>,
      "findings": ["<finding1>"],
      "suggestions": ["<suggestion1>"]
    }}
  ],
  "keywords_present": ["keyword1", "keyword2"],
  "keywords_missing": ["keyword1", "keyword2"],
  "rewrite_suggestions": ["suggestion1", "suggestion2"]
}}

Return ONLY valid JSON, no extra text.

Resume:
{text}"""

    response = await client.messages.create(
        model=MODEL,
        max_tokens=2000,
        messages=[{"role": "user", "content": prompt}],
    )
    return _extract_json(response.content[0].text)


async def analyze_linkedin(text: str) -> dict:
    prompt = f"""You are an expert LinkedIn profile coach. Analyze the following LinkedIn profile text and return a JSON object with this exact structure:
{{
  "overall_score": <integer 0-100>,
  "headline_score": <integer 0-100>,
  "about_score": <integer 0-100>,
  "experience_score": <integer 0-100>,
  "skills_score": <integer 0-100>,
  "priority_fixes": [
    {{"priority": 1, "section": "<section>", "issue": "<issue>", "fix": "<fix>"}},
    {{"priority": 2, "section": "<section>", "issue": "<issue>", "fix": "<fix>"}}
  ],
  "headline_suggestion": "<suggested headline>",
  "about_suggestion": "<suggested about section>"
}}

Return ONLY valid JSON, no extra text.

LinkedIn Profile:
{text}"""

    response = await client.messages.create(
        model=MODEL,
        max_tokens=2000,
        messages=[{"role": "user", "content": prompt}],
    )
    return _extract_json(response.content[0].text)


async def generate_interview_response(
    messages: list, session_type: str
) -> AsyncGenerator[str, None]:
    system_prompt = f"""You are Alex, a friendly but rigorous interviewer at a top tech company.
You are conducting a {session_type} interview.
Ask relevant questions, probe for depth, give encouraging feedback, and help the candidate improve.
Keep responses concise (2-4 sentences). Ask one question at a time."""

    formatted_messages = [
        {"role": m["role"], "content": m["content"]} for m in messages
    ]

    async with client.messages.stream(
        model=MODEL,
        max_tokens=500,
        system=system_prompt,
        messages=formatted_messages,
    ) as stream:
        async for text in stream.text_stream:
            yield text


async def generate_email(template_type: str, data: dict) -> str:
    recipient_name = data.get("recipient_name", "")
    company = data.get("company", "")
    role = data.get("role", "")
    custom_note = data.get("custom_note", "")

    templates = {
        "follow_up": "a follow-up email after an interview",
        "thank_you": "a thank-you email after an interview",
        "networking": "a networking outreach email",
        "application": "a job application cover letter email",
        "reconnect": "a reconnection email to a former colleague",
    }

    template_desc = templates.get(template_type, "a professional email")

    prompt = f"""Write {template_desc} with these details:
- Recipient: {recipient_name}
- Company: {company}
- Role: {role}
- Custom note: {custom_note}

Write a complete, professional, personalized email. Include subject line prefixed with "Subject: ".
Keep it concise (150-250 words). Be genuine and specific."""

    response = await client.messages.create(
        model=MODEL,
        max_tokens=600,
        messages=[{"role": "user", "content": prompt}],
    )
    return response.content[0].text


async def summarize_company_intel(
    reddit_posts: list, hn_posts: list, company: str
) -> dict:
    reddit_text = "\n".join(
        [f"- {p.get('title', '')} (score: {p.get('score', 0)})" for p in reddit_posts[:10]]
    )
    hn_text = "\n".join(
        [f"- {p.get('title', '')} (points: {p.get('points', 0)})" for p in hn_posts[:10]]
    )

    prompt = f"""Analyze these posts about {company} and return a JSON object:
{{
  "red_flags": ["<flag1>", "<flag2>"],
  "green_flags": ["<flag1>", "<flag2>"],
  "interview_insights": ["<insight1>", "<insight2>"]
}}

Reddit posts:
{reddit_text}

Hacker News posts:
{hn_text}

Return ONLY valid JSON, no extra text."""

    response = await client.messages.create(
        model=MODEL,
        max_tokens=800,
        messages=[{"role": "user", "content": prompt}],
    )
    return _extract_json(response.content[0].text)
