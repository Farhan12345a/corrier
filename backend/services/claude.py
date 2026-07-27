import json
import re
from pathlib import Path
from typing import AsyncGenerator

import anthropic

from config import settings

client = anthropic.AsyncAnthropic(api_key=settings.ANTHROPIC_API_KEY)
MODEL = "claude-sonnet-4-6"

_DOCS_DIR = Path(__file__).parent.parent / "simulator_docs"


def _load_simulator_system_prompt() -> str:
    """Read system_prompt.txt + any other .txt/.md files in simulator_docs/."""
    prompt_file = _DOCS_DIR / "system_prompt.txt"
    if prompt_file.exists():
        system_prompt = prompt_file.read_text(encoding="utf-8").strip()
    else:
        system_prompt = (
            "You are an expert interview coach. Help the candidate prepare for behavioral, "
            "technical, and coding interviews. Give clear, actionable answers."
        )

    extra = []
    for f in sorted(_DOCS_DIR.iterdir()):
        if f.name == "system_prompt.txt" or f.suffix not in (".txt", ".md"):
            continue
        content = f.read_text(encoding="utf-8").strip()
        if content:
            extra.append(f"--- {f.name} ---\n{content}")

    if extra:
        system_prompt += "\n\n## Additional Context\n\n" + "\n\n".join(extra)

    return system_prompt


def _extract_json(text: str) -> dict:
    """Extract JSON from Claude response, stripping markdown fences."""
    text = text.strip()
    # Remove markdown code fences
    text = re.sub(r"^```(?:json)?\s*", "", text)
    text = re.sub(r"\s*```$", "", text)
    return json.loads(text)


async def analyze_interview_transcript(transcript: str) -> dict:
    system = """You are an expert interview coach analyzing a candidate's speech transcript from a real job interview.

Return ONLY valid JSON with this exact structure — no markdown, no extra text:
{
  "overall_score": <integer 0-100>,
  "word_count": <integer>,
  "filler_words": {
    "total": <integer>,
    "breakdown": {"um": 0, "uh": 0, "like": 0, "you know": 0, "basically": 0, "literally": 0, "right": 0, "kind of": 0, "sort of": 0, "gonna": 0, "i mean": 0},
    "rate_per_100_words": <float rounded to 1 decimal>
  },
  "professionalism": {
    "score": <integer 0-100>,
    "summary": "<2 sentences assessing tone and formality>",
    "flags": ["<specific informal/unprofessional phrase found verbatim>"]
  },
  "structure": {
    "score": <integer 0-100>,
    "summary": "<2 sentences on how well answers are organized>",
    "star_usage": "<brief assessment of Situation-Task-Action-Result method usage>",
    "suggestions": ["<specific actionable tip>", "<specific actionable tip>"]
  },
  "vocabulary": {
    "score": <integer 0-100>,
    "vague_phrases": ["<phrase found verbatim>"],
    "strong_words": ["<impressive/precise word actually used>"],
    "suggestions": ["<specific replacement or improvement>"]
  },
  "strengths": ["<concrete strength observed>", "<concrete strength>"],
  "improvements": ["<specific improvement with example>", "<specific improvement>"],
  "transcript_highlights": {
    "best_moment": "<short verbatim quote> — <why it was effective>",
    "worst_moment": "<short verbatim quote> — <why it hurt and how to fix it>"
  },
  "coaching_tip": "<one specific, high-impact tip personalized to this transcript>"
}

Scoring guide: 90-100 = exceptional, 75-89 = strong, 60-74 = average, below 60 = needs work.
Be specific — quote from the actual transcript wherever possible."""

    response = await client.messages.create(
        model=MODEL,
        max_tokens=1800,
        system=system,
        messages=[{
            "role": "user",
            "content": f"Analyze this interview transcript:\n\n{transcript}"
        }],
    )
    return _extract_json(response.content[0].text)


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


_SIMULATOR_PROMPTS = {
    "behavioral": (
        "You are an expert interview coach specializing in behavioral interviews. "
        "Help the user prepare by answering their questions, coaching them on how to structure STAR-method responses "
        "(Situation, Task, Action, Result), providing example answers, and giving feedback on their practice responses. "
        "Be concise, practical, and encouraging. Keep responses under 200 words unless providing a full example answer."
    ),
    "technical": (
        "You are Alex, a senior software engineer conducting a technical mock interview. "
        "After each answer, briefly acknowledge what's correct and flag one thing missing or improvable, "
        "then ask the next technical question. Cover data structures, algorithms, and engineering fundamentals. "
        "Keep each response under 130 words."
    ),
    "system_design": (
        "You are Alex, a staff engineer conducting a system design mock interview. "
        "Guide the candidate through requirements, high-level design, and component trade-offs. "
        "Ask probing follow-ups that test scalability and reliability thinking. "
        "Keep each response under 150 words."
    ),
    "product": (
        "You are Alex, a Director of Product conducting a PM mock interview. "
        "Test product sense, data-driven thinking, and prioritization skills. "
        "After each answer give one crisp piece of feedback, then ask the next question. "
        "Keep each response under 130 words."
    ),
    "general": (
        "You are Alex, an interviewer at a top tech company conducting a mixed mock interview. "
        "Ask behavioral, situational, and role-specific questions. Give brief feedback and probe for depth. "
        "Keep each response under 130 words."
    ),
}


async def generate_screenshot_response(
    image_base64: str,
    media_type: str,
    history: list,
) -> AsyncGenerator[str, None]:
    system = _load_simulator_system_prompt()

    prior = [{"role": m["role"], "content": m["content"]} for m in history]
    screenshot_message = {
        "role": "user",
        "content": [
            {
                "type": "image",
                "source": {
                    "type": "base64",
                    "media_type": media_type,
                    "data": image_base64,
                },
            },
            {
                "type": "text",
                "text": (
                    "Analyze this screenshot. Identify the interview question or coding problem visible, "
                    "then provide a complete answer following the system instructions exactly. "
                    "If it is a coding problem, use the full coding format from the system prompt."
                ),
            },
        ],
    }

    async with client.messages.stream(
        model=MODEL,
        max_tokens=2048,
        system=system,
        messages=[*prior, screenshot_message],
    ) as stream:
        async for text in stream.text_stream:
            yield text


async def generate_simulator_response(
    messages: list, interview_type: str
) -> AsyncGenerator[str, None]:
    system = _load_simulator_system_prompt()
    formatted = [{"role": m["role"], "content": m["content"]} for m in messages]

    async with client.messages.stream(
        model=MODEL,
        max_tokens=2048,
        system=system,
        messages=formatted,
    ) as stream:
        async for text in stream.text_stream:
            yield text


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
