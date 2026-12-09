-- 공지사항 테이블 만들기
-- Supabase 대시보드 > SQL Editor 에 통째로 붙여넣고 Run 하면 됩니다.
-- 공지는 대시보드 > Table Editor > notices 에서 행을 추가하면 앱에 바로 보여요.
-- 테이블이 비어 있거나 Supabase 가 연결되지 않았으면 앱은 샘플 공지를 보여 줍니다.

create table if not exists public.notices (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 100),
  content text,
  category text not null default '공지'
    check (category in ('공지', '행사', '회비', '봉사')),
  author text not null default '회장단',
  is_pinned boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.notices enable row level security;

-- 앱에서는 읽기만 합니다. 쓰기는 대시보드(관리자)에서만 할 수 있어요.
drop policy if exists "누구나 공지 읽기" on public.notices;
create policy "누구나 공지 읽기" on public.notices
  for select using (true);
