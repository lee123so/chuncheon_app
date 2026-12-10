-- 관리자 화면용 테이블 · 정책 · 함수
-- members.sql 과 roles.sql(member_profiles.role, is_admin()) 을 먼저 실행한 뒤에 실행하세요.
-- 여러 번 실행해도 괜찮습니다.
--
-- 여기서 만드는 것
--   1. schedule_events      : 일정(달력). 누구나 읽고 관리자만 쓰기
--   2. attendance_sessions  : 출석을 받을 모임(날짜·이름)
--      attendance_records   : 누가 출석했는지. 본인은 오늘 열린 모임에만 체크, 관리자는 전부
--   4. admin_dashboard()    : 대시보드 숫자 모음 (관리자만)
--   5. departments          : 부서 (이름·순서를 관리자가 바꿈, 부서 채널과 연동)
--   6. member_grades        : 회원 등급 + admin_members() 회원 명단
--   7. carpool_plans.attendance_session_id : 카풀은 출석한 사람으로만

-- 1. 일정 ------------------------------------------------------------------

create table if not exists public.schedule_events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 50),
  event_date date not null,
  start_time text check (start_time ~ '^[0-2][0-9]:[0-5][0-9]$'),
  place text check (char_length(place) <= 50),
  category text not null default '모임'
    check (category in ('예배', '교제', '봉사', '모임')),
  memo text check (char_length(memo) <= 500),
  created_at timestamptz not null default now()
);

create index if not exists schedule_events_date_idx
  on public.schedule_events (event_date, start_time);

alter table public.schedule_events enable row level security;

drop policy if exists "누구나 일정 읽기" on public.schedule_events;
create policy "누구나 일정 읽기" on public.schedule_events
  for select using (true);
drop policy if exists "관리자 일정 쓰기" on public.schedule_events;
create policy "관리자 일정 쓰기" on public.schedule_events
  for all using (public.is_admin()) with check (public.is_admin());

-- 2. 출석 ------------------------------------------------------------------

create table if not exists public.attendance_sessions (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 50),
  session_date date not null,
  -- 열려 있는 동안에만 회원이 스스로 출석 체크할 수 있다.
  is_open boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists attendance_sessions_date_idx
  on public.attendance_sessions (session_date desc);

create table if not exists public.attendance_records (
  session_id uuid not null references public.attendance_sessions (id) on delete cascade,
  member_id uuid not null default auth.uid() references public.member_profiles (id) on delete cascade,
  method text not null default 'self' check (method in ('self', 'admin')),
  checked_at timestamptz not null default now(),
  primary key (session_id, member_id)
);

create index if not exists attendance_records_member_idx
  on public.attendance_records (member_id);

alter table public.attendance_sessions enable row level security;
alter table public.attendance_records enable row level security;

drop policy if exists "회원 출석 모임 읽기" on public.attendance_sessions;
create policy "회원 출석 모임 읽기" on public.attendance_sessions
  for select using (auth.uid() is not null);
drop policy if exists "관리자 출석 모임 관리" on public.attendance_sessions;
create policy "관리자 출석 모임 관리" on public.attendance_sessions
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "본인 출석 기록 읽기" on public.attendance_records;
create policy "본인 출석 기록 읽기" on public.attendance_records
  for select using (auth.uid() = member_id);

-- 본인은 '오늘(한국 시간) 열린 모임'에만 스스로 체크할 수 있다.
drop policy if exists "본인 출석 체크" on public.attendance_records;
create policy "본인 출석 체크" on public.attendance_records
  for insert with check (
    auth.uid() = member_id
    and method = 'self'
    and exists (
      select 1 from public.attendance_sessions s
      where s.id = session_id
        and s.is_open
        and s.session_date = (now() at time zone 'Asia/Seoul')::date
    )
  );

drop policy if exists "관리자 출석 기록 관리" on public.attendance_records;
create policy "관리자 출석 기록 관리" on public.attendance_records
  for all using (public.is_admin()) with check (public.is_admin());

-- 4. 대시보드 숫자 (관리자만) -------------------------------------------------

