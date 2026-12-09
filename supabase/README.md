# 사진첩 연결하기 (Supabase)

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
