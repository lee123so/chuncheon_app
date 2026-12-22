-- 필기 노트 (내 노트 + 공유)
-- members.sql · roles.sql · admin.sql(member_profiles.department_id) 을 먼저 실행한 뒤에 실행하세요.
-- 이미 all.sql 을 실행했다면 이 파일만 SQL Editor 에 붙여넣고 Run 하면 됩니다. 여러 번 실행해도 괜찮아요.
--
-- notes        : 노트 한 권. 필기(획)는 pages 칸에 JSON 으로 저장합니다.
-- note_shares  : '특정 회원에게 공유'를 고른 노트를 볼 수 있는 회원 목록
--
-- 공유 범위(share_scope)
--   private    : 나만 (기본값)
--   members    : 내가 고른 회원만 (note_shares)
--   department : 고른 부서(share_department_id) 회원만
--   all        : 로그인한 모든 회원
-- 공유받은 사람은 보기만 할 수 있고, 고치고 지우는 건 만든 사람만 할 수 있습니다.

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  owner_name text not null default '' check (char_length(owner_name) <= 20),
  title text not null default '제목 없는 노트' check (char_length(title) between 1 and 60),
  background text not null default 'lined' check (background in ('blank', 'lined', 'grid', 'dot')),
  pages jsonb not null default '[{"strokes":[]}]'::jsonb,
  page_count smallint not null default 1 check (page_count between 1 and 200),
  thumbnail text check (char_length(thumbnail) <= 300000),
  share_scope text not null default 'private'
    check (share_scope in ('private', 'members', 'department', 'all')),
  share_department_id text references public.departments (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint notes_pages_size check (octet_length(pages::text) <= 8000000)
);

create index if not exists notes_owner_updated_idx on public.notes (owner_id, updated_at desc);
create index if not exists notes_share_scope_idx on public.notes (share_scope, updated_at desc);

create table if not exists public.note_shares (
  note_id uuid not null references public.notes (id) on delete cascade,
  member_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (note_id, member_id)
);

create index if not exists note_shares_member_idx on public.note_shares (member_id);

-- 고친 시각 자동 기록 + 만든 사람은 바꿀 수 없게
create or replace function public.touch_note()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  new.owner_id := old.owner_id;
  new.created_at := old.created_at;
  return new;
end;
$$;

drop trigger if exists notes_touch on public.notes;
create trigger notes_touch
  before update on public.notes
  for each row execute function public.touch_note();

-- 정책끼리 서로 부르다 무한 반복되지 않도록 판단은 함수로 합니다.
create or replace function public.is_note_owner(target uuid)
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (select 1 from public.notes where id = target and owner_id = auth.uid());
$$;

create or replace function public.can_read_note(target uuid)
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select auth.uid() is not null and exists (
    select 1
    from public.notes n
    where n.id = target
      and (
        n.owner_id = auth.uid()
        or n.share_scope = 'all'
        or (
          n.share_scope = 'department'
          and n.share_department_id is not null
          and n.share_department_id = (
            select p.department_id from public.member_profiles p where p.id = auth.uid()
          )
        )
        or (
          n.share_scope = 'members'
          and exists (
            select 1 from public.note_shares s
            where s.note_id = n.id and s.member_id = auth.uid()
          )
        )
      )
  );
$$;

grant execute on function public.is_note_owner(uuid) to authenticated;
grant execute on function public.can_read_note(uuid) to authenticated;

alter table public.notes enable row level security;
alter table public.note_shares enable row level security;

drop policy if exists "노트 읽기" on public.notes;
create policy "노트 읽기" on public.notes
  -- 내 노트는 바로 판단해야 새 노트를 만들 때(insert ... returning) 막히지 않는다.
  for select to authenticated using (owner_id = auth.uid() or public.can_read_note(id));
drop policy if exists "내 노트 만들기" on public.notes;
create policy "내 노트 만들기" on public.notes
  for insert to authenticated with check (owner_id = auth.uid());
drop policy if exists "내 노트 고치기" on public.notes;
create policy "내 노트 고치기" on public.notes
  for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "내 노트 지우기" on public.notes;
create policy "내 노트 지우기" on public.notes
  for delete to authenticated using (owner_id = auth.uid());

drop policy if exists "노트 공유 목록 읽기" on public.note_shares;
create policy "노트 공유 목록 읽기" on public.note_shares
  for select to authenticated
  using (member_id = auth.uid() or public.is_note_owner(note_id));
drop policy if exists "노트 공유 추가" on public.note_shares;
create policy "노트 공유 추가" on public.note_shares
  for insert to authenticated with check (public.is_note_owner(note_id));
drop policy if exists "노트 공유 삭제" on public.note_shares;
create policy "노트 공유 삭제" on public.note_shares
  for delete to authenticated using (public.is_note_owner(note_id));

-- 공유할 회원을 고르는 목록. 인적사항은 감추고 이름과 부서만 돌려줍니다.
create or replace function public.note_share_members()
returns table (id uuid, name text, department_id text)
language sql
stable
security definer set search_path = public
as $$
  select p.id, p.name, p.department_id
  from public.member_profiles p
  where auth.uid() is not null and p.id <> auth.uid()
  order by p.name;
$$;

revoke execute on function public.note_share_members() from public, anon;
grant execute on function public.note_share_members() to authenticated;
