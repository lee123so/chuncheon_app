-- 댓글 · 좋아요 (comments.sql)
--
-- 사진(photo), 기도부탁(prayer), 부서 채널 글(channel)에 댓글과 좋아요를 답니다.
-- 한 테이블에 target_type + target_id 로 어떤 글에 단 것인지 기록합니다.
--
-- - 읽기: 로그인한 회원만
-- - 댓글 쓰기: 로그인한 회원 (이름은 회원 정보의 이름으로 자동 저장)
-- - 댓글 지우기: 본인 또는 관리자
-- - 좋아요: 회원 한 명이 글 하나에 한 번, 본인만 취소
-- - 글이 지워지면 그 글의 댓글·좋아요도 같이 지워집니다.
--
-- members.sql, board.sql, prayer.sql, channel.sql, roles.sql(is_admin) 다음에 실행하세요.
-- 여러 번 실행해도 괜찮습니다.

-- 1. 댓글
create table if not exists public.post_comments (
  id uuid primary key default gen_random_uuid(),
  target_type text not null check (target_type in ('photo', 'prayer', 'channel')),
  target_id uuid not null,
  content text not null check (char_length(content) between 1 and 500),
  author text not null default '' check (char_length(author) <= 20),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists post_comments_target_idx
  on public.post_comments (target_type, target_id, created_at);

alter table public.post_comments enable row level security;

drop policy if exists "회원 댓글 읽기" on public.post_comments;
create policy "회원 댓글 읽기" on public.post_comments
  for select using (auth.uid() is not null);
drop policy if exists "회원 댓글 쓰기" on public.post_comments;
create policy "회원 댓글 쓰기" on public.post_comments
  for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "본인·관리자 댓글 지우기" on public.post_comments;
create policy "본인·관리자 댓글 지우기" on public.post_comments
  for delete using (user_id = auth.uid() or public.is_admin());

-- 댓글 이름은 앱이 보낸 값 대신 회원 정보의 이름으로 채운다. (다른 사람 이름으로 못 쓰게)
create or replace function public.fill_comment_author()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.user_id := auth.uid();
  new.author := coalesce(
    (select left(name, 20) from public.member_profiles where id = auth.uid()),
    nullif(left(new.author, 20), ''),
    '회원'
  );
  return new;
end;
$$;

drop trigger if exists post_comments_fill_author on public.post_comments;
create trigger post_comments_fill_author
  before insert on public.post_comments
  for each row execute function public.fill_comment_author();

-- 2. 좋아요
create table if not exists public.post_likes (
  target_type text not null check (target_type in ('photo', 'prayer', 'channel')),
  target_id uuid not null,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (target_type, target_id, user_id)
);

alter table public.post_likes enable row level security;

drop policy if exists "회원 좋아요 읽기" on public.post_likes;
create policy "회원 좋아요 읽기" on public.post_likes
  for select using (auth.uid() is not null);
drop policy if exists "회원 좋아요 누르기" on public.post_likes;
create policy "회원 좋아요 누르기" on public.post_likes
  for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "본인 좋아요 취소" on public.post_likes;
create policy "본인 좋아요 취소" on public.post_likes
  for delete using (user_id = auth.uid());

-- 3. 글이 지워지면 댓글·좋아요도 지우기
create or replace function public.delete_post_reactions()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.post_comments
   where target_type = tg_argv[0] and target_id = old.id;
  delete from public.post_likes
   where target_type = tg_argv[0] and target_id = old.id;
  return old;
end;
$$;

drop trigger if exists photo_posts_delete_reactions on public.photo_posts;
create trigger photo_posts_delete_reactions
  after delete on public.photo_posts
  for each row execute function public.delete_post_reactions('photo');

drop trigger if exists prayer_requests_delete_reactions on public.prayer_requests;
create trigger prayer_requests_delete_reactions
  after delete on public.prayer_requests
  for each row execute function public.delete_post_reactions('prayer');

drop trigger if exists channel_posts_delete_reactions on public.channel_posts;
create trigger channel_posts_delete_reactions
  after delete on public.channel_posts
  for each row execute function public.delete_post_reactions('channel');
