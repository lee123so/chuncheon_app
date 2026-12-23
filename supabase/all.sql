-- 춘천앱 Supabase 전체 설정 (자동 생성 파일: 직접 고치지 말고 각 파일을 고친 뒤 build-all.sh 실행)
-- SQL Editor 에 통째로 붙여넣고 Run 하면 됩니다. 여러 번 실행해도 괜찮습니다.
-- 순서: members kakao board notices prayer channel carpool push roles manna comments verse

-- ════════════════════════════════════════
-- members.sql
-- ════════════════════════════════════════
-- 회원 인적사항 테이블 만들기
-- Supabase 대시보드 > SQL Editor 에 통째로 붙여넣고 Run 하면 됩니다.
-- (사진 게시판 board.sql 과 같은 프로젝트에서 실행하세요.)
--
-- 가입은 Supabase Auth 가 맡고, 가입할 때 함께 보낸 인적사항을
-- 아래 트리거가 member_profiles 에 옮겨 담습니다.

create table if not exists public.member_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 20),
  phone text check (char_length(phone) <= 20),
  birth_date date,
  gender text check (gender in ('male', 'female')),
  has_car boolean not null default false,
  car_seats smallint check (car_seats between 2 and 45),
  marital_status text check (marital_status in ('single', 'married')),
  salvation_date date,
  created_at timestamptz not null default now()
);

-- 이미 테이블을 만든 뒤라면 구원생일 칸만 추가됩니다.
alter table public.member_profiles add column if not exists salvation_date date;

alter table public.member_profiles enable row level security;

-- 개인정보라서 본인 것만 읽고 고칠 수 있습니다.
-- (임원이 명단을 봐야 하면 그때 관리자 정책을 따로 추가하세요.)
drop policy if exists "본인 정보 읽기" on public.member_profiles;
create policy "본인 정보 읽기" on public.member_profiles
  for select using (auth.uid() = id);
drop policy if exists "본인 정보 고치기" on public.member_profiles;
create policy "본인 정보 고치기" on public.member_profiles
  for update using (auth.uid() = id);

