-- 푯대 말씀 (홈 맨 위 카드) — 관리자 화면 > 푯대 말씀 에서 바꿉니다.
-- roles.sql(is_admin 함수)을 실행한 뒤에 실행하세요. 여러 번 실행해도 괜찮고, 바꿔 둔 말씀은 그대로 남습니다.

-- 앱 전체에 하나뿐이라 id 가 1 인 한 줄만 둡니다.
create table if not exists public.home_verse (
  id smallint primary key default 1 check (id = 1),
  content text not null check (char_length(btrim(content)) between 1 and 300),
  reference text not null default '' check (char_length(reference) <= 50),
  updated_at timestamptz not null default now()
);

insert into public.home_verse (id, content, reference)
values (1, E'모든 겸손과 온유로 하고 오래 참음으로 사랑 가운데서 서로 용납하고\n평안의 매는 줄로 성령의 하나 되게 하신 것을 힘써 지키라\n몸이 하나이요 성령이 하나이니 이와 같이 너희가 부르심의 한 소망 안에서 부르심을 입었느니라', '에베소서 4:2-4')
on conflict (id) do update
  set content = excluded.content, reference = excluded.reference, updated_at = now()
  -- 처음 기본 말씀(민수기 6:24)일 때만 바꾸고, 관리자가 정한 말씀은 그대로 둡니다.
  where home_verse.content = E'여호와께서 너를 축복하시고\n지키시기 원하노라.';

alter table public.home_verse enable row level security;

-- 읽기는 로그인한 회원, 고치기는 관리자만. (한 줄뿐이라 추가 · 삭제는 막아 둡니다)
revoke all on public.home_verse from anon, authenticated;
grant select, update on public.home_verse to authenticated;

drop policy if exists "회원 푯대 말씀 읽기" on public.home_verse;
create policy "회원 푯대 말씀 읽기" on public.home_verse
  for select using (auth.uid() is not null);

drop policy if exists "관리자 푯대 말씀 고치기" on public.home_verse;
create policy "관리자 푯대 말씀 고치기" on public.home_verse
  for update using (public.is_admin()) with check (public.is_admin());
