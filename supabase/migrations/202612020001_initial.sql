create extension if not exists "pgcrypto";

create type public.question_source as enum ('official_licensed', 'official_public', 'simulated');
create type public.question_type as enum ('listen_repeat', 'interview');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  exam_date date,
  target_band numeric(2,1),
  current_stage smallint not null default 1 check (current_stage between 1 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.content_sources (
  id uuid primary key default gen_random_uuid(),
  source_type public.question_source not null,
  name text not null,
  source_url text,
  license_status text not null default 'unverified',
  license_notes text,
  created_at timestamptz not null default now()
);

create table public.questions (
  id text primary key,
  question_type public.question_type not null,
  source_type public.question_source not null,
  source_id uuid references public.content_sources(id),
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.question_versions (
  question_id text not null references public.questions(id) on delete cascade,
  version integer not null check (version > 0),
  title text not null,
  prompt text not null,
  focus text not null,
  difficulty smallint not null check (difficulty between 1 and 5),
  duration_seconds integer not null check (duration_seconds > 0),
  scoring_rubric_version text not null default 'v1',
  created_at timestamptz not null default now(),
  primary key (question_id, version)
);

create table public.skills (
  id text primary key,
  stage smallint not null check (stage between 1 and 5),
  name text not null,
  description text not null
);

create table public.attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  question_id text not null,
  question_version integer not null,
  score numeric(5,2),
  accuracy numeric(5,2),
  improvement numeric(5,2),
  feedback text,
  recording_path text,
  scoring_version text not null,
  created_at timestamptz not null default now(),
  foreign key (question_id, question_version)
    references public.question_versions(question_id, version)
);

create table public.user_skill_mastery (
  user_id uuid not null references auth.users(id) on delete cascade,
  skill_id text not null references public.skills(id),
  mastery numeric(5,2) not null default 0 check (mastery between 0 and 100),
  status text not null default 'needs_training',
  consecutive_passes integer not null default 0,
  next_review_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, skill_id)
);

create table public.stage_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  stage smallint not null check (stage between 1 and 5),
  progress numeric(5,2) not null default 0 check (progress between 0 and 100),
  assessment_passes integer not null default 0,
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, stage)
);

alter table public.profiles enable row level security;
alter table public.attempts enable row level security;
alter table public.user_skill_mastery enable row level security;
alter table public.stage_progress enable row level security;
alter table public.questions enable row level security;
alter table public.question_versions enable row level security;
alter table public.skills enable row level security;
alter table public.content_sources enable row level security;

create policy "users read own profile" on public.profiles for select using (auth.uid() = id);
create policy "users update own profile" on public.profiles for update using (auth.uid() = id);
create policy "users insert own profile" on public.profiles for insert with check (auth.uid() = id);
create policy "users manage own attempts" on public.attempts for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "users manage own mastery" on public.user_skill_mastery for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "users read own progress" on public.stage_progress for select using (auth.uid() = user_id);
create policy "public reads active questions" on public.questions for select using (is_active = true);
create policy "public reads active question versions" on public.question_versions for select
using (exists (
  select 1 from public.questions
  where questions.id = question_versions.question_id and questions.is_active = true
));
create policy "public reads skills" on public.skills for select using (true);
create policy "public reads verified sources" on public.content_sources for select using (license_status = 'verified');

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('recordings', 'recordings', false, 10485760, array['audio/webm', 'audio/mp4', 'audio/mpeg'])
on conflict (id) do nothing;

create policy "users upload own recordings" on storage.objects for insert
with check (bucket_id = 'recordings' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "users read own recordings" on storage.objects for select
using (bucket_id = 'recordings' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "users delete own recordings" on storage.objects for delete
using (bucket_id = 'recordings' and (storage.foldername(name))[1] = auth.uid()::text);

insert into public.content_sources (source_type, name, license_status, license_notes)
values ('simulated', 'SpeakStage 原创仿真题库', 'verified', '原创内容，不宣称为 ETS 官方真题');

insert into public.questions (id, question_type, source_type, source_id, is_active)
select item.id, item.question_type::public.question_type, 'simulated', source.id, true
from public.content_sources source
cross join (values
  ('sim-lr-001', 'listen_repeat'),
  ('sim-lr-002', 'listen_repeat'),
  ('sim-int-001', 'interview')
) as item(id, question_type)
where source.name = 'SpeakStage 原创仿真题库';

insert into public.question_versions
  (question_id, version, title, prompt, focus, difficulty, duration_seconds)
values
  ('sim-lr-001', 1, '图书馆学习小组',
    'The study group will meet after class in the main library.',
    '保留句尾地点信息', 2, 12),
  ('sim-lr-002', 1, '课程材料领取',
    'You can pick up the course materials from the front desk tomorrow morning.',
    '时间与地点双信息', 2, 14),
  ('sim-int-001', 1, '学习习惯访谈',
    'Do you prefer studying alone or with other people? Please explain why.',
    '观点加具体理由', 1, 45);

insert into public.skills (id, stage, name, description) values
  ('clear-ending', 1, '词尾清晰度', '稳定发出词尾辅音'),
  ('retain-ending', 2, '句尾信息保留', '复述时保留地点、时间等句尾信息'),
  ('fast-start', 3, '快速启动', '听到采访问题后在三秒内开始回答'),
  ('support-detail', 4, '细节支撑', '使用具体细节支持观点'),
  ('exam-stability', 5, '考试稳定性', '在完整模考中连续达到目标区间');
