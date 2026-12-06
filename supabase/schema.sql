-- DriveReady AU — Supabase PostgreSQL Schema
-- Supports 360+ Australian road rule questions, SM-2 spaced repetition,
-- Red Flag Vault, 2D PDA Simulator runs, and Real-World Supervisor sessions.

-- Enable UUID generation
create extension if not exists "pgcrypto";

-- 1. Questions Bank (National + State-specific overrides)
create table if not exists public.questions (
  id text primary key,
  states text[] not null default array['ALL'],
  excluded_states text[] default array[]::text[],
  category text not null,
  difficulty smallint not null check (difficulty in (1, 2, 3)),
  is_critical_fail boolean not null default false,
  question_text text not null,
  options jsonb not null,
  correct_index smallint not null check (correct_index >= 0),
  explanation text not null,
  handbook_ref text not null,
  diagram jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_questions_category on public.questions (category);
create index if not exists idx_questions_critical on public.questions (is_critical_fail);

-- 2. User Question Progress (SM-2 Spaced Repetition + Red Flag Vault)
create table if not exists public.user_question_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  question_id text not null references public.questions(id) on delete cascade,
  category text not null,
  attempts integer not null default 0,
  correct_count integer not null default 0,
  ease_factor numeric(4, 2) not null default 2.50,
  interval_days integer not null default 0,
  repetitions integer not null default 0,
  next_review_at timestamptz not null default now(),
  in_red_flag_vault boolean not null default false,
  last_answered_at timestamptz not null default now(),
  unique (user_id, question_id)
);

create index if not exists idx_uqp_user on public.user_question_progress (user_id);
create index if not exists idx_uqp_vault on public.user_question_progress (user_id, in_red_flag_vault);

-- 3. 2D PDA Simulator Runs
create table if not exists public.sim_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  state_code text not null default 'WA',
  scenario_id text not null,
  scenario_title text not null,
  passed boolean not null,
  score integer not null check (score >= 0 and score <= 100),
  duration_seconds integer not null default 0,
  instant_fail_reason text,
  pda_breakdown jsonb not null, -- 7-item WA PDA breakdown
  events jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_sim_runs_user on public.sim_runs (user_id, created_at desc);

-- 4. Real-World Supervisor Assessor Sessions
create table if not exists public.supervisor_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  state_code text not null default 'WA',
  quest_id text not null,
  quest_title text not null,
  duration_minutes integer not null check (duration_minutes >= 0),
  simulated_passed boolean not null,
  faults jsonb not null default '{}'::jsonb,
  positives integer not null default 0,
  ai_debrief jsonb,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists idx_supervisor_sessions_user on public.supervisor_sessions (user_id, created_at desc);

-- 5. Row Level Security (RLS)
alter table public.questions enable row level security;
alter table public.user_question_progress enable row level security;
alter table public.sim_runs enable row level security;
alter table public.supervisor_sessions enable row level security;

-- Public read access to question bank
create policy "Questions are readable by everyone"
  on public.questions for select
  using (true);

-- User-owned progress
create policy "Users manage own question progress"
  on public.user_question_progress for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- User-owned simulator runs
create policy "Users manage own sim runs"
  on public.sim_runs for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- User-owned supervisor sessions
create policy "Users manage own supervisor sessions"
  on public.supervisor_sessions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 6. Driving Trainer Portal Tables (Students, Behaviour Records & Allocated Tasks)
create table if not exists public.trainer_students (
  id uuid primary key default gen_random_uuid(),
  trainer_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  state_code text not null default 'WA',
  transmission text not null default 'Automatic',
  licence_stage text not null default 'Learner (L)',
  target_test_date date,
  logged_minutes integer not null default 0,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.student_behaviour_records (
  id uuid primary key default gen_random_uuid(),
  trainer_id uuid not null references auth.users(id) on delete cascade,
  student_id uuid not null references public.trainer_students(id) on delete cascade,
  lesson_date date not null default current_date,
  duration_minutes integer not null default 60,
  road_environment text not null,
  ratings jsonb not null,
  tags text[] not null default array[]::text[],
  critical_incidents integer not null default 0,
  trainer_notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.trainer_allocated_tasks (
  id uuid primary key default gen_random_uuid(),
  trainer_id uuid not null references auth.users(id) on delete cascade,
  student_id uuid not null references public.trainer_students(id) on delete cascade,
  title text not null,
  description text,
  task_type text not null,
  target_category text,
  due_date date,
  priority text not null default 'Normal',
  xp_reward integer not null default 100,
  coin_reward integer not null default 50,
  status text not null default 'assigned',
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.trainer_students enable row level security;
alter table public.student_behaviour_records enable row level security;
alter table public.trainer_allocated_tasks enable row level security;

create policy "Trainers manage own students"
  on public.trainer_students for all
  using (auth.uid() = trainer_id)
  with check (auth.uid() = trainer_id);

create policy "Trainers manage own behaviour records"
  on public.student_behaviour_records for all
  using (auth.uid() = trainer_id)
  with check (auth.uid() = trainer_id);

create policy "Trainers manage own allocated tasks"
  on public.trainer_allocated_tasks for all
  using (auth.uid() = trainer_id)
  with check (auth.uid() = trainer_id);

-- 7. Lesson Bookings & Official Training Records (Logbook Sign-Off)
create table if not exists public.trainer_lesson_bookings (
  id uuid primary key default gen_random_uuid(),
  trainer_id uuid not null references auth.users(id) on delete cascade,
  student_id uuid not null references public.trainer_students(id) on delete cascade,
  lesson_date date not null,
  start_time text not null,
  duration_minutes integer not null default 60,
  pickup_location text not null,
  lesson_focus text not null,
  fee_aud numeric(8, 2) not null default 80,
  payment_status text not null default 'Unpaid',
  status text not null default 'Scheduled',
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.student_training_records (
  id uuid primary key default gen_random_uuid(),
  trainer_id uuid not null references auth.users(id) on delete cascade,
  student_id uuid not null references public.trainer_students(id) on delete cascade,
  lesson_date date not null,
  start_time text not null,
  end_time text not null,
  duration_minutes integer not null default 60,
  is_night_drive boolean not null default false,
  odometer_start_km integer not null default 0,
  odometer_end_km integer not null default 0,
  weather_condition text not null default 'Dry',
  traffic_density text not null default 'Moderate',
  manoeuvres_practised text[] not null default array[]::text[],
  competency_status text not null default 'Developing',
  instructor_signed boolean not null default true,
  instructor_licence_no text not null,
  summary_notes text,
  created_at timestamptz not null default now()
);

alter table public.trainer_lesson_bookings enable row level security;
alter table public.student_training_records enable row level security;

create policy "Trainers manage own bookings"
  on public.trainer_lesson_bookings for all
  using (auth.uid() = trainer_id)
  with check (auth.uid() = trainer_id);

create policy "Trainers manage own training records"
  on public.student_training_records for all
  using (auth.uid() = trainer_id)
  with check (auth.uid() = trainer_id);