create or replace function public.handle_new_member()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  meta jsonb := new.raw_user_meta_data;
begin
  insert into public.member_profiles
    (id, name, phone, birth_date, gender, has_car, car_seats, marital_status, salvation_date)
  values (
    new.id,
    coalesce(nullif(meta ->> 'name', ''), '이름 없음'),
    meta ->> 'phone',
    nullif(meta ->> 'birth_date', '')::date,
    meta ->> 'gender',
    coalesce((meta ->> 'has_car')::boolean, false),
    nullif(meta ->> 'car_seats', '')::smallint,
    meta ->> 'marital_status',
    nullif(meta ->> 'salvation_date', '')::date
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_member();

-- 홈 화면 '이번 달 구원생월자' 위젯용.
-- 다른 인적사항은 감추고 이름과 구원생일만 돌려줍니다.
create or replace function public.salvation_birthdays_of_month(target_month int)
returns table (name text, salvation_date date)
language sql
stable
security definer set search_path = public
as $$
  select name, salvation_date
  from public.member_profiles
  where salvation_date is not null
    and extract(month from salvation_date) = target_month
  order by extract(day from salvation_date), name;
$$;

grant execute on function public.salvation_birthdays_of_month(int) to anon, authenticated;


-- ════════════════════════════════════════
-- kakao.sql
-- ════════════════════════════════════════
-- 카카오 로그인 보조 함수
-- Supabase 대시보드 > SQL Editor 에 붙여넣고 Run 하면 됩니다. (members.sql 다음에)
--
-- 이메일로 가입했던 회원이 실수로 카카오 로그인을 먼저 누르면 빈 계정이 하나 생깁니다.
-- 그 계정이 남아 있으면 카카오를 원래 계정에 연결할 수 없어서,
-- 인적사항을 적기 전인 본인의 카카오 전용 계정만 스스로 지울 수 있게 합니다.
-- (이메일로 가입했거나 인적사항을 적은 계정은 지워지지 않습니다.)
create or replace function public.discard_my_empty_kakao_account()
returns boolean
language plpgsql
security definer set search_path = public
as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    return false;
  end if;

  delete from auth.users u
  where u.id = me
    and exists (
      select 1 from public.member_profiles p
      where p.id = me and p.phone is null and p.role = 'member'
    )
    and exists (
      select 1 from auth.identities i
      where i.user_id = me and i.provider = 'kakao'
    )
    and not exists (
      select 1 from auth.identities i
      where i.user_id = me and i.provider <> 'kakao'
    );

  return found;
end;
$$;

revoke execute on function public.discard_my_empty_kakao_account() from public, anon;
grant execute on function public.discard_my_empty_kakao_account() to authenticated;


-- ════════════════════════════════════════
-- board.sql
-- ════════════════════════════════════════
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


-- ════════════════════════════════════════
-- notices.sql
-- ════════════════════════════════════════
-- 공지사항 테이블 만들기
-- Supabase 대시보드 > SQL Editor 에 통째로 붙여넣고 Run 하면 됩니다.
-- 공지는 대시보드 > Table Editor > notices 에서 행을 추가하면 앱에 바로 보여요.
-- 테이블이 비어 있거나 Supabase 가 연결되지 않았으면 앱은 샘플 공지를 보여 줍니다.

create table if not exists public.notices (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 100),
  content text,
  category text not null default '공지'
    check (category in ('공지', '행사', '회비', '봉사')),
  author text not null default '회장단',
  is_pinned boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.notices enable row level security;

-- 앱에서는 읽기만 합니다. 쓰기는 대시보드(관리자)에서만 할 수 있어요.
drop policy if exists "누구나 공지 읽기" on public.notices;
create policy "누구나 공지 읽기" on public.notices
  for select using (true);


-- ════════════════════════════════════════
-- prayer.sql
-- ════════════════════════════════════════
-- 기도부탁 게시판 테이블 만들기
-- Supabase 대시보드 > SQL Editor 에 통째로 붙여넣고 Run 하면 됩니다.
-- (사진 게시판 board.sql 과 따로 실행해도 됩니다.)

create table if not exists public.prayer_requests (
  id uuid primary key default gen_random_uuid(),
  content text not null check (char_length(content) between 1 and 500),
  author text not null check (char_length(author) between 1 and 20),
  is_anonymous boolean not null default false,
  pray_count integer not null default 0 check (pray_count >= 0),
  created_at timestamptz not null default now()
);

alter table public.prayer_requests enable row level security;

-- 지금은 로그인 기능이 없어서 누구나 읽고 쓸 수 있게 둡니다.
-- 로그인이 생기면 insert 정책을 로그인한 사람으로 좁혀 주세요.
drop policy if exists "누구나 기도부탁 읽기" on public.prayer_requests;
create policy "누구나 기도부탁 읽기" on public.prayer_requests
  for select using (true);
drop policy if exists "누구나 기도부탁 쓰기" on public.prayer_requests;
create policy "누구나 기도부탁 쓰기" on public.prayer_requests
  for insert with check (pray_count = 0);

-- "함께 기도해요" 숫자는 이 함수로만 1씩 올리고 내릴 수 있어요.
-- (update 권한을 열지 않아서 다른 사람 글 내용은 고칠 수 없어요.)
create or replace function public.pray_for_request(request_id uuid, delta integer)
returns integer
language sql
security definer
set search_path = public
as $$
  update public.prayer_requests
     set pray_count = greatest(0, pray_count + case when delta > 0 then 1 else -1 end)
   where id = request_id
  returning pray_count;
$$;

grant execute on function public.pray_for_request(uuid, integer) to anon, authenticated;


-- ════════════════════════════════════════
-- channel.sql
-- ════════════════════════════════════════
-- 부서 채널(공지 + 게시물) 테이블 만들기
-- Supabase 대시보드 > SQL Editor 에 통째로 붙여넣고 Run 하면 됩니다.
-- 채널 목록(사랑부, 합심부, 감사부)은 앱의 src/data/channel.ts 에 있고,
-- channel_id 에는 그 id(love, unity, thanks ...)가 들어갑니다.

create table if not exists public.channel_posts (
  id uuid primary key default gen_random_uuid(),
  channel_id text not null check (char_length(channel_id) between 1 and 30),
  type text not null default 'post' check (type in ('notice', 'post')),
  title text not null check (char_length(title) between 1 and 50),
  content text check (char_length(content) <= 2000),
  author text not null check (char_length(author) between 1 and 20),
  created_at timestamptz not null default now()
);

create index if not exists channel_posts_channel_created_idx
  on public.channel_posts (channel_id, created_at desc);

alter table public.channel_posts enable row level security;

-- 지금은 로그인 기능이 없어서 누구나 읽고 쓸 수 있게 둡니다.
-- 로그인이 생기면 공지(type = 'notice')는 부서장만 쓰도록 좁혀 주세요.
drop policy if exists "누구나 채널 글 읽기" on public.channel_posts;
create policy "누구나 채널 글 읽기" on public.channel_posts
  for select using (true);
drop policy if exists "누구나 채널 글 쓰기" on public.channel_posts;
create policy "누구나 채널 글 쓰기" on public.channel_posts
  for insert with check (true);


-- ════════════════════════════════════════
-- carpool.sql
-- ════════════════════════════════════════
-- 차량편성(카풀) 테이블 만들기
-- Supabase 대시보드 > SQL Editor 에 통째로 붙여넣고 Run 하면 됩니다.
-- 회원 정보 테이블(members.sql)을 먼저 실행한 뒤에 실행하세요.

create table if not exists public.carpool_plans (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 50),
  service_date date not null,
  meeting_place text check (char_length(meeting_place) <= 50),
  memo text check (char_length(memo) <= 300),
  -- [{ driverId, driverName, seats, passengerList: [{ id, name }] }]
  car_list jsonb not null default '[]'::jsonb,
  is_published boolean not null default false,
  updated_at timestamptz not null default now()
);

