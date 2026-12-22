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
