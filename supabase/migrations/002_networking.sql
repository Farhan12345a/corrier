-- CareerForge Networking Migration
-- Recruiter profiles, messages, saved events + RLS + seeded data

-- Recruiter Profiles
create table if not exists recruiter_profiles (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  company text not null,
  role text not null,
  active boolean default true,
  response_rate int default 80,
  last_active timestamptz default now(),
  avatar_initials text,
  created_at timestamptz default now()
);

alter table recruiter_profiles enable row level security;
create policy "Anyone can view recruiters" on recruiter_profiles for select using (true);

-- Recruiter Messages
create table if not exists recruiter_messages (
  id uuid primary key default uuid_generate_v4(),
  recruiter_id uuid not null references recruiter_profiles(id) on delete cascade,
  user_id uuid references profiles(id) on delete cascade,
  sender text not null check (sender in ('user','recruiter')),
  content text not null,
  created_at timestamptz default now()
);

alter table recruiter_messages enable row level security;
create policy "Users can manage own messages" on recruiter_messages for all using (
  auth.uid() = user_id or user_id is null
);

-- Saved Events
create table if not exists saved_events (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references profiles(id) on delete cascade,
  event_id text not null,
  event_name text not null,
  event_date timestamptz,
  event_url text,
  event_type text default 'in_person',
  created_at timestamptz default now()
);

alter table saved_events enable row level security;
create policy "Users can manage own saved events" on saved_events for all using (auth.uid() = user_id);

-- Seed recruiter profiles
insert into recruiter_profiles (id, name, company, role, active, response_rate, last_active, avatar_initials)
values
  (uuid_generate_v4(), 'Sarah Chen', 'Stripe', 'Senior Technical Recruiter', true, 92, now() - interval '2 hours', 'SC'),
  (uuid_generate_v4(), 'Marcus Johnson', 'Notion', 'Engineering Recruiter', true, 78, now() - interval '1 day', 'MJ'),
  (uuid_generate_v4(), 'Emily Rodriguez', 'Vercel', 'Talent Acquisition Lead', false, 65, now() - interval '3 days', 'ER'),
  (uuid_generate_v4(), 'Alex Kim', 'Linear', 'Recruiter', true, 88, now() - interval '4 hours', 'AK'),
  (uuid_generate_v4(), 'Jordan Lee', 'Figma', 'Senior Recruiter', true, 95, now() - interval '30 minutes', 'JL')
on conflict do nothing;
