# CareerForge — Have Any Job You Want

A full-stack desktop app guiding you through the entire job search journey: from resume to offer.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Desktop Shell | Tauri v2 (Rust) |
| Frontend | React 18 + TypeScript + Tailwind CSS |
| State | Zustand (persisted) |
| Data Fetching | TanStack React Query |
| Backend | Python FastAPI (async, SSE streaming) |
| AI | Anthropic Claude (`claude-sonnet-4-6`) |
| Voice | Whisper (local STT) + Cartesia TTS |
| Database | Supabase (PostgreSQL + Auth + RLS) |
| Job Data | JSearch RapidAPI + Greenhouse public API |
| Social Intel | Reddit PRAW + HN Algolia API + RSS |
| Events | Eventbrite API |

## Features

1. **AI Resume Scanner** — Drag-and-drop PDF/DOCX/TXT, Claude scores + rewrites
2. **LinkedIn Profile Optimizer** — Paste profile, get AI-powered improvements
3. **AI Interview Practice** — 4 session types, streaming AI interviewer "Alex", voice I/O
4. **Job Board** — JSearch + Greenhouse featured jobs, Company Intel side panel
5. **Application Tracker** — Kanban-style (saved → applied → interviewing → offer)
6. **Interview Tracker** — Table view, AI-generated follow-up emails, CSV export
7. **Persistence Hub** — Streak counter, 182-day activity heatmap, goals, badges
8. **Daily Intention Splash** — Think and Grow Rich daily intention mechanic
9. **Recruiter Chat Portal** — 5 demo recruiters, AI-written intros, WebSocket chat
10. **Networking Hub** — Eventbrite events, online events, networking guide
11. **Career News Feed** — TechCrunch/Verge/VentureBeat RSS + Reddit + HN, auto-refresh
12. **Dashboard** — Journey progress, stat cards, upcoming interviews
13. **Sidebar Navigation** — 4 sections, streak badge, auth

## Quick Start

```bash
# 1. Copy and fill in environment variables
cp .env.example backend/.env
# Edit backend/.env with your API keys

# 2. Start everything
./start.sh
```

**Backend:** http://localhost:8000  
**Frontend:** http://localhost:1420  
**API Docs:** http://localhost:8000/docs

## Required API Keys

| Key | Where to get |
|-----|-------------|
| `ANTHROPIC_API_KEY` | https://console.anthropic.com |
| `SUPABASE_URL` + `SUPABASE_SERVICE_KEY` | Your Supabase project settings |
| `REDDIT_CLIENT_ID` + `REDDIT_CLIENT_SECRET` | https://www.reddit.com/prefs/apps |
| `JSEARCH_API_KEY` | https://rapidapi.com/jsearch |
| `CARTESIA_API_KEY` | https://cartesia.ai |
| `EVENTBRITE_API_KEY` | https://www.eventbrite.com/platform |
| `JWT_SECRET` | Any long random string |

## Database Setup

Run migrations in your Supabase project:

```bash
# Via Supabase CLI
supabase db push

# Or paste contents manually:
# supabase/migrations/001_initial.sql
# supabase/migrations/002_networking.sql
```

## Project Structure

```
careerforge/
├── backend/           # FastAPI backend
│   ├── routers/       # 10 route modules
│   ├── services/      # Claude, jobs, intel, reddit, voice
│   ├── models/        # Pydantic schemas
│   └── main.py
├── desktop/           # React + Vite frontend
│   └── src/
│       ├── pages/     # 13 page components
│       ├── components/# Sidebar, IntentionSplash
│       └── lib/       # api.ts, store.ts
├── src-tauri/         # Tauri v2 shell
├── supabase/
│   └── migrations/
└── start.sh
```
