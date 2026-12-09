-- 회원 인적사항 테이블 만들기
-- Supabase 대시보드 > SQL Editor 에 통째로 붙여넣고 Run 하면 됩니다.
-- (사진 게시판 board.sql 과 같은 프로젝트에서 실행하세요.)
--
-- 가입은 Supabase Auth 가 맡고, 가입할 때 함께 보낸 인적사항을
-- 아래 트리거가 member_profiles 에 옮겨 담습니다.

create table if not exists public.member_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 20),
  phone text check (char_length(phone) <= 20),
  birth_date date,
  gender text check (gender in ('male', 'female')),
  has_car boolean not null default false,
  car_seats smallint check (car_seats between 2 and 45),
  marital_status text check (marital_status in ('single', 'married')),
  created_at timestamptz not null default now()
);

alter table public.member_profiles enable row level security;

-- 개인정보라서 본인 것만 읽고 고칠 수 있습니다.
-- (임원이 명단을 봐야 하면 그때 관리자 정책을 따로 추가하세요.)
create policy "본인 정보 읽기" on public.member_profiles
  for select using (auth.uid() = id);
create policy "본인 정보 고치기" on public.member_profiles
  for update using (auth.uid() = id);

create or replace function public.handle_new_member()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  meta jsonb := new.raw_user_meta_data;
begin
  insert into public.member_profiles
    (id, name, phone, birth_date, gender, has_car, car_seats, marital_status)
  values (
    new.id,
    coalesce(nullif(meta ->> 'name', ''), '이름 없음'),
    meta ->> 'phone',
    nullif(meta ->> 'birth_date', '')::date,
    meta ->> 'gender',
    coalesce((meta ->> 'has_car')::boolean, false),
    nullif(meta ->> 'car_seats', '')::smallint,
    meta ->> 'marital_status'
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_member();
