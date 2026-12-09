-- 사진첩(앨범 + 사진) 테이블과 사진 저장소 만들기
-- Supabase 대시보드 > SQL Editor 에 통째로 붙여넣고 Run 하면 됩니다.
-- 여러 번 실행해도 괜찮습니다. (예전 버전을 이미 실행했어도 다시 실행하면 앨범 기능이 추가됩니다)

create table if not exists public.photo_albums (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 50),
  description text check (char_length(description) <= 300),
  author text not null check (char_length(author) between 1 and 20),
  created_at timestamptz not null default now()
);

create table if not exists public.photo_posts (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 1000),
  content text check (char_length(content) <= 1000),
  author text not null check (char_length(author) between 1 and 20),
  image_url text not null,
  created_at timestamptz not null default now()
);

alter table public.photo_posts
  add column if not exists album_id uuid references public.photo_albums (id) on delete set null;
create index if not exists photo_posts_album_id_idx on public.photo_posts (album_id, created_at desc);

-- 예전 버전에서는 제목이 50자 제한이었는데, 이제 사진 설명을 제목으로도 쓰므로 늘립니다.
alter table public.photo_posts drop constraint if exists photo_posts_title_check;
alter table public.photo_posts
  add constraint photo_posts_title_check check (char_length(title) between 1 and 1000);

alter table public.photo_albums enable row level security;
alter table public.photo_posts enable row level security;

-- 지금은 로그인 기능이 없어서 누구나 읽고 쓸 수 있게 둡니다.
-- 로그인이 생기면 insert 정책을 로그인한 사람으로 좁혀 주세요.
drop policy if exists "누구나 앨범 읽기" on public.photo_albums;
create policy "누구나 앨범 읽기" on public.photo_albums for select using (true);
drop policy if exists "누구나 앨범 만들기" on public.photo_albums;
create policy "누구나 앨범 만들기" on public.photo_albums for insert with check (true);

drop policy if exists "누구나 게시글 읽기" on public.photo_posts;
create policy "누구나 게시글 읽기" on public.photo_posts for select using (true);
drop policy if exists "누구나 게시글 쓰기" on public.photo_posts;
create policy "누구나 게시글 쓰기" on public.photo_posts for insert with check (true);

-- 사진 저장소 (공개 읽기, 5MB 이하 이미지만)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('board-photos', 'board-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "누구나 게시판 사진 올리기" on storage.objects;
create policy "누구나 게시판 사진 올리기" on storage.objects
  for insert with check (bucket_id = 'board-photos');
