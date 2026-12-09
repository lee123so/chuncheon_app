-- 기도부탁 게시판 테이블 만들기
-- Supabase 대시보드 > SQL Editor 에 통째로 붙여넣고 Run 하면 됩니다.
-- (사진 게시판 board.sql 과 따로 실행해도 됩니다.)

create table if not exists public.prayer_requests (
  id uuid primary key default gen_random_uuid(),
  content text not null check (char_length(content) between 1 and 500),
  author text not null check (char_length(author) between 1 and 20),
  is_anonymous boolean not null default false,
  pray_count integer not null default 0 check (pray_count >= 0),
  created_at timestamptz not null default now()
);

alter table public.prayer_requests enable row level security;

-- 지금은 로그인 기능이 없어서 누구나 읽고 쓸 수 있게 둡니다.
-- 로그인이 생기면 insert 정책을 로그인한 사람으로 좁혀 주세요.
drop policy if exists "누구나 기도부탁 읽기" on public.prayer_requests;
create policy "누구나 기도부탁 읽기" on public.prayer_requests
  for select using (true);
drop policy if exists "누구나 기도부탁 쓰기" on public.prayer_requests;
create policy "누구나 기도부탁 쓰기" on public.prayer_requests
  for insert with check (pray_count = 0);

-- "함께 기도해요" 숫자는 이 함수로만 1씩 올리고 내릴 수 있어요.
-- (update 권한을 열지 않아서 다른 사람 글 내용은 고칠 수 없어요.)
create or replace function public.pray_for_request(request_id uuid, delta integer)
returns integer
language sql
security definer
set search_path = public
as $$
  update public.prayer_requests
     set pray_count = greatest(0, pray_count + case when delta > 0 then 1 else -1 end)
   where id = request_id
  returning pray_count;
$$;

grant execute on function public.pray_for_request(uuid, integer) to anon, authenticated;