alter table public.carpool_plans enable row level security;

-- 게시된 편성표는 누구나 볼 수 있습니다.
drop policy if exists "게시된 차량편성 읽기" on public.carpool_plans;
create policy "게시된 차량편성 읽기" on public.carpool_plans
  for select using (is_published or auth.uid() is not null);

-- 아직 관리자 권한(역할)이 없어서 로그인한 회원이면 누구나 편성을 저장할 수 있습니다.
-- 관리자 역할이 생기면 아래 세 정책을 관리자만으로 좁혀 주세요.
drop policy if exists "로그인 회원 차량편성 만들기" on public.carpool_plans;
create policy "로그인 회원 차량편성 만들기" on public.carpool_plans
  for insert with check (auth.uid() is not null);
drop policy if exists "로그인 회원 차량편성 고치기" on public.carpool_plans;
create policy "로그인 회원 차량편성 고치기" on public.carpool_plans
  for update using (auth.uid() is not null);
drop policy if exists "로그인 회원 차량편성 지우기" on public.carpool_plans;
create policy "로그인 회원 차량편성 지우기" on public.carpool_plans
  for delete using (auth.uid() is not null);

-- 차량 배정용 명단: 이름 · 차량 유무 · 몇인승만 돌려줍니다.
-- (전화번호, 생년월일 같은 개인정보는 내보내지 않습니다.)
create or replace function public.carpool_member_list()
returns table (id uuid, name text, has_car boolean, car_seats smallint)
language sql
security definer set search_path = public
stable
as $$
  select p.id, p.name, p.has_car, p.car_seats
  from public.member_profiles p
  where auth.uid() is not null
  order by p.has_car desc, p.name;
$$;

revoke all on function public.carpool_member_list() from public, anon;
grant execute on function public.carpool_member_list() to authenticated;


-- ════════════════════════════════════════
-- push.sql
-- ════════════════════════════════════════
-- 푸시 알림 구독 저장 테이블
-- Supabase 대시보드 > SQL Editor 에 통째로 붙여넣고 Run 하면 됩니다.

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now()
);

-- 정책을 만들지 않으므로 브라우저(anon 키)로는 읽거나 쓸 수 없고,
-- 서버(SUPABASE_SERVICE_ROLE_KEY)만 접근합니다.
alter table public.push_subscriptions enable row level security;


-- ════════════════════════════════════════
-- roles.sql
-- ════════════════════════════════════════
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


-- ════════════════════════════════════════
-- manna.sql
-- ════════════════════════════════════════
-- 오늘의 만나 · 만나 랭킹
-- members.sql 과 roles.sql(is_admin()) 을 먼저 실행한 뒤에 실행하세요. 여러 번 실행해도 괜찮습니다.
--
-- 여기서 만드는 것
--   1. manna_entries   : 회원이 남긴 오늘의 만나. 한 사람이 하루(한국 시간)에 하나씩
--   2. manna_ranking() : 만나를 남긴 날 수로 매긴 랭킹 (이름·성별·횟수·순위만 돌려줌)
--   3. my_manna_stats(): 내 만나 횟수와 순위

-- 1. 오늘의 만나 -------------------------------------------------------------

