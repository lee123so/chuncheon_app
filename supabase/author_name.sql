-- 글쓴이 이름을 회원 정보의 이름으로 고정 (author_name.sql)
-- roles.sql · notes.sql · post_edit.sql 을 먼저 실행한 뒤에 실행하세요. 여러 번 실행해도 괜찮습니다.
--
-- 예전에는 앱이 보낸 이름을 그대로 저장해서, 다른 사람 이름으로 글을 올릴 수 있었습니다.
-- 이제 부서 채널 · 사진 · 앨범 · 기도부탁 · 노트의 이름은 데이터베이스가 직접 채웁니다.
-- - 관리자가 올리는 채널 공지만 "사랑부장" 같은 이름을 적을 수 있습니다.
-- - 익명 기도부탁은 그대로 "익명"입니다. (post_edit.sql)
-- - 대시보드(SQL Editor)에서 직접 넣는 글은 바꾸지 않습니다.

create or replace function public.member_display_name(member uuid)
returns text
language sql
stable
security definer set search_path = public
as $$
  select coalesce(
    (select nullif(btrim(left(name, 20)), '') from public.member_profiles where id = member),
    '회원'
  );
$$;

-- 1. 채널 글 · 사진 · 앨범: 올릴 때 이름을 채우고, 그 뒤에는 바꾸지 못한다.
create or replace function public.fill_post_author()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if auth.uid() is null then
    return new;
  end if;

  if tg_op = 'UPDATE' then
    new.author := old.author;
  elsif tg_table_name = 'channel_posts'
        and to_jsonb(new) ->> 'type' = 'notice'
        and public.is_admin()
        and btrim(new.author) <> '' then
    null; -- 관리자 공지는 적은 이름 그대로
  else
    new.author := public.member_display_name(auth.uid());
  end if;

  return new;
end;
$$;

drop trigger if exists channel_posts_fill_author on public.channel_posts;
create trigger channel_posts_fill_author
  before insert or update on public.channel_posts
  for each row execute function public.fill_post_author();

drop trigger if exists photo_posts_fill_author on public.photo_posts;
create trigger photo_posts_fill_author
  before insert or update on public.photo_posts
  for each row execute function public.fill_post_author();

drop trigger if exists photo_albums_fill_author on public.photo_albums;
create trigger photo_albums_fill_author
  before insert or update on public.photo_albums
  for each row execute function public.fill_post_author();

-- 2. 기도부탁: 익명이 아니면 글 주인의 이름으로 채운다.
--    같은 표의 트리거는 이름순으로 돌아서, 주인을 정하는 prayer_requests_hide_author 다음에 실행된다.
create or replace function public.fill_prayer_author()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if auth.uid() is not null and not new.is_anonymous then
    new.author := public.member_display_name(new.user_id);
  end if;

  return new;
end;
$$;

drop trigger if exists prayer_requests_real_author on public.prayer_requests;
create trigger prayer_requests_real_author
  before insert or update of content, author, is_anonymous, user_id on public.prayer_requests
  for each row execute function public.fill_prayer_author();

-- 3. 노트: 공유받은 사람에게 보이는 이름
create or replace function public.fill_note_owner_name()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if auth.uid() is not null then
    new.owner_name := public.member_display_name(new.owner_id);
  end if;

  return new;
end;
$$;

drop trigger if exists notes_fill_owner_name on public.notes;
create trigger notes_fill_owner_name
  before insert or update of owner_name on public.notes
  for each row execute function public.fill_note_owner_name();

-- 트리거에서만 쓰는 함수라 앱에서 직접 부르지 못하게 한다.
revoke execute on function public.member_display_name(uuid) from public, anon, authenticated;
revoke execute on function public.fill_post_author() from public, anon, authenticated;
revoke execute on function public.fill_prayer_author() from public, anon, authenticated;
revoke execute on function public.fill_note_owner_name() from public, anon, authenticated;
