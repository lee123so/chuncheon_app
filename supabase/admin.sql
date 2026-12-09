-- 관리자 화면용 테이블 · 정책 · 함수
-- members.sql 과 roles.sql(member_profiles.role, is_admin()) 을 먼저 실행한 뒤에 실행하세요.
-- 여러 번 실행해도 괜찮습니다.
--
-- 여기서 만드는 것
--   1. schedule_events      : 일정(달력). 누구나 읽고 관리자만 쓰기
--   2. attendance_sessions  : 출석을 받을 모임(날짜·이름)
--      attendance_records   : 누가 출석했는지. 본인은 오늘 열린 모임에만 체크, 관리자는 전부
--   3. admin_member_list()  : 회원 명단 + 이메일 (관리자만)
--   4. admin_dashboard()    : 대시보드 숫자 모음 (관리자만)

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

-- 3. 회원 명단 (이메일 포함, 관리자만) ---------------------------------------

drop function if exists public.admin_member_list();
create function public.admin_member_list()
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
  created_at timestamptz,
  last_sign_in_at timestamptz
)
language sql
stable
security definer set search_path = public
as $$
  select p.id, u.email::text, p.name, p.phone, p.birth_date, p.gender,
         p.has_car, p.car_seats, p.marital_status, p.salvation_date,
         p.role, p.created_at, u.last_sign_in_at
  from public.member_profiles p
  join auth.users u on u.id = p.id
  where public.is_admin()
  order by p.name;
$$;

revoke all on function public.admin_member_list() from public, anon;
grant execute on function public.admin_member_list() to authenticated;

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