create table if not exists public.manna_entries (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null default auth.uid()
    references public.member_profiles (id) on delete cascade,
  entry_date date not null default (now() at time zone 'Asia/Seoul')::date,
  content text not null check (char_length(content) between 1 and 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (member_id, entry_date)
);

create index if not exists manna_entries_member_idx
  on public.manna_entries (member_id, entry_date desc);

alter table public.manna_entries enable row level security;

-- 내용은 본인과 관리자만 읽는다. 랭킹은 아래 함수로 횟수만 공개한다.
drop policy if exists "본인 만나 읽기" on public.manna_entries;
create policy "본인 만나 읽기" on public.manna_entries
  for select using (auth.uid() = member_id or public.is_admin());

-- 오늘(한국 시간) 것만 쓰고 고칠 수 있다. 지난 날짜를 몰아서 채울 수 없게.
drop policy if exists "본인 오늘 만나 쓰기" on public.manna_entries;
create policy "본인 오늘 만나 쓰기" on public.manna_entries
  for insert with check (
    auth.uid() = member_id
    and entry_date = (now() at time zone 'Asia/Seoul')::date
  );

drop policy if exists "본인 오늘 만나 고치기" on public.manna_entries;
create policy "본인 오늘 만나 고치기" on public.manna_entries
  for update
  using (auth.uid() = member_id and entry_date = (now() at time zone 'Asia/Seoul')::date)
  with check (auth.uid() = member_id and entry_date = (now() at time zone 'Asia/Seoul')::date);

drop policy if exists "관리자 만나 지우기" on public.manna_entries;
create policy "관리자 만나 지우기" on public.manna_entries
  for delete using (auth.uid() = member_id or public.is_admin());

grant select, insert, update, delete on public.manna_entries to authenticated;

-- 2. 만나 랭킹 ---------------------------------------------------------------
-- 만나를 남긴 날 수가 많은 순. 같으면 같은 순위.
-- since 를 주면 그 날짜부터만 센다. (예: 이번 달 랭킹)

create or replace function public.manna_ranking(limit_count integer default 10, since date default null)
returns table (member_id uuid, name text, gender text, count bigint, rank bigint)
language sql
stable
security definer
set search_path = public
as $$
  select p.id, p.name, p.gender, c.cnt,
         rank() over (order by c.cnt desc)
  from (
    select e.member_id, count(*) as cnt, max(e.updated_at) as last_at
    from public.manna_entries e
    where since is null or e.entry_date >= since
    group by e.member_id
  ) c
  join public.member_profiles p on p.id = c.member_id
  order by c.cnt desc, c.last_at asc
  limit greatest(1, least(coalesce(limit_count, 10), 100));
$$;

grant execute on function public.manna_ranking(integer, date) to anon, authenticated;

-- 3. 내 만나 횟수 · 순위 -------------------------------------------------------

create or replace function public.my_manna_stats()
returns table (count bigint, rank bigint)
language sql
stable
security definer
set search_path = public
as $$
  with counts as (
    select e.member_id, count(*) as cnt
    from public.manna_entries e
    group by e.member_id
  ), ranked as (
    select member_id, cnt, rank() over (order by cnt desc) as rnk from counts
  )
  select coalesce((select cnt from ranked where member_id = auth.uid()), 0),
         (select rnk from ranked where member_id = auth.uid());
$$;

grant execute on function public.my_manna_stats() to authenticated;


-- ════════════════════════════════════════
-- comments.sql
-- ════════════════════════════════════════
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


-- ════════════════════════════════════════
-- verse.sql
-- ════════════════════════════════════════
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


-- ════════════════════════════════════════
-- admin.sql
-- ════════════════════════════════════════
-- 관리자 화면용 테이블 · 정책 · 함수
-- members.sql 과 roles.sql(member_profiles.role, is_admin()) 을 먼저 실행한 뒤에 실행하세요.
-- 여러 번 실행해도 괜찮습니다.
--
-- 여기서 만드는 것
--   1. schedule_events      : 일정(달력). 누구나 읽고 관리자만 쓰기
--   2. attendance_sessions  : 출석을 받을 모임(날짜·이름)
--      attendance_records   : 누가 출석했는지. 본인은 오늘 열린 모임에만 체크, 관리자는 전부
--   4. admin_dashboard()    : 대시보드 숫자 모음 (관리자만)
--   5. departments          : 부서 (이름·순서를 관리자가 바꿈, 부서 채널과 연동)
--   6. member_grades        : 회원 등급 + admin_members() 회원 명단
--   7. carpool_plans.attendance_session_id : 카풀은 출석한 사람으로만

-- 1. 일정 ------------------------------------------------------------------

create table if not exists public.schedule_events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 50),
  event_date date not null,
  start_time text check (start_time ~ '^[0-2][0-9]:[0-5][0-9]$'),
  place text check (char_length(place) <= 50),
  category text not null default '모임'
    check (category in ('예배', '교제', '봉사', '모임')),
  memo text check (char_length(memo) <= 500),
  created_at timestamptz not null default now()
);

create index if not exists schedule_events_date_idx
  on public.schedule_events (event_date, start_time);

alter table public.schedule_events enable row level security;

drop policy if exists "누구나 일정 읽기" on public.schedule_events;
create policy "누구나 일정 읽기" on public.schedule_events
  for select using (true);
drop policy if exists "관리자 일정 쓰기" on public.schedule_events;
create policy "관리자 일정 쓰기" on public.schedule_events
  for all using (public.is_admin()) with check (public.is_admin());

-- 2. 출석 ------------------------------------------------------------------

create table if not exists public.attendance_sessions (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 50),
  session_date date not null,
  -- 열려 있는 동안에만 회원이 스스로 출석 체크할 수 있다.
  is_open boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists attendance_sessions_date_idx
  on public.attendance_sessions (session_date desc);

