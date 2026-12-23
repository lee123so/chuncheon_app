# Supabase 한 번에 설정하기

**SQL Editor** 에 `supabase/all.sql` 을 통째로 붙여넣고 **Run** 하면 아래 기능의 테이블·정책이 모두 만들어집니다.
(회원 → 사진첩 → 공지 → 기도 → 부서채널 → 차량편성 → 푸시 → 역할 → 만나 순서. 여러 번 실행해도 괜찮아요.)
각 파일을 고쳤다면 `sh supabase/build-all.sh` 로 all.sql 을 다시 만들어 주세요.

## 회원 역할과 권한 (`roles.sql`)

| 기능 | 읽기 | 쓰기 | 고치기·지우기 |
|---|---|---|---|
| 공지사항 | 누구나 | 관리자 | 관리자 |
| 사진첩·부서채널 게시물 | 누구나 | 로그인 회원 | 본인 또는 관리자 |
| 기도부탁 | 누구나 | 로그인 회원 | 고치기는 본인, 지우기는 본인 또는 관리자 |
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
인적사항은 본인과 관리자만 읽을 수 있게 막혀 있고, 본인은 내 정보 > 수정에서 고칠 수 있습니다.
다른 회원에게는 이름·구원생일(구원생월자)과 이름·차량 정보(차량 편성)만 함수로 돌려줍니다.
홈 화면 '이번 달 구원생월자' 위젯은 이름과 구원생일만 돌려주는 함수(`salvation_birthdays_of_month`)로 읽습니다.
이미 `members.sql` 을 실행했다면 다시 한 번 실행하면 구원생일 칸과 함수가 추가됩니다.

### 비밀번호 찾기

로그인 화면의 '비밀번호를 잊으셨나요?' 에서 이메일을 적으면 Supabase 가 링크를 보내고, 링크를 누르면 `/auth/reset` 에서 새 비밀번호를 정합니다.

- **Authentication > URL Configuration** 의 Redirect URLs 에 `앱 주소/**` 가 있어야 합니다.
- Supabase 기본 메일은 시험용이라 한 시간에 몇 통만 보낼 수 있고, 팀원이 아닌 주소에는 안 갈 수 있습니다.
  회원이 많아지면 **Authentication > Emails > SMTP Settings** 에 메일 서버를 연결하세요.
- 메일 제목과 내용은 **Authentication > Emails** 의 `Reset password` 에서 바꿉니다.

## 카카오 로그인 연결하기

Supabase 에 카카오가 켜져 있으면 로그인 화면의 카카오 버튼이 저절로 켜지고, 꺼져 있으면 '준비 중'으로 보입니다. 환경변수는 필요 없어요.

1. **SQL Editor** 에 `supabase/kakao.sql` 을 붙여넣고 **Run**. (`all.sql` 에도 들어 있어요)
2. https://developers.kakao.com 에서 앱을 만들고, **앱 > 일반 > 비즈니스 정보** 에서 `개인 개발자 비즈 앱` 으로 전환합니다. (이메일 동의항목에 필요)
3. **앱 > 플랫폼 키 > REST API 키** 에서 `카카오 로그인 리다이렉트 URI` 에 `https://<프로젝트 ref>.supabase.co/auth/v1/callback` 을 넣습니다.
4. **카카오 로그인 > 사용 설정** 을 ON, **동의항목** 에서 닉네임 · 프로필 사진 · 카카오계정(이메일)을 설정합니다.
5. Supabase **Authentication > Sign In / Providers > Kakao** 를 켜고 REST API 키와 클라이언트 시크릿을 넣습니다. `Allow users without an email` 도 켭니다.
6. 같은 화면의 `Allow manual linking` 을 켭니다. (내 정보 > 카카오 로그인 > 연결하기에 필요)
7. **Authentication > URL Configuration** 의 Site URL 을 앱 주소로, Redirect URLs 에 `앱 주소/**` 를 넣습니다.

- 카카오로 처음 들어온 회원은 인적사항을 적어야 앱을 쓸 수 있습니다. (`/auth/complete`)
- 이메일로 가입한 회원은 내 정보에서 카카오를 연결하면 원래 계정 그대로 카카오로 로그인할 수 있습니다.

## 기도부탁 게시판

같은 Supabase 프로젝트의 **SQL Editor** 에 `supabase/prayer.sql` 내용을 붙여넣고 **Run** 하면 됩니다.
환경변수는 사진 게시판과 같은 두 줄을 그대로 씁니다.

## 푯대 말씀 (`verse.sql`)