drop function if exists public.admin_dashboard();
create function public.admin_dashboard()
returns jsonb
language plpgsql
stable
security definer set search_path = public
as $$
declare
  today date := (now() at time zone 'Asia/Seoul')::date;
  result jsonb;
  push_count bigint;
begin
  if not public.is_admin() then
    raise exception '관리자만 볼 수 있어요.' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'member_count', (select count(*) from public.member_profiles),
    'admin_count', (select count(*) from public.member_profiles where role = 'admin'),
    'new_member_count', (select count(*) from public.member_profiles
                         where created_at >= now() - interval '30 days'),
    'car_owner_count', (select count(*) from public.member_profiles where has_car),
    'married_count', (select count(*) from public.member_profiles where marital_status = 'married'),
    'salvation_this_month', (select count(*) from public.member_profiles
                             where extract(month from salvation_date) = extract(month from today)),
    'notice_count', (select count(*) from public.notices),
    'upcoming_event_count', (select count(*) from public.schedule_events
                             where event_date between today and today + 30),
    'prayer_week_count', (select count(*) from public.prayer_requests
                          where created_at >= now() - interval '7 days'),
    'album_count', (select count(*) from public.photo_albums),
    'photo_count', (select count(*) from public.photo_posts),
    'channel_post_week_count', (select count(*) from public.channel_posts
                                where created_at >= now() - interval '7 days'),
    'latest_session', (
      select jsonb_build_object(
        'id', s.id, 'title', s.title, 'session_date', s.session_date,
        'attended', (select count(*) from public.attendance_records r where r.session_id = s.id)
      )
      from public.attendance_sessions s
      order by s.session_date desc, s.created_at desc
      limit 1
    )
  ) into result;

  -- 푸시 알림 테이블(push.sql)은 아직 없을 수도 있어서 따로 센다.
  if to_regclass('public.push_subscriptions') is not null then
    execute 'select count(*) from public.push_subscriptions' into push_count;
  end if;

  return result || jsonb_build_object('push_subscriber_count', push_count);
end;
$$;

revoke all on function public.admin_dashboard() from public, anon;
grant execute on function public.admin_dashboard() to authenticated;

-- 5. 부서 (해마다 이름이 바뀔 수 있어서 관리자 화면에서 고친다) -------------------
-- id 는 부서 채널 글(channel_posts.channel_id)과 이어지는 고유값이라 이름을 바꿔도 그대로다.

create table if not exists public.departments (
  id text primary key default substr(md5(random()::text), 1, 8),
  name text not null check (char_length(name) between 1 and 20),
  description text check (char_length(description) <= 100),
  emoji text not null default '👥' check (char_length(emoji) <= 8),
  color text not null default 'sky'
    check (color in ('rose', 'sky', 'amber', 'emerald', 'violet', 'orange', 'teal', 'pink', 'indigo', 'lime')),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

insert into public.departments (id, name, description, emoji, color, sort_order)
values
  ('love', '사랑부', '서로 사랑하며 섬기는 사랑부 채널', '❤️', 'rose', 1),
  ('unity', '합심부', '마음을 모아 함께하는 합심부 채널', '🤝', 'sky', 2),
  ('thanks', '감사부', '범사에 감사하는 감사부 채널', '🙏', 'amber', 3)
on conflict (id) do nothing;

alter table public.departments enable row level security;

drop policy if exists "누구나 부서 읽기" on public.departments;
create policy "누구나 부서 읽기" on public.departments
  for select using (true);
drop policy if exists "관리자 부서 관리" on public.departments;
create policy "관리자 부서 관리" on public.departments
  for all using (public.is_admin()) with check (public.is_admin());

-- 6. 회원 등급 (이름은 관리자가 정한다) -----------------------------------------
-- permissions 는 나중에 등급별로 관리자 메뉴 권한을 나눌 때 쓴다. (예: {'notices','schedule'})
-- 지금은 member_profiles.role = 'admin' 인 회원만 관리자 화면에 들어올 수 있다.

create table if not exists public.member_grades (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 1 and 20),
  description text check (char_length(description) <= 100),
  sort_order integer not null default 0,
  permissions text[] not null default '{}',
  created_at timestamptz not null default now()
);

alter table public.member_grades enable row level security;