create table if not exists public.attendance_records (
  session_id uuid not null references public.attendance_sessions (id) on delete cascade,
  member_id uuid not null default auth.uid() references public.member_profiles (id) on delete cascade,
  method text not null default 'self' check (method in ('self', 'admin')),
  checked_at timestamptz not null default now(),
  primary key (session_id, member_id)
);

create index if not exists attendance_records_member_idx
  on public.attendance_records (member_id);

alter table public.attendance_sessions enable row level security;
alter table public.attendance_records enable row level security;

drop policy if exists "회원 출석 모임 읽기" on public.attendance_sessions;
create policy "회원 출석 모임 읽기" on public.attendance_sessions
  for select using (auth.uid() is not null);
drop policy if exists "관리자 출석 모임 관리" on public.attendance_sessions;
create policy "관리자 출석 모임 관리" on public.attendance_sessions
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "본인 출석 기록 읽기" on public.attendance_records;
create policy "본인 출석 기록 읽기" on public.attendance_records
  for select using (auth.uid() = member_id);

-- 본인은 '오늘(한국 시간) 열린 모임'에만 스스로 체크할 수 있다.
drop policy if exists "본인 출석 체크" on public.attendance_records;
create policy "본인 출석 체크" on public.attendance_records
  for insert with check (
    auth.uid() = member_id
    and method = 'self'
    and exists (
      select 1 from public.attendance_sessions s
      where s.id = session_id
        and s.is_open
        and s.session_date = (now() at time zone 'Asia/Seoul')::date
    )
  );

drop policy if exists "관리자 출석 기록 관리" on public.attendance_records;
create policy "관리자 출석 기록 관리" on public.attendance_records
  for all using (public.is_admin()) with check (public.is_admin());

-- 4. 대시보드 숫자 (관리자만) -------------------------------------------------

drop function if exists public.admin_dashboard();
create function public.admin_dashboard()
returns jsonb
language plpgsql
stable
security definer set search_path = public
as $$
declare
  today date := (now() at time zone 'Asia/Seoul')::date;
  result jsonb;
  push_count bigint;
begin
  if not public.is_admin() then
    raise exception '관리자만 볼 수 있어요.' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'member_count', (select count(*) from public.member_profiles),
    'admin_count', (select count(*) from public.member_profiles where role = 'admin'),
    'new_member_count', (select count(*) from public.member_profiles
                         where created_at >= now() - interval '30 days'),
    'car_owner_count', (select count(*) from public.member_profiles where has_car),
    'married_count', (select count(*) from public.member_profiles where marital_status = 'married'),
    'salvation_this_month', (select count(*) from public.member_profiles
                             where extract(month from salvation_date) = extract(month from today)),
    'notice_count', (select count(*) from public.notices),
    'upcoming_event_count', (select count(*) from public.schedule_events
                             where event_date between today and today + 30),
    'prayer_week_count', (select count(*) from public.prayer_requests
                          where created_at >= now() - interval '7 days'),
    'album_count', (select count(*) from public.photo_albums),
    'photo_count', (select count(*) from public.photo_posts),
    'channel_post_week_count', (select count(*) from public.channel_posts
                                where created_at >= now() - interval '7 days'),
    'latest_session', (
      select jsonb_build_object(
        'id', s.id, 'title', s.title, 'session_date', s.session_date,
        'attended', (select count(*) from public.attendance_records r where r.session_id = s.id)
      )
      from public.attendance_sessions s
      order by s.session_date desc, s.created_at desc
      limit 1
    )
  ) into result;

  -- 푸시 알림 테이블(push.sql)은 아직 없을 수도 있어서 따로 센다.
  if to_regclass('public.push_subscriptions') is not null then
    execute 'select count(*) from public.push_subscriptions' into push_count;
  end if;

  return result || jsonb_build_object('push_subscriber_count', push_count);
end;
$$;

revoke all on function public.admin_dashboard() from public, anon;
grant execute on function public.admin_dashboard() to authenticated;

-- 5. 부서 (해마다 이름이 바뀔 수 있어서 관리자 화면에서 고친다) -------------------
-- id 는 부서 채널 글(channel_posts.channel_id)과 이어지는 고유값이라 이름을 바꿔도 그대로다.

