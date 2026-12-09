# Supabase 한 번에 설정하기

**SQL Editor** 에 `supabase/all.sql` 을 통째로 붙여넣고 **Run** 하면 아래 기능의 테이블·정책이 모두 만들어집니다.
(회원 → 사진첩 → 공지 → 기도 → 부서채널 → 차량편성 → 푸시 → 역할 순서. 여러 번 실행해도 괜찮아요.)
각 파일을 고쳤다면 `sh supabase/build-all.sh` 로 all.sql 을 다시 만들어 주세요.

## 회원 역할과 권한 (`roles.sql`)

| 기능 | 읽기 | 쓰기 | 고치기·지우기 |
|---|---|---|---|
| 공지사항 | 누구나 | 관리자 | 관리자 |
| 사진첩·기도부탁·부서채널 게시물 | 누구나 | 로그인 회원 | 본인 또는 관리자 |
| 부서채널 공지 | 누구나 | 관리자 | 본인 또는 관리자 |
| 차량편성 | 게시된 것은 누구나 | 관리자 | 관리자 |
| 회원 인적사항 | 본인·관리자 | (가입 시 자동) | 본인·관리자 (역할은 관리자만) |

처음 관리자는 가입한 뒤 SQL Editor 에서 한 번 지정합니다.

```sql
update public.member_profiles set role = 'admin'
where id = (select id from auth.users where email = '관리자이메일');
```

그 다음부터는 관리자 화면에서 다른 임원을 지정할 수 있어요.
앱은 `src/apis/supabaseAuth.ts` 의 로그인 토큰(자동 갱신)으로 요청하고, Supabase 의 `is_admin()` 이 권한을 판단합니다.

## 사진첩 연결하기 (Supabase)

환경변수가 없으면 사진첩은 **체험 모드**로 동작해서, 만든 앨범과 올린 사진이 그 기기에만 저장됩니다.
모두가 같은 사진을 보려면 아래처럼 Supabase(무료)를 연결하세요.

1. https://supabase.com 에서 가입하고 새 프로젝트를 만듭니다. (지역은 Seoul 추천)
2. 왼쪽 메뉴 **SQL Editor** 에 `supabase/board.sql` 내용을 붙여넣고 **Run**.
3. **Project Settings > API** 에서 `Project URL` 과 `anon public` 키를 복사합니다.
4. Vercel 프로젝트 **Settings > Environment Variables** 에 추가하고 다시 배포합니다.

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
```

로컬에서 쓸 때는 같은 두 줄을 `.env.local` 에 넣으면 됩니다.

## 회원가입 · 로그인 연결하기

같은 Supabase 프로젝트를 그대로 씁니다. 새 계정이나 새 환경변수는 필요 없어요.

1. **SQL Editor** 에 `supabase/members.sql` 내용을 붙여넣고 **Run**.
2. (선택) **Authentication > Sign In / Providers > Email** 에서 `Confirm email` 을 끄면
   가입하자마자 바로 로그인할 수 있습니다. 켜 두면 가입 확인 메일의 링크를 눌러야 로그인됩니다.

환경변수가 없으면 회원가입도 **체험 모드**로 동작해서, 가입 정보가 그 기기에만 저장됩니다.
인적사항(연락처·생년월일·차량·결혼 여부)은 본인만 읽을 수 있게 막혀 있습니다.
홈 화면 '이번 달 구원생월자' 위젯은 이름과 구원생일만 돌려주는 함수(`salvation_birthdays_of_month`)로 읽습니다.
이미 `members.sql` 을 실행했다면 다시 한 번 실행하면 구원생일 칸과 함수가 추가됩니다.

## 기도부탁 게시판

같은 Supabase 프로젝트의 **SQL Editor** 에 `supabase/prayer.sql` 내용을 붙여넣고 **Run** 하면 됩니다.
환경변수는 사진 게시판과 같은 두 줄을 그대로 씁니다.

## 차량편성 · 카풀 매칭

관리자 화면(`/admin` → 카풀 매칭)에서 편성을 짜고 게시하면 `차량` 탭(`/carpool`)에 보입니다.

1. 회원 정보 테이블(`members.sql`)을 먼저 실행한 뒤, `supabase/carpool.sql` 을 **Run**.
2. 관리자 코드를 정하려면 환경변수를 하나 더 넣습니다. (없으면 체험용 `0000`)

```
NEXT_PUBLIC_ADMIN_CODE=원하는숫자
```

아직 회원 역할(관리자/일반)이 없어서, 관리자 코드는 화면만 가리는 간단한 잠금입니다.
Supabase 에서는 **로그인한 회원**만 편성을 저장하고 명단(이름·차량 정보만)을 볼 수 있게 막아 두었고,
관리자 역할이 생기면 `carpool.sql` 의 정책을 관리자만으로 좁히면 됩니다.

## 부서 채널

부서 채널(사랑부·합심부·감사부 공지와 게시물)도 같은 Supabase 프로젝트를 씁니다.
SQL Editor 에 `supabase/channel.sql` 을 한 번 더 붙여넣고 **Run** 하면 됩니다. 환경변수는 위와 같습니다.

---

## 푸시 알림 연결하기

알림을 켠 기기 목록은 Supabase에 저장하고, 알림은 Vercel 서버에서 보냅니다.

1. 위의 사진 게시판처럼 Supabase 프로젝트를 만들고, **SQL Editor** 에 `supabase/push.sql` 을 붙여넣고 **Run**.
2. **Project Settings > API** 에서 `service_role` 키를 복사합니다. (절대 공개하면 안 되는 키예요)
3. 컴퓨터 터미널에서 VAPID 키를 한 번만 만듭니다.
   ```
   npx web-push generate-vapid-keys
   ```
   `Public Key` 와 `Private Key` 두 줄이 나옵니다.
4. Vercel **Settings > Environment Variables** 에 아래를 추가하고 다시 배포합니다.

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co      # 게시판과 같은 값
SUPABASE_SERVICE_ROLE_KEY=eyJ...                       # 2번의 service_role 키
NEXT_PUBLIC_VAPID_PUBLIC_KEY=BPx...                    # 3번의 Public Key
VAPID_PRIVATE_KEY=abc...                               # 3번의 Private Key
VAPID_SUBJECT=mailto:관리자이메일@example.com
PUSH_ADMIN_SECRET=임원진만-아는-비밀번호
```

- 회원은 **내 정보 > 설정 > 푸시 알림** 을 켜면 됩니다.
  아이폰은 iOS 16.4 이상에서, 사파리의 "홈 화면에 추가"로 설치한 앱에서만 켤 수 있어요.
- 임원진은 `/push/send` 화면에서 `PUSH_ADMIN_SECRET` 비밀번호를 넣고 보냅니다.
- 서버 코드에서 공지/일정을 저장할 때 바로 보내려면 `src/lib/pushServer.ts` 의
  `sendPushToAll({ title, body, url })` 을 부르면 됩니다.
- VAPID 키를 바꾸면 기존 구독이 모두 무효가 되니 한 번 만든 키는 그대로 쓰세요.
