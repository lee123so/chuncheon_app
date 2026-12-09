-- 사진 게시판 테이블과 사진 저장소 만들기
-- Supabase 대시보드 > SQL Editor 에 통째로 붙여넣고 Run 하면 됩니다.

create table if not exists public.photo_posts (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 50),
  content text check (char_length(content) <= 1000),
  author text not null check (char_length(author) between 1 and 20),
  image_url text not null,
  created_at timestamptz not null default now()
);

alter table public.photo_posts enable row level security;

-- 지금은 로그인 기능이 없어서 누구나 읽고 쓸 수 있게 둡니다.
-- 로그인이 생기면 insert 정책을 로그인한 사람으로 좁혀 주세요.
create policy "누구나 게시글 읽기" on public.photo_posts
  for select using (true);
create policy "누구나 게시글 쓰기" on public.photo_posts
  for insert with check (true);

-- 사진 저장소 (공개 읽기, 5MB 이하 이미지만)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('board-photos', 'board-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "누구나 게시판 사진 올리기" on storage.objects
  for insert with check (bucket_id = 'board-photos');
