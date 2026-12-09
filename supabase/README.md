# 사진 게시판 연결하기 (Supabase)

환경변수가 없으면 게시판은 **체험 모드**로 동작해서, 올린 사진이 그 기기에만 저장됩니다.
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
