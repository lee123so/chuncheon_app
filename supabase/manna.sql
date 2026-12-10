-- 오늘의 만나 · 만나 랭킹
-- members.sql 과 roles.sql(is_admin()) 을 먼저 실행한 뒤에 실행하세요. 여러 번 실행해도 괜찮습니다.
--
-- 여기서 만드는 것
--   1. manna_entries   : 회원이 남긴 오늘의 만나. 한 사람이 하루(한국 시간)에 하나씩
--   2. manna_ranking() : 만나를 남긴 날 수로 매긴 랭킹 (이름·성별·횟수·순위만 돌려줌)
--   3. my_manna_stats(): 내 만나 횟수와 순위

-- 1. 오늘의 만나 -------------------------------------------------------------

create table if not exists public.manna_entries (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null default auth.uid()
    references public.member_profiles (id) on delete cascade,
  entry_date date not null default (now() at time zone 'Asia/Seoul')::date,
  content text not null check (char_length(content) between 1 and 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (member_id, entry_date)
);

create index if not exists manna_entries_member_idx
  on public.manna_entries (member_id, entry_date desc);

alter table public.manna_entries enable row level security;

-- 내용은 본인과 관리자만 읽는다. 랭킹은 아래 함수로 횟수만 공개한다.
drop policy if exists "본인 만나 읽기" on public.manna_entries;
create policy "본인 만나 읽기" on public.manna_entries
  for select using (auth.uid() = member_id or public.is_admin());

-- 오늘(한국 시간) 것만 쓰고 고칠 수 있다. 지난 날짜를 몰아서 채울 수 없게.
drop policy if exists "본인 오늘 만나 쓰기" on public.manna_entries;
create policy "본인 오늘 만나 쓰기" on public.manna_entries
  for insert with check (
    auth.uid() = member_id
    and entry_date = (now() at time zone 'Asia/Seoul')::date
  );

drop policy if exists "본인 오늘 만나 고치기" on public.manna_entries;
create policy "본인 오늘 만나 고치기" on public.manna_entries
  for update
  using (auth.uid() = member_id and entry_date = (now() at time zone 'Asia/Seoul')::date)
  with check (auth.uid() = member_id and entry_date = (now() at time zone 'Asia/Seoul')::date);

drop policy if exists "관리자 만나 지우기" on public.manna_entries;
create policy "관리자 만나 지우기" on public.manna_entries
  for delete using (auth.uid() = member_id or public.is_admin());

grant select, insert, update, delete on public.manna_entries to authenticated;

-- 2. 만나 랭킹 ---------------------------------------------------------------
-- 만나를 남긴 날 수가 많은 순. 같으면 같은 순위.
-- since 를 주면 그 날짜부터만 센다. (예: 이번 달 랭킹)

create or replace function public.manna_ranking(limit_count integer default 10, since date default null)
returns table (member_id uuid, name text, gender text, count bigint, rank bigint)
language sql
stable
security definer
set search_path = public
as $$
  select p.id, p.name, p.gender, c.cnt,
         rank() over (order by c.cnt desc)
  from (
    select e.member_id, count(*) as cnt, max(e.updated_at) as last_at
    from public.manna_entries e
    where since is null or e.entry_date >= since
    group by e.member_id
  ) c
  join public.member_profiles p on p.id = c.member_id
  order by c.cnt desc, c.last_at asc
  limit greatest(1, least(coalesce(limit_count, 10), 100));
$$;

grant execute on function public.manna_ranking(integer, date) to anon, authenticated;

-- 3. 내 만나 횟수 · 순위 -------------------------------------------------------

create or replace function public.my_manna_stats()
returns table (count bigint, rank bigint)
language sql
stable
security definer
set search_path = public
as $$
  with counts as (
    select e.member_id, count(*) as cnt
    from public.manna_entries e
    group by e.member_id
  ), ranked as (
    select member_id, cnt, rank() over (order by cnt desc) as rnk from counts
  )
  select coalesce((select cnt from ranked where member_id = auth.uid()), 0),
         (select rnk from ranked where member_id = auth.uid());
$$;

grant execute on function public.my_manna_stats() to authenticated;