drop policy if exists "회원 등급 읽기" on public.member_grades;
create policy "회원 등급 읽기" on public.member_grades
  for select using (auth.uid() is not null);
drop policy if exists "관리자 등급 관리" on public.member_grades;
create policy "관리자 등급 관리" on public.member_grades
  for all using (public.is_admin()) with check (public.is_admin());

alter table public.member_profiles
  add column if not exists department_id text references public.departments (id) on delete set null;
alter table public.member_profiles
  add column if not exists grade_id uuid references public.member_grades (id) on delete set null;

-- 부서와 등급은 관리자만 정할 수 있다. (본인 정보 고치기로 바꾸지 못하게)
create or replace function public.guard_member_assignment()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if (new.department_id is distinct from old.department_id
      or new.grade_id is distinct from old.grade_id)
     and auth.uid() is not null
     and not public.is_admin() then
    raise exception '부서와 등급은 관리자만 바꿀 수 있어요.';
  end if;
  return new;
end;
$$;

revoke execute on function public.guard_member_assignment() from public, anon, authenticated;

drop trigger if exists guard_member_assignment on public.member_profiles;
create trigger guard_member_assignment
  before update on public.member_profiles
  for each row execute function public.guard_member_assignment();

-- 회원 명단 + 이메일 + 부서·등급 (관리자만)
-- (예전 이름 admin_member_list 는 더 이상 쓰지 않는다)
create or replace function public.admin_members()
returns table (
  id uuid,
  email text,
  name text,
  phone text,
  birth_date date,
  gender text,
  has_car boolean,
  car_seats smallint,
  marital_status text,
  salvation_date date,
  role text,
  department_id text,
  grade_id uuid,
  created_at timestamptz,
  last_sign_in_at timestamptz
)
language sql
stable
security definer set search_path = public
as $$
  select p.id, u.email::text, p.name, p.phone, p.birth_date, p.gender,
         p.has_car, p.car_seats, p.marital_status, p.salvation_date,
         p.role, p.department_id, p.grade_id, p.created_at, u.last_sign_in_at
  from public.member_profiles p
  join auth.users u on u.id = p.id
  where public.is_admin()
  order by p.name;
$$;

revoke all on function public.admin_members() from public, anon;
grant execute on function public.admin_members() to authenticated;

-- 7. 카풀은 그날 출석한 사람으로만 짠다 -------------------------------------------
alter table public.carpool_plans
  add column if not exists attendance_session_id uuid
    references public.attendance_sessions (id) on delete set null;

-- 8. 등급(직분) 배지: 한 사람에게 여러 개 달 수 있다 ------------------------------
-- grade_id(하나)는 예전 칸이라 남겨 두고, 이제 grade_ids(여러 개)를 쓴다.
alter table public.member_profiles
  add column if not exists grade_ids uuid[] not null default '{}';

update public.member_profiles
   set grade_ids = array[grade_id]
 where grade_id is not null and not (grade_id = any(grade_ids));

create or replace function public.guard_member_assignment()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if (new.department_id is distinct from old.department_id
      or new.grade_id is distinct from old.grade_id
      or new.grade_ids is distinct from old.grade_ids)
     and auth.uid() is not null
     and not public.is_admin() then
    raise exception '부서와 등급은 관리자만 바꿀 수 있어요.';
  end if;
  return new;
end;
$$;

-- 등급을 지우면 회원 배지에서도 뺀다.
create or replace function public.remove_deleted_grade()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  update public.member_profiles
     set grade_ids = array_remove(grade_ids, old.id)
   where old.id = any(grade_ids);
  return old;
end;
$$;
revoke execute on function public.remove_deleted_grade() from public, anon, authenticated;

drop trigger if exists remove_deleted_grade on public.member_grades;
create trigger remove_deleted_grade
  after delete on public.member_grades
  for each row execute function public.remove_deleted_grade();

-- 회원별 등급 배지 (관리자만)
create or replace function public.admin_member_badges()
returns table (id uuid, grade_ids uuid[])
language sql
stable
security definer set search_path = public
as $$
  select p.id, p.grade_ids from public.member_profiles p where public.is_admin();
$$;
revoke all on function public.admin_member_badges() from public, anon;
grant execute on function public.admin_member_badges() to authenticated;
