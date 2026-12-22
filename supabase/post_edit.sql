-- 익명 기도부탁 보호 + 내 글 수정·삭제 (post_edit.sql)
-- roles.sql · members_only.sql 을 먼저 실행한 뒤에 실행하세요. 여러 번 실행해도 괜찮습니다.
--
-- 1. 익명 기도부탁
--    예전에는 화면에서만 "익명"이고 prayer_requests 에 이름과 계정(user_id)이 같이 있어서
--    회원이 데이터를 직접 읽으면 누가 썼는지 알 수 있었습니다.
--    이제 익명 글에는 이름과 계정을 남기지 않고, 본인이 고치고 지울 수 있게
--    "누구 글인지"만 본인만 읽을 수 있는 표(prayer_request_owners)에 따로 둡니다.
--    앱의 관리자도 볼 수 없습니다. (Supabase 대시보드에 들어가는 사람은 볼 수 있습니다)
-- 2. 수정할 수 있는 칸을 글 내용으로 좁힙니다. ("함께 기도해요" 숫자나 작성자는 못 바꿈)

-- ─────────────────────────────────────────────
-- 1. 익명 글의 주인 (본인만 자기 것 읽기, 쓰기는 아래 트리거만)
-- ─────────────────────────────────────────────
create table if not exists public.prayer_request_owners (
  request_id uuid primary key references public.prayer_requests (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade
);

create index if not exists prayer_request_owners_user_idx
  on public.prayer_request_owners (user_id);

alter table public.prayer_request_owners enable row level security;
revoke all on public.prayer_request_owners from public, anon, authenticated;
grant select on public.prayer_request_owners to authenticated;

drop policy if exists "본인 익명 글 확인" on public.prayer_request_owners;
create policy "본인 익명 글 확인" on public.prayer_request_owners
  for select to authenticated using (user_id = auth.uid());

-- 저장되기 전에 익명 글의 이름과 계정을 지운다. (앱이 이름을 보내도 남지 않는다)
create or replace function public.hide_prayer_author()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  owner_id uuid;
begin
  if tg_op = 'INSERT' then
    owner_id := coalesce(auth.uid(), new.user_id);
  else
    owner_id := coalesce(
      old.user_id,
      (select o.user_id from public.prayer_request_owners o where o.request_id = old.id)
    );
  end if;

  if new.is_anonymous then
    new.author := '익명';
    new.user_id := null;
  else
    new.user_id := owner_id;
  end if;

  if tg_op = 'UPDATE' then
    if new.is_anonymous and owner_id is not null then
      insert into public.prayer_request_owners (request_id, user_id)
      values (new.id, owner_id)
      on conflict (request_id) do nothing;
    elsif not new.is_anonymous then
      delete from public.prayer_request_owners where request_id = new.id;
    end if;
  end if;

  return new;
end;
$$;

-- 새 익명 글의 주인은 글이 저장된 뒤에 적는다.
create or replace function public.save_prayer_owner()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if new.is_anonymous and auth.uid() is not null then
    insert into public.prayer_request_owners (request_id, user_id)
    values (new.id, auth.uid());
  end if;
  return null;
end;
$$;

revoke execute on function public.hide_prayer_author() from public, anon, authenticated;
revoke execute on function public.save_prayer_owner() from public, anon, authenticated;

drop trigger if exists prayer_requests_hide_author on public.prayer_requests;
create trigger prayer_requests_hide_author
  before insert or update of content, author, is_anonymous, user_id on public.prayer_requests
  for each row execute function public.hide_prayer_author();

drop trigger if exists prayer_requests_save_owner on public.prayer_requests;
create trigger prayer_requests_save_owner
  after insert on public.prayer_requests
  for each row execute function public.save_prayer_owner();

-- 이미 올라온 익명 글도 옮긴다. (위 트리거가 이름·계정을 지우고 주인 표에 적는다)
update public.prayer_requests
   set is_anonymous = true
 where is_anonymous and (user_id is not null or author <> '익명');

-- ─────────────────────────────────────────────
-- 2. 기도부탁 정책: 로그인 회원만 쓰기, 고치기는 본인만, 지우기는 본인·관리자
--    (관리자가 고칠 수 있으면 익명을 실명으로 바꿔 작성자를 알아낼 수 있어서 본인만)
-- ─────────────────────────────────────────────
drop policy if exists "누구나 기도부탁 쓰기" on public.prayer_requests;
drop policy if exists "회원 기도부탁 쓰기" on public.prayer_requests;
create policy "회원 기도부탁 쓰기" on public.prayer_requests
  for insert to authenticated with check (
    pray_count = 0
    and (user_id = auth.uid() or (is_anonymous and user_id is null))
  );

drop policy if exists "본인·관리자 기도부탁 고치기" on public.prayer_requests;
drop policy if exists "본인 기도부탁 고치기" on public.prayer_requests;
create policy "본인 기도부탁 고치기" on public.prayer_requests
  for update to authenticated
  using (
    user_id = auth.uid()
    or exists (
      select 1 from public.prayer_request_owners o
      where o.request_id = id and o.user_id = auth.uid()
    )
  )
  with check (user_id = auth.uid() or (is_anonymous and user_id is null));

drop policy if exists "본인·관리자 기도부탁 지우기" on public.prayer_requests;
create policy "본인·관리자 기도부탁 지우기" on public.prayer_requests
  for delete to authenticated using (
    user_id = auth.uid()
    or public.is_admin()
    or exists (
      select 1 from public.prayer_request_owners o
      where o.request_id = id and o.user_id = auth.uid()
    )
  );

revoke update on public.prayer_requests from anon, authenticated;
grant update (content, author, is_anonymous) on public.prayer_requests to authenticated;

-- ─────────────────────────────────────────────
-- 3. 부서 채널: 고치면서 게시물을 공지로 바꾸는 것은 관리자만
-- ─────────────────────────────────────────────
drop policy if exists "본인·관리자 채널 글 고치기" on public.channel_posts;
create policy "본인·관리자 채널 글 고치기" on public.channel_posts
  for update to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check ((user_id = auth.uid() and type = 'post') or public.is_admin());

-- ─────────────────────────────────────────────
-- 4. 사진 파일 지우기: 저장소는 지울 파일을 "읽을" 권한도 있어야 지워진다
-- ─────────────────────────────────────────────
drop policy if exists "본인·관리자 게시판 사진 파일 확인" on storage.objects;
create policy "본인·관리자 게시판 사진 파일 확인" on storage.objects
  for select to authenticated using (
    bucket_id = 'board-photos'
    and (owner_id = auth.uid()::text or public.is_admin())
  );