create table if not exists public.departments (
  id text primary key default substr(md5(random()::text), 1, 8),
  name text not null check (char_length(name) between 1 and 20),
  description text check (char_length(description) <= 100),
  emoji text not null default '👥' check (char_length(emoji) <= 8),
  color text not null default 'sky'
    check (color in ('rose', 'sky', 'amber', 'emerald', 'violet', 'orange', 'teal', 'pink', 'indigo', 'lime')),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

insert into public.departments (id, name, description, emoji, color, sort_order)
values
  ('love', '사랑부', '서로 사랑하며 섬기는 사랑부 채널', '❤️', 'rose', 1),
  ('unity', '합심부', '마음을 모아 함께하는 합심부 채널', '🤝', 'sky', 2),
  ('thanks', '감사부', '범사에 감사하는 감사부 채널', '🙏', 'amber', 3)
on conflict (id) do nothing;

alter table public.departments enable row level security;

drop policy if exists "누구나 부서 읽기" on public.departments;
create policy "누구나 부서 읽기" on public.departments
  for select using (true);
drop policy if exists "관리자 부서 관리" on public.departments;
create policy "관리자 부서 관리" on public.departments
  for all using (public.is_admin()) with check (public.is_admin());

-- 6. 회원 등급 (이름은 관리자가 정한다) -----------------------------------------
-- permissions 는 나중에 등급별로 관리자 메뉴 권한을 나눌 때 쓴다. (예: {'notices','schedule'})
-- 지금은 member_profiles.role = 'admin' 인 회원만 관리자 화면에 들어올 수 있다.

create table if not exists public.member_grades (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 1 and 20),
  description text check (char_length(description) <= 100),
  sort_order integer not null default 0,
  permissions text[] not null default '{}',
  created_at timestamptz not null default now()
);

alter table public.member_grades enable row level security;

drop policy if exists "회원 등급 읽기" on public.member_grades;
create policy "회원 등급 읽기" on public.member_grades
  for select using (auth.uid() is not null);
drop policy if exists "관리자 등급 관리" on public.member_grades;
create policy "관리자 등급 관리" on public.member_grades
  for all using (public.is_admin()) with check (public.is_admin());

alter table public.member_profiles
  add column if not exists department_id text references public.departments (id) on delete set null;
alter table public.member_profiles
  add column if not exists grade_id uuid references public.member_grades (id) on delete set null;

-- 부서와 등급은 관리자만 정할 수 있다. (본인 정보 고치기로 바꾸지 못하게)
create or replace function public.guard_member_assignment()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if (new.department_id is distinct from old.department_id
      or new.grade_id is distinct from old.grade_id)
     and auth.uid() is not null
     and not public.is_admin() then
    raise exception '부서와 등급은 관리자만 바꿀 수 있어요.';
  end if;
  return new;
end;
$$;

revoke execute on function public.guard_member_assignment() from public, anon, authenticated;

drop trigger if exists guard_member_assignment on public.member_profiles;
create trigger guard_member_assignment
  before update on public.member_profiles
  for each row execute function public.guard_member_assignment();

-- 회원 명단 + 이메일 + 부서·등급 (관리자만)
-- (예전 이름 admin_member_list 는 더 이상 쓰지 않는다)
create or replace function public.admin_members()
returns table (
  id uuid,
  email text,
  name text,
  phone text,
  birth_date date,
  gender text,
  has_car boolean,
  car_seats smallint,
  marital_status text,
  salvation_date date,
  role text,
  department_id text,
  grade_id uuid,
  created_at timestamptz,
  last_sign_in_at timestamptz
)
language sql
stable
security definer set search_path = public
as $$
  select p.id, u.email::text, p.name, p.phone, p.birth_date, p.gender,
         p.has_car, p.car_seats, p.marital_status, p.salvation_date,
         p.role, p.department_id, p.grade_id, p.created_at, u.last_sign_in_at
  from public.member_profiles p
  join auth.users u on u.id = p.id
  where public.is_admin()
  order by p.name;
$$;

revoke all on function public.admin_members() from public, anon;
grant execute on function public.admin_members() to authenticated;

-- 7. 카풀은 그날 출석한 사람으로만 짠다 -------------------------------------------
alter table public.carpool_plans
  add column if not exists attendance_session_id uuid
    references public.attendance_sessions (id) on delete set null;

-- 8. 등급(직분) 배지: 한 사람에게 여러 개 달 수 있다 ------------------------------
-- grade_id(하나)는 예전 칸이라 남겨 두고, 이제 grade_ids(여러 개)를 쓴다.
alter table public.member_profiles
  add column if not exists grade_ids uuid[] not null default '{}';

update public.member_profiles
   set grade_ids = array[grade_id]
 where grade_id is not null and not (grade_id = any(grade_ids));

create or replace function public.guard_member_assignment()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if (new.department_id is distinct from old.department_id
      or new.grade_id is distinct from old.grade_id
      or new.grade_ids is distinct from old.grade_ids)
     and auth.uid() is not null
     and not public.is_admin() then
    raise exception '부서와 등급은 관리자만 바꿀 수 있어요.';
  end if;
  return new;
end;
$$;

-- 등급을 지우면 회원 배지에서도 뺀다.
create or replace function public.remove_deleted_grade()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  update public.member_profiles
     set grade_ids = array_remove(grade_ids, old.id)
   where old.id = any(grade_ids);
  return old;
end;
$$;
revoke execute on function public.remove_deleted_grade() from public, anon, authenticated;

