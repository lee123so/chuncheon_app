-- 차량편성(카풀) 테이블 만들기
-- Supabase 대시보드 > SQL Editor 에 통째로 붙여넣고 Run 하면 됩니다.
-- 회원 정보 테이블(members.sql)을 먼저 실행한 뒤에 실행하세요.

create table if not exists public.carpool_plans (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 50),
  service_date date not null,
  meeting_place text check (char_length(meeting_place) <= 50),
  memo text check (char_length(memo) <= 300),
  -- [{ driverId, driverName, seats, passengerList: [{ id, name }] }]
  car_list jsonb not null default '[]'::jsonb,
  is_published boolean not null default false,
  updated_at timestamptz not null default now()
);

alter table public.carpool_plans enable row level security;

-- 게시된 편성표는 누구나 볼 수 있습니다.
drop policy if exists "게시된 차량편성 읽기" on public.carpool_plans;
create policy "게시된 차량편성 읽기" on public.carpool_plans
  for select using (is_published or auth.uid() is not null);

-- 아직 관리자 권한(역할)이 없어서 로그인한 회원이면 누구나 편성을 저장할 수 있습니다.
-- 관리자 역할이 생기면 아래 세 정책을 관리자만으로 좁혀 주세요.
drop policy if exists "로그인 회원 차량편성 만들기" on public.carpool_plans;
create policy "로그인 회원 차량편성 만들기" on public.carpool_plans
  for insert with check (auth.uid() is not null);
drop policy if exists "로그인 회원 차량편성 고치기" on public.carpool_plans;
create policy "로그인 회원 차량편성 고치기" on public.carpool_plans
  for update using (auth.uid() is not null);
drop policy if exists "로그인 회원 차량편성 지우기" on public.carpool_plans;
create policy "로그인 회원 차량편성 지우기" on public.carpool_plans
  for delete using (auth.uid() is not null);

-- 차량 배정용 명단: 이름 · 차량 유무 · 몇인승만 돌려줍니다.
-- (전화번호, 생년월일 같은 개인정보는 내보내지 않습니다.)
create or replace function public.carpool_member_list()
returns table (id uuid, name text, has_car boolean, car_seats smallint)
language sql
security definer set search_path = public
stable
as $$
  select p.id, p.name, p.has_car, p.car_seats
  from public.member_profiles p
  where auth.uid() is not null
  order by p.has_car desc, p.name;
$$;

revoke all on function public.carpool_member_list() from public, anon;
grant execute on function public.carpool_member_list() to authenticated;
