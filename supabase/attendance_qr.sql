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