drop trigger if exists remove_deleted_grade on public.member_grades;
create trigger remove_deleted_grade
  after delete on public.member_grades
  for each row execute function public.remove_deleted_grade();

-- 회원별 등급 배지 (관리자만)
create or replace function public.admin_member_badges()
returns table (id uuid, grade_ids uuid[])
language sql
stable
security definer set search_path = public
as $$
  select p.id, p.grade_ids from public.member_profiles p where public.is_admin();
$$;
revoke all on function public.admin_member_badges() from public, anon;
grant execute on function public.admin_member_badges() to authenticated;


-- ════════════════════════════════════════
-- attendance_qr.sql
-- ════════════════════════════════════════
-- 출석 QR 체크 (attendance_qr.sql)
--
-- 관리자가 /admin/attendance/qr 화면에 QR 을 띄우면, 회원이 휴대폰 카메라나
-- 앱의 'QR 스캔' 버튼으로 찍어 출석한다. 기록은 기존 attendance_records 에
-- method = 'qr' 로 들어가므로, 출석자만으로 짜는 카풀 편성에도 그대로 이어진다.
--
-- - QR 안의 코드는 20초마다 새로 바뀌고 90초가 지나면 쓸 수 없다. (사진 공유 방지)
-- - 코드는 attendance_qr_tokens 에 저장되며, 아무도 직접 읽을 수 없다.
--   관리자는 attendance_qr_issue(), 회원은 attendance_qr_check_in() 함수로만 다룬다.
-- - 모임마다 'QR 로만 출석'을 켜면 출석 탭의 '출석 체크하기' 버튼으로는 체크할 수 없다.
--
-- admin.sql 다음에 실행한다. 여러 번 실행해도 괜찮습니다.

-- 1. 모임: QR 로만 출석 받기
alter table public.attendance_sessions
  add column if not exists qr_only boolean not null default false;

-- 2. 출석 방법에 'qr' 추가
alter table public.attendance_records
  drop constraint if exists attendance_records_method_check;
alter table public.attendance_records
  add constraint attendance_records_method_check
  check (method in ('self', 'admin', 'qr'));

-- 3. 버튼 체크는 QR 전용이 아닌 모임에서만
drop policy if exists "본인 출석 체크" on public.attendance_records;
create policy "본인 출석 체크" on public.attendance_records
  for insert with check (
    auth.uid() = member_id
    and method = 'self'
    and exists (
      select 1 from public.attendance_sessions s
      where s.id = session_id
        and s.is_open
        and not s.qr_only
        and s.session_date = (now() at time zone 'Asia/Seoul')::date
    )
  );

-- 4. QR 코드 보관 (정책 없음 = 함수 밖에서는 아무도 못 읽고 못 씀)
create table if not exists public.attendance_qr_tokens (
  token text primary key,
  session_id uuid not null references public.attendance_sessions (id) on delete cascade,
  expires_at timestamptz not null
);

create index if not exists attendance_qr_tokens_expires_idx
  on public.attendance_qr_tokens (expires_at);

alter table public.attendance_qr_tokens enable row level security;

-- 5. 관리자: 새 QR 코드 받기
drop function if exists public.attendance_qr_issue(uuid);
create function public.attendance_qr_issue(p_session_id uuid)
returns jsonb
language plpgsql
volatile
security definer set search_path = public
as $$
declare
  new_token text := replace(gen_random_uuid()::text, '-', '');
  new_expires timestamptz := now() + interval '90 seconds';
begin
  if not public.is_admin() then
    raise exception '관리자만 QR 을 띄울 수 있어요.' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.attendance_sessions where id = p_session_id and is_open
  ) then
    raise exception '마감된 모임이에요. 출석을 다시 열어 주세요.' using errcode = 'P0001';
  end if;

  delete from public.attendance_qr_tokens where expires_at < now();

  insert into public.attendance_qr_tokens (token, session_id, expires_at)
  values (new_token, p_session_id, new_expires);

  return jsonb_build_object(
    'token', new_token,
    'expires_at', new_expires,
    'attended', (select count(*) from public.attendance_records r
                 where r.session_id = p_session_id)
  );
end;
$$;

revoke execute on function public.attendance_qr_issue(uuid) from public, anon;
grant execute on function public.attendance_qr_issue(uuid) to authenticated;

-- 6. 회원: QR 로 출석하기
drop function if exists public.attendance_qr_check_in(text);
create function public.attendance_qr_check_in(p_token text)
returns jsonb
language plpgsql
volatile
security definer set search_path = public
as $$
declare
  me uuid := auth.uid();
  found_session public.attendance_sessions%rowtype;
  inserted_count integer;