홈 맨 위 카드의 말씀은 **관리자 화면 > 푯대 말씀** 에서 바꿉니다. 읽기는 로그인한 회원, 고치기는 관리자만 됩니다.
이미 `all.sql` 을 실행했다면 `supabase/verse.sql` 만 SQL Editor 에서 한 번 **Run** 하면 됩니다.
실행하기 전에는 홈에 기본 말씀(에베소서 4:2-4)이 보입니다.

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
```

- 회원은 **내 정보 > 설정 > 푸시 알림** 을 켜면 됩니다.
  아이폰은 iOS 16.4 이상에서, 사파리의 "홈 화면에 추가"로 설치한 앱에서만 켤 수 있어요.
- 임원진은 관리자 화면(`/admin/push`)에서 보냅니다. 서버가 로그인 토큰으로 관리자인지 확인해요.
  (스크립트에서 보내고 싶으면 `PUSH_ADMIN_SECRET` 환경변수를 넣고 `x-push-secret` 헤더로 보내도 됩니다.)
- 서버 코드에서 공지/일정을 저장할 때 바로 보내려면 `src/lib/pushServer.ts` 의
  `sendPushToAll({ title, body, url })` 을 부르면 됩니다.
- VAPID 키를 바꾸면 기존 구독이 모두 무효가 되니 한 번 만든 키는 그대로 쓰세요.

## 관리자 화면 (`/admin`)

`supabase/admin.sql` 이 일정(`schedule_events`)·출석(`attendance_sessions`, `attendance_records`) 테이블과
관리자용 함수(`admin_member_list`, `admin_dashboard`)를 만듭니다. `all.sql` 맨 뒤에 들어 있어요.

임원(`role = 'admin'`) 계정으로 로그인하면 **내 정보 > 관리자 화면** 이 보이고, 다음을 할 수 있어요.

| 메뉴 | 하는 일 |
| --- | --- |
| 대시보드 | 회원 수, 차량 보유, 이번 달 구원생일, 다가오는 일정, 최근 출석 등 |
| 회원 | 가입 정보(연락처·생년월일·차량/인승·결혼 여부·구원생일) 보기·고치기, 부서·등급 지정, 임원 지정, CSV 내려받기 |
| 부서·등급 | 부서 이름·아이콘·색·순서 바꾸기(부서 채널과 연동, 이름을 바꿔도 글은 그대로), 회원 등급 이름 추가 |
| 공지 | 앱 전체 공지 쓰기·고정·삭제, 저장하면서 푸시 알림 보내기 |
| 일정 | 일정 탭 달력 일정 추가(매주 반복)·수정·삭제 |
| 출석 | 출석 받을 모임 열기/마감, 누가 왔는지 보기, 직접 체크 |
| 기도부탁 · 앨범 · 부서 채널 | 부적절한 글·사진 삭제, 부서 공지 올리기 |
| 카풀 | 출석 모임을 고르면 그 모임 출석자로만 차량 편성 |
| 알림 | 알림을 켠 모든 회원에게 푸시 보내기 (예전 `/push/send`) |

회원 출석 체크는 관리자가 그날 모임을 열어 두었을 때만, 한국 시간으로 그날에만 됩니다.

회원 등급(`member_grades`)에는 나중에 등급별로 관리자 메뉴 권한을 나눌 때 쓸 `permissions` 칸이 있습니다.
지금은 `member_profiles.role = 'admin'` 인 회원만 관리자 화면에 들어올 수 있어요.
부서와 등급은 회원 본인이 바꿀 수 없고 관리자만 정할 수 있습니다.

## 오늘의 만나 · 만나 랭킹 (`manna.sql`)

`만나` 탭(`/bible`)에서 회원이 **오늘의 만나**를 남기면 `manna_entries` 에 하루(한국 시간) 한 줄로 저장되고,
만나를 남긴 날 수가 그대로 **만나 랭킹**이 됩니다. 홈 화면 랭킹, 만나 탭 랭킹, 내 정보의 만나 횟수·순위가 모두 같은 값을 씁니다.

- 이미 `all.sql` 을 실행했다면 `supabase/manna.sql` 만 SQL Editor 에서 한 번 **Run** 하면 됩니다.
- 만나 내용은 본인(과 관리자)만 볼 수 있고, 다른 사람에게는 `manna_ranking()` 함수로 이름·횟수·순위만 보입니다.
- 오늘 것만 쓰고 고칠 수 있어서 지난 날짜를 몰아서 채울 수는 없어요. 오늘 다시 쓰면 횟수는 그대로이고 내용만 바뀝니다.
- 이번 달 랭킹처럼 기간을 정하고 싶으면 `manna_ranking(10, '2026-12-01')` 처럼 시작 날짜를 넘기면 됩니다.

## 회원 전용 잠금 (`members_only.sql`)

앱 화면은 로그인 · 회원가입 화면을 빼고 모두 로그인한 회원만 볼 수 있습니다.
DB 에서도 똑같이 막으려고, 공지 · 일정 · 사진 · 기도부탁 · 부서 채널 · 차량편성을 **로그인한 회원만 읽기**로 바꾸고,
구원생월자 · 만나 랭킹 · 기도해요 함수도 회원만 부를 수 있게 합니다.

- 이미 `all.sql` 을 실행했다면 `supabase/members_only.sql` 만 SQL Editor 에서 한 번 **Run** 하면 됩니다.
- `all.sql` 맨 끝에도 들어 있어서, `all.sql` 을 다시 돌려도 잠금이 풀리지 않습니다.
- 사진 파일 자체(Storage `board-photos` 버킷)는 주소를 아는 사람이면 열 수 있는 공개 버킷 그대로입니다.

## 필기 노트 (`notes.sql`)

`필기 노트`(`/notes`, 홈 화면 카드 · PC 사이드바)에서 손가락이나 애플펜슬로 노트를 쓰고, 쓴 노트를 공유할 수 있어요.

- 이미 `all.sql` 을 실행했다면 `supabase/notes.sql` 만 SQL Editor 에서 한 번 **Run** 하면 됩니다.
- 노트는 기본으로 **나만 보기**입니다. 노트 위쪽 `공유` 버튼에서 특정 회원 · 부서 · 모든 회원 중에 고를 수 있어요.
- 공유받은 사람은 **보기만** 할 수 있고, 고치고 지우는 건 만든 사람만 할 수 있습니다. (관리자도 남의 비공개 노트는 못 봐요)
- 공유할 회원 목록은 `note_share_members()` 함수로 이름과 부서만 돌려줍니다.
- 필기는 획 좌표(JSON)로 `notes.pages` 에 저장되고, 목록 미리보기는 첫 쪽의 작은 이미지(`thumbnail`)를 씁니다.

## 건의사항 (`suggestions.sql`)

`건의` 탭(`/suggestion`)에서 회원이 **익명** 또는 **실명**으로 건의를 보내고, 관리자는 **관리자 화면 > 건의사항** 에서 읽습니다.

- 이미 `all.sql` 을 실행했다면 `supabase/suggestions.sql` 만 SQL Editor 에서 한 번 **Run** 하면 됩니다.
- 익명 건의는 작성자 계정과 이름을 **저장하지 않습니다**. 관리자도, DB 를 직접 조회해도 누가 썼는지 알 수 없고, 쓴 사람도 다시 보거나 지울 수 없어요.
- 보낸 시각 대신 날짜만 저장합니다.
- 단, Supabase 자체의 접속 로그(요금제별로 짧게 보관)는 이 테이블과 별개라서 앱에서 지울 수 없습니다.
- 실명 건의는 관리자와 본인만 볼 수 있고, 이름은 회원 정보에서 자동으로 들어갑니다.

## 익명 기도부탁 보호 · 내 글 수정·삭제 (`post_edit.sql`)

기도부탁, 사진, 부서 채널 글을 올린 본인이 앱에서 고치고 지울 수 있습니다. (지우기는 관리자도 가능)

- 이미 `all.sql` 을 실행했다면 `supabase/post_edit.sql` 만 SQL Editor 에서 한 번 **Run** 하면 됩니다.
  나중에 `roles.sql` 을 따로 다시 실행했다면 `post_edit.sql` 도 다시 실행해 주세요. (정책이 예전 것으로 돌아갑니다)
- 익명 기도부탁에는 이름과 계정을 남기지 않습니다. 본인 확인용 기록은 `prayer_request_owners` 에 따로 두고 **본인만** 읽을 수 있어요.
  앱의 관리자도 볼 수 없지만, Supabase 대시보드에 들어갈 수 있는 사람은 이 표를 볼 수 있습니다.
- 사진을 지우면 저장소의 사진 파일도 같이 지워집니다.

## 글쓴이 이름 고정 (`author_name.sql`)

- 채널 글 · 사진 · 앨범 · 기도부탁 · 노트의 이름을 앱이 보낸 값 대신 회원 정보의 이름으로 채웁니다.
- 이미 `all.sql` 을 실행했다면 `supabase/author_name.sql` 만 SQL Editor 에서 한 번 **Run** 하면 됩니다.
