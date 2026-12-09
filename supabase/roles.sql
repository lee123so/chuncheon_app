-- 회원 역할(관리자/일반) + 로그인 회원만 글쓰기 + 관리자 권한
-- 다른 SQL 파일(members, board, notices, prayer, channel, carpool)을 모두 실행한 뒤 마지막에 실행하세요.
-- 여러 번 실행해도 괜찮습니다.
--
-- 처음 관리자 지정 (가입한 뒤 SQL Editor 에서 한 번):
--   update public.member_profiles set role = 'admin'
--   where id = (select id from auth.users where email = '관리자이메일');

-- ─────────────────────────────────────────────
-- 1. 역할 칸과 is_admin() 함수
-- ─────────────────────────────────────────────
alter table public.member_profiles
  add column if not exists role text not null default 'member';
alter table public.member_profiles drop constraint if exists member_profiles_role_check;
alter table public.member_profiles
  add constraint member_profiles_role_check check (role in ('member', 'admin'));

-- 지금 로그인한 사람이 관리자인지. (정책 안에서 써도 무한 반복되지 않게 security definer)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1 from public.member_profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

grant execute on function public.is_admin() to anon, authenticated;

-- 회원이 스스로 관리자가 되지 못하게 막습니다.
-- (SQL Editor 처럼 로그인 사용자가 없는 곳과 관리자는 바꿀 수 있어요.)
create or replace function public.guard_member_role()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if new.role is distinct from old.role
     and auth.uid() is not null
     and not public.is_admin() then
    raise exception '역할은 관리자만 바꿀 수 있어요.';
  end if;
  return new;
end;
$$;

drop trigger if exists guard_member_role on public.member_profiles;
create trigger guard_member_role
  before update on public.member_profiles
  for each row execute function public.guard_member_role();

-- 관리자는 회원 명단 전체를 보고 고치고 지울 수 있습니다.
drop policy if exists "관리자 회원 읽기" on public.member_profiles;
create policy "관리자 회원 읽기" on public.member_profiles
  for select using (public.is_admin());
drop policy if exists "관리자 회원 고치기" on public.member_profiles;
create policy "관리자 회원 고치기" on public.member_profiles
  for update using (public.is_admin());
drop policy if exists "관리자 회원 지우기" on public.member_profiles;
create policy "관리자 회원 지우기" on public.member_profiles
  for delete using (public.is_admin());

-- 내 역할 확인용 (로그인 직후 앱이 부릅니다)
create or replace function public.my_member_role()
returns text
language sql
stable
security definer set search_path = public
as $$
  select role from public.member_profiles where id = auth.uid();
$$;

grant execute on function public.my_member_role() to authenticated;

-- ─────────────────────────────────────────────
-- 2. 글에 작성자 계정(user_id) 칸 추가
-- ─────────────────────────────────────────────
alter table public.photo_albums
  add column if not exists user_id uuid default auth.uid() references auth.users (id) on delete set null;
alter table public.photo_posts
  add column if not exists user_id uuid default auth.uid() references auth.users (id) on delete set null;
alter table public.prayer_requests
  add column if not exists user_id uuid default auth.uid() references auth.users (id) on delete set null;
alter table public.channel_posts
  add column if not exists user_id uuid default auth.uid() references auth.users (id) on delete set null;

-- ─────────────────────────────────────────────
-- 3. 사진첩: 로그인 회원만 올리기, 본인·관리자만 고치기/지우기
-- ─────────────────────────────────────────────
drop policy if exists "누구나 앨범 만들기" on public.photo_albums;
drop policy if exists "회원 앨범 만들기" on public.photo_albums;
create policy "회원 앨범 만들기" on public.photo_albums
  for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "본인·관리자 앨범 고치기" on public.photo_albums;
create policy "본인·관리자 앨범 고치기" on public.photo_albums
  for update using (user_id = auth.uid() or public.is_admin());
drop policy if exists "본인·관리자 앨범 지우기" on public.photo_albums;
create policy "본인·관리자 앨범 지우기" on public.photo_albums
  for delete using (user_id = auth.uid() or public.is_admin());

drop policy if exists "누구나 게시글 쓰기" on public.photo_posts;
drop policy if exists "회원 사진 올리기" on public.photo_posts;
create policy "회원 사진 올리기" on public.photo_posts
  for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "본인·관리자 사진 고치기" on public.photo_posts;
create policy "본인·관리자 사진 고치기" on public.photo_posts
  for update using (user_id = auth.uid() or public.is_admin());