begin
  if me is null then
    raise exception '로그인 후에 출석할 수 있어요.' using errcode = '42501';
  end if;

  if not exists (select 1 from public.member_profiles where id = me) then
    raise exception '회원 정보가 없어요. 회원가입을 먼저 해 주세요.' using errcode = 'P0001';
  end if;

  select s.* into found_session
  from public.attendance_qr_tokens t
  join public.attendance_sessions s on s.id = t.session_id
  where t.token = p_token and t.expires_at > now();

  if not found then
    raise exception 'QR 이 만료되었어요. 화면의 QR 을 다시 찍어 주세요.' using errcode = 'P0001';
  end if;

  if not found_session.is_open then
    raise exception '출석이 마감된 모임이에요.' using errcode = 'P0001';
  end if;

  insert into public.attendance_records (session_id, member_id, method)
  values (found_session.id, me, 'qr')
  on conflict (session_id, member_id) do nothing;
  get diagnostics inserted_count = row_count;

  return jsonb_build_object(
    'session_id', found_session.id,
    'title', found_session.title,
    'session_date', found_session.session_date,
    'already', inserted_count = 0
  );
end;
$$;

revoke execute on function public.attendance_qr_check_in(text) from public, anon;
grant execute on function public.attendance_qr_check_in(text) to authenticated;


-- ════════════════════════════════════════
-- newcomers.sql
-- ════════════════════════════════════════
-- 새가족 관리 (newcomers.sql)
-- members.sql · roles.sql · admin.sql(departments) 를 먼저 실행한 뒤에 실행하세요.
-- 여러 번 실행해도 괜찮습니다.
--
-- 여기서 만드는 것
--   1. newcomers       : 새가족 명단과 정착 단계 · 담당자 · 다음 연락일
--   2. newcomer_notes  : 새가족별 돌봄 기록 (연락·만남·교육 메모)
-- 새가족 정보는 민감하므로 읽기 · 쓰기 모두 관리자(is_admin())만 할 수 있습니다.

-- 1. 새가족 ------------------------------------------------------------------

create table if not exists public.newcomers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 30),
  phone text check (char_length(phone) <= 20),
  gender text check (gender in ('male', 'female')),
  birth_year smallint check (birth_year between 1900 and 2100),
  -- 앱에 가입한 회원이면 이어 둔다. (가입 회원을 새가족으로 등록할 때)
  member_id uuid unique references public.member_profiles (id) on delete set null,
  first_visit_date date not null default ((now() at time zone 'Asia/Seoul')::date),
  invited_by text check (char_length(invited_by) <= 30),
  -- 정착 단계: 첫 방문 → 연락 → 새가족 교육 → 부서 배치 → 정착
  stage text not null default 'first_visit'
    check (stage in ('first_visit', 'contacted', 'education', 'assigned', 'settled')),
  caretaker_id uuid references public.member_profiles (id) on delete set null,
  department_id text references public.departments (id) on delete set null,
  next_contact_date date,
  education_done_date date,
  settled_date date,
  memo text check (char_length(memo) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists newcomers_stage_idx
  on public.newcomers (stage, first_visit_date desc);
create index if not exists newcomers_caretaker_idx
  on public.newcomers (caretaker_id);

create or replace function public.touch_newcomer_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists touch_newcomer_updated_at on public.newcomers;
create trigger touch_newcomer_updated_at
  before update on public.newcomers
  for each row execute function public.touch_newcomer_updated_at();

alter table public.newcomers enable row level security;

drop policy if exists "관리자 새가족 관리" on public.newcomers;
create policy "관리자 새가족 관리" on public.newcomers
  for all using (public.is_admin()) with check (public.is_admin());

-- 2. 돌봄 기록 ----------------------------------------------------------------

create table if not exists public.newcomer_notes (
  id uuid primary key default gen_random_uuid(),
  newcomer_id uuid not null references public.newcomers (id) on delete cascade,
  kind text not null default 'memo'
    check (kind in ('call', 'visit', 'education', 'memo')),
  content text not null check (char_length(content) between 1 and 1000),
  note_date date not null default ((now() at time zone 'Asia/Seoul')::date),
  author_id uuid default auth.uid() references public.member_profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists newcomer_notes_newcomer_idx
  on public.newcomer_notes (newcomer_id, note_date desc);

alter table public.newcomer_notes enable row level security;

drop policy if exists "관리자 새가족 기록 관리" on public.newcomer_notes;
create policy "관리자 새가족 기록 관리" on public.newcomer_notes
  for all using (public.is_admin()) with check (public.is_admin());


-- ════════════════════════════════════════
-- notes.sql
-- ════════════════════════════════════════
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


-- ════════════════════════════════════════
-- suggestions.sql
-- ════════════════════════════════════════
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


-- ════════════════════════════════════════
-- members_only.sql
-- ════════════════════════════════════════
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


-- ════════════════════════════════════════
-- post_edit.sql
-- ════════════════════════════════════════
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


-- ════════════════════════════════════════
-- author_name.sql
-- ════════════════════════════════════════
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

