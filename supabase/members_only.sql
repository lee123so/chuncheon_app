-- 회원 전용으로 잠그기 (members_only.sql)
--
-- 앱 화면은 로그인한 회원만 볼 수 있게 바뀌었습니다. (LoginGuard)
-- 하지만 화면만 가리면 익명 키(anon)로 Supabase 에 직접 물어볼 때 글이 그대로 보이므로,
-- DB 에서도 "로그인한 회원만 읽기"로 바꿉니다.
--
-- - 공지, 일정, 사진 앨범/사진, 기도부탁, 부서 채널 글, 게시된 차량편성: 로그인한 회원만 읽기
-- - 구원생월자, 만나 랭킹, 기도해요 버튼 함수: 로그인한 회원만 부르기
-- - 부서 목록(departments)은 이름뿐이라 그대로 둡니다.
-- - 쓰기 · 수정 · 삭제 규칙은 roles.sql 그대로입니다.
--
-- all.sql 맨 끝(admin.sql 다음)에 붙어서 돌아가므로, all.sql 을 다시 실행해도 잠금이 유지됩니다.
-- 여러 번 실행해도 괜찮습니다.

-- 1. 공지사항
drop policy if exists "누구나 공지 읽기" on public.notices;
drop policy if exists "회원 공지 읽기" on public.notices;
create policy "회원 공지 읽기" on public.notices
  for select using (auth.uid() is not null);

-- 2. 일정
drop policy if exists "누구나 일정 읽기" on public.schedule_events;
drop policy if exists "회원 일정 읽기" on public.schedule_events;
create policy "회원 일정 읽기" on public.schedule_events
  for select using (auth.uid() is not null);

-- 3. 사진 앨범 · 사진
drop policy if exists "누구나 앨범 읽기" on public.photo_albums;
drop policy if exists "회원 앨범 읽기" on public.photo_albums;
create policy "회원 앨범 읽기" on public.photo_albums
  for select using (auth.uid() is not null);

drop policy if exists "누구나 게시글 읽기" on public.photo_posts;
drop policy if exists "회원 게시글 읽기" on public.photo_posts;
create policy "회원 게시글 읽기" on public.photo_posts
  for select using (auth.uid() is not null);

-- 4. 기도부탁
drop policy if exists "누구나 기도부탁 읽기" on public.prayer_requests;
drop policy if exists "회원 기도부탁 읽기" on public.prayer_requests;
create policy "회원 기도부탁 읽기" on public.prayer_requests
  for select using (auth.uid() is not null);

-- 5. 부서 채널 글
drop policy if exists "누구나 채널 글 읽기" on public.channel_posts;
drop policy if exists "회원 채널 글 읽기" on public.channel_posts;
create policy "회원 채널 글 읽기" on public.channel_posts
  for select using (auth.uid() is not null);

-- 6. 차량편성: 게시된 편성은 회원만, 관리자는 전부
drop policy if exists "게시된 차량편성 읽기" on public.carpool_plans;
create policy "게시된 차량편성 읽기" on public.carpool_plans
  for select using ((is_published and auth.uid() is not null) or public.is_admin());

-- 7. 이름이 보이는 함수는 로그인한 회원만 부르기
--    (PostgreSQL 은 함수 실행 권한을 기본으로 모두에게 주므로 public 에서도 뺍니다)
revoke execute on function public.salvation_birthdays_of_month(integer) from public, anon;
grant execute on function public.salvation_birthdays_of_month(integer) to authenticated;

revoke execute on function public.manna_ranking(integer, date) from public, anon;
grant execute on function public.manna_ranking(integer, date) to authenticated;

revoke execute on function public.my_manna_stats() from public, anon;
grant execute on function public.my_manna_stats() to authenticated;

revoke execute on function public.pray_for_request(uuid, integer) from public, anon;
grant execute on function public.pray_for_request(uuid, integer) to authenticated;
