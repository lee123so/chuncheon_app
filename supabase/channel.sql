-- 부서 채널(공지 + 게시물) 테이블 만들기
-- Supabase 대시보드 > SQL Editor 에 통째로 붙여넣고 Run 하면 됩니다.
-- 채널 목록(사랑부, 합심부, 감사부)은 앱의 src/data/channel.ts 에 있고,
-- channel_id 에는 그 id(love, unity, thanks ...)가 들어갑니다.

create table if not exists public.channel_posts (
  id uuid primary key default gen_random_uuid(),
  channel_id text not null check (char_length(channel_id) between 1 and 30),
  type text not null default 'post' check (type in ('notice', 'post')),
  title text not null check (char_length(title) between 1 and 50),
  content text check (char_length(content) <= 2000),
  author text not null check (char_length(author) between 1 and 20),
  created_at timestamptz not null default now()
);

create index if not exists channel_posts_channel_created_idx
  on public.channel_posts (channel_id, created_at desc);

alter table public.channel_posts enable row level security;

-- 지금은 로그인 기능이 없어서 누구나 읽고 쓸 수 있게 둡니다.
-- 로그인이 생기면 공지(type = 'notice')는 부서장만 쓰도록 좁혀 주세요.
drop policy if exists "누구나 채널 글 읽기" on public.channel_posts;
create policy "누구나 채널 글 읽기" on public.channel_posts
  for select using (true);
drop policy if exists "누구나 채널 글 쓰기" on public.channel_posts;
create policy "누구나 채널 글 쓰기" on public.channel_posts
  for insert with check (true);
