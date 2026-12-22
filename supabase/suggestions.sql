-- 건의사항 (suggestions.sql)
-- members.sql · roles.sql 을 먼저 실행한 뒤에 실행하세요. 여러 번 실행해도 괜찮습니다.
--
-- 익명 건의는 "이름을 숨기는" 것이 아니라 작성자를 아예 저장하지 않습니다.
--   - 익명이면 user_id 와 author 가 반드시 비어 있어야 저장됩니다. (아래 check 제약)
--   - 시각까지 남기면 다른 기록과 맞춰 볼 수 있으므로 날짜만 저장합니다.
--   - 저장은 submit_suggestion() 함수로만 합니다. 실명이면 이름을 회원 정보에서 가져와서
--     다른 사람 이름으로 쓸 수 없습니다.
-- 읽기: 관리자는 전부, 회원은 자기가 실명으로 쓴 것만.

create table if not exists public.suggestions (
  id uuid primary key default gen_random_uuid(),
  content text not null check (char_length(content) between 1 and 1000),
  is_anonymous boolean not null,
  -- 실명 건의에만 채웁니다. (기본값으로 auth.uid() 를 넣지 마세요)
  user_id uuid references auth.users (id) on delete set null,
  author text check (char_length(author) between 1 and 20),
  is_checked boolean not null default false,
  created_on date not null default ((now() at time zone 'Asia/Seoul')::date),
  constraint suggestions_anonymous_has_no_author
    check (not is_anonymous or (user_id is null and author is null))
);

create index if not exists suggestions_created_on_idx
  on public.suggestions (created_on desc);
create index if not exists suggestions_user_idx
  on public.suggestions (user_id);

alter table public.suggestions enable row level security;

-- 표에 직접 넣을 수는 없고, 고칠 수 있는 칸은 '확인함' 표시뿐입니다.
revoke all on public.suggestions from public, anon, authenticated;
grant select, delete on public.suggestions to authenticated;
grant update (is_checked) on public.suggestions to authenticated;

drop policy if exists "본인·관리자 건의 읽기" on public.suggestions;
create policy "본인·관리자 건의 읽기" on public.suggestions
  for select to authenticated using (user_id = auth.uid() or public.is_admin());
drop policy if exists "관리자 건의 확인 표시" on public.suggestions;
create policy "관리자 건의 확인 표시" on public.suggestions
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "본인·관리자 건의 지우기" on public.suggestions;
create policy "본인·관리자 건의 지우기" on public.suggestions
  for delete to authenticated using (user_id = auth.uid() or public.is_admin());

create or replace function public.submit_suggestion(body text, anonymous boolean)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  member_name text;
begin
  -- 가입한 회원인지만 확인하고, 익명이면 누구인지는 어디에도 남기지 않습니다.
  select name into member_name from public.member_profiles where id = auth.uid();
  if not found then
    raise exception '회원만 건의를 보낼 수 있어요.';
  end if;

  if anonymous is false then
    insert into public.suggestions (content, is_anonymous, user_id, author)
    values (btrim(body), false, auth.uid(), member_name);
  else
    insert into public.suggestions (content, is_anonymous)
    values (btrim(body), true);
  end if;
end;
$$;

revoke execute on function public.submit_suggestion(text, boolean) from public, anon;
grant execute on function public.submit_suggestion(text, boolean) to authenticated;