drop policy if exists "본인·관리자 사진 지우기" on public.photo_posts;
create policy "본인·관리자 사진 지우기" on public.photo_posts
  for delete using (user_id = auth.uid() or public.is_admin());

-- 사진 파일 저장소
drop policy if exists "누구나 게시판 사진 올리기" on storage.objects;
drop policy if exists "회원 게시판 사진 올리기" on storage.objects;
create policy "회원 게시판 사진 올리기" on storage.objects
  for insert to authenticated with check (bucket_id = 'board-photos');
drop policy if exists "본인·관리자 게시판 사진 지우기" on storage.objects;
create policy "본인·관리자 게시판 사진 지우기" on storage.objects
  for delete using (
    bucket_id = 'board-photos'
    and (owner_id = auth.uid()::text or public.is_admin())
  );

-- ─────────────────────────────────────────────
-- 4. 공지사항: 관리자만 쓰기/고치기/지우기
-- ─────────────────────────────────────────────
drop policy if exists "관리자 공지 쓰기" on public.notices;
create policy "관리자 공지 쓰기" on public.notices
  for insert with check (public.is_admin());
drop policy if exists "관리자 공지 고치기" on public.notices;
create policy "관리자 공지 고치기" on public.notices
  for update using (public.is_admin());
drop policy if exists "관리자 공지 지우기" on public.notices;
create policy "관리자 공지 지우기" on public.notices
  for delete using (public.is_admin());

-- ─────────────────────────────────────────────
-- 5. 기도부탁: 로그인 회원만 쓰기, 본인·관리자만 고치기/지우기
-- ─────────────────────────────────────────────
drop policy if exists "누구나 기도부탁 쓰기" on public.prayer_requests;
drop policy if exists "회원 기도부탁 쓰기" on public.prayer_requests;
create policy "회원 기도부탁 쓰기" on public.prayer_requests
  for insert to authenticated with check (user_id = auth.uid() and pray_count = 0);
drop policy if exists "본인·관리자 기도부탁 고치기" on public.prayer_requests;
create policy "본인·관리자 기도부탁 고치기" on public.prayer_requests
  for update using (user_id = auth.uid() or public.is_admin());
drop policy if exists "본인·관리자 기도부탁 지우기" on public.prayer_requests;
create policy "본인·관리자 기도부탁 지우기" on public.prayer_requests
  for delete using (user_id = auth.uid() or public.is_admin());

-- ─────────────────────────────────────────────
-- 6. 부서 채널: 로그인 회원은 게시물, 공지는 관리자만
-- ─────────────────────────────────────────────
drop policy if exists "누구나 채널 글 쓰기" on public.channel_posts;
drop policy if exists "회원 채널 글 쓰기" on public.channel_posts;
create policy "회원 채널 글 쓰기" on public.channel_posts
  for insert to authenticated with check (
    user_id = auth.uid() and (type = 'post' or public.is_admin())
  );
drop policy if exists "본인·관리자 채널 글 고치기" on public.channel_posts;
create policy "본인·관리자 채널 글 고치기" on public.channel_posts
  for update using (user_id = auth.uid() or public.is_admin());
drop policy if exists "본인·관리자 채널 글 지우기" on public.channel_posts;
create policy "본인·관리자 채널 글 지우기" on public.channel_posts
  for delete using (user_id = auth.uid() or public.is_admin());

-- ─────────────────────────────────────────────
-- 7. 차량편성: 게시된 것은 누구나 보고, 편성은 관리자만
-- ─────────────────────────────────────────────
drop policy if exists "게시된 차량편성 읽기" on public.carpool_plans;
create policy "게시된 차량편성 읽기" on public.carpool_plans
  for select using (is_published or public.is_admin());

drop policy if exists "로그인 회원 차량편성 만들기" on public.carpool_plans;
drop policy if exists "로그인 회원 차량편성 고치기" on public.carpool_plans;
drop policy if exists "로그인 회원 차량편성 지우기" on public.carpool_plans;
drop policy if exists "관리자 차량편성 만들기" on public.carpool_plans;
create policy "관리자 차량편성 만들기" on public.carpool_plans
  for insert with check (public.is_admin());
drop policy if exists "관리자 차량편성 고치기" on public.carpool_plans;
create policy "관리자 차량편성 고치기" on public.carpool_plans
  for update using (public.is_admin());
drop policy if exists "관리자 차량편성 지우기" on public.carpool_plans;
create policy "관리자 차량편성 지우기" on public.carpool_plans
  for delete using (public.is_admin());
