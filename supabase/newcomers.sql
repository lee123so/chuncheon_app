-- 새가족 관리 (newcomers.sql)
-- members.sql · roles.sql · admin.sql(departments) 를 먼저 실행한 뒤에 실행하세요.
-- 여러 번 실행해도 괜찮습니다.
--
-- 여기서 만드는 것
--   1. newcomers       : 새가족 명단과 정착 단계 · 담당자 · 다음 연락일
--   2. newcomer_notes  : 새가족별 돌봄 기록 (연락·만남·교육 메모)
-- 새가족 정보는 민감하므로 읽기 · 쓰기 모두 관리자(is_admin())만 할 수 있습니다.

-- 1. 새가족 ------------------------------------------------------------------

create table if not exists public.newcomers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 30),
  phone text check (char_length(phone) <= 20),
  gender text check (gender in ('male', 'female')),
  birth_year smallint check (birth_year between 1900 and 2100),
  -- 앱에 가입한 회원이면 이어 둔다. (가입 회원을 새가족으로 등록할 때)
  member_id uuid unique references public.member_profiles (id) on delete set null,
  first_visit_date date not null default ((now() at time zone 'Asia/Seoul')::date),
  invited_by text check (char_length(invited_by) <= 30),
  -- 정착 단계: 첫 방문 → 연락 → 새가족 교육 → 부서 배치 → 정착
  stage text not null default 'first_visit'
    check (stage in ('first_visit', 'contacted', 'education', 'assigned', 'settled')),
  caretaker_id uuid references public.member_profiles (id) on delete set null,
  department_id text references public.departments (id) on delete set null,
  next_contact_date date,
  education_done_date date,
  settled_date date,
  memo text check (char_length(memo) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists newcomers_stage_idx
  on public.newcomers (stage, first_visit_date desc);
create index if not exists newcomers_caretaker_idx
  on public.newcomers (caretaker_id);

create or replace function public.touch_newcomer_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists touch_newcomer_updated_at on public.newcomers;
create trigger touch_newcomer_updated_at
  before update on public.newcomers
  for each row execute function public.touch_newcomer_updated_at();

alter table public.newcomers enable row level security;

drop policy if exists "관리자 새가족 관리" on public.newcomers;
create policy "관리자 새가족 관리" on public.newcomers
  for all using (public.is_admin()) with check (public.is_admin());

-- 2. 돌봄 기록 ----------------------------------------------------------------

create table if not exists public.newcomer_notes (
  id uuid primary key default gen_random_uuid(),
  newcomer_id uuid not null references public.newcomers (id) on delete cascade,
  kind text not null default 'memo'
    check (kind in ('call', 'visit', 'education', 'memo')),
  content text not null check (char_length(content) between 1 and 1000),
  note_date date not null default ((now() at time zone 'Asia/Seoul')::date),
  author_id uuid default auth.uid() references public.member_profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists newcomer_notes_newcomer_idx
  on public.newcomer_notes (newcomer_id, note_date desc);

alter table public.newcomer_notes enable row level security;

drop policy if exists "관리자 새가족 기록 관리" on public.newcomer_notes;
create policy "관리자 새가족 기록 관리" on public.newcomer_notes
  for all using (public.is_admin()) with check (public.is_admin());
