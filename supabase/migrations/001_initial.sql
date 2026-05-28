-- CareerForge Initial Migration
-- Creates core tables with RLS

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Profiles
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  intention text default 'I am confidently landing my dream job at a company I love',
  intention_date date,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table profiles enable row level security;
create policy "Users can view own profile" on profiles for select using (auth.uid() = id);
create policy "Users can update own profile" on profiles for update using (auth.uid() = id);
create policy "Users can insert own profile" on profiles for insert with check (auth.uid() = id);

-- Applications
create table if not exists applications (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references profiles(id) on delete cascade,
  job_title text not null,
  company text not null,
  status text not null default 'saved' check (status in ('saved','applied','interviewing','offer','rejected','withdrawn')),
  url text,
  notes text,
  applied_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table applications enable row level security;
create policy "Users can manage own applications" on applications for all using (auth.uid() = user_id);

-- Interviews
create table if not exists interviews (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references profiles(id) on delete cascade,
  application_id uuid references applications(id) on delete set null,
  company text not null,
  role text not null,
  interview_date timestamptz,
  type text default 'technical' check (type in ('technical','behavioral','system_design','hr','final')),
  status text default 'scheduled' check (status in ('scheduled','completed','cancelled','rescheduled')),
  notes text,
  auto_send_email boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table interviews enable row level security;
create policy "Users can manage own interviews" on interviews for all using (auth.uid() = user_id);

-- Activity Log (for streak + heatmap)
create table if not exists activity_log (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references profiles(id) on delete cascade,
  activity_type text not null check (activity_type in ('application','mock_interview','networking','study','login')),
  logged_date date not null default current_date,
  created_at timestamptz default now()
);

alter table activity_log enable row level security;
create policy "Users can manage own activity" on activity_log for all using (auth.uid() = user_id);

-- User Goals (weekly)
create table if not exists user_goals (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references profiles(id) on delete cascade unique,
  applications_target int default 10,
  interviews_target int default 3,
  networking_target int default 5,
  study_target int default 7,
  week_start date default date_trunc('week', current_date)::date,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table user_goals enable row level security;
create policy "Users can manage own goals" on user_goals for all using (auth.uid() = user_id);

-- Resume Scans
create table if not exists resume_scans (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references profiles(id) on delete cascade,
  filename text,
  overall_score int,
  result jsonb,
  created_at timestamptz default now()
);

alter table resume_scans enable row level security;
create policy "Users can manage own resume scans" on resume_scans for all using (auth.uid() = user_id);

-- Interview Sessions (AI practice)
create table if not exists interview_sessions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references profiles(id) on delete cascade,
  session_type text not null check (session_type in ('behavioral','technical','company','salary')),
  messages jsonb default '[]'::jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table interview_sessions enable row level security;
create policy "Users can manage own interview sessions" on interview_sessions for all using (auth.uid() = user_id);
