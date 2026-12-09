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

## 부서 채널

부서 채널(사랑부·합심부·감사부 공지와 게시물)도 같은 Supabase 프로젝트를 씁니다.
SQL Editor 에 `supabase/channel.sql` 을 한 번 더 붙여넣고 **Run** 하면 됩니다. 환경변수는 위와 같습니다.
