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

---

# 푸시 알림 연결하기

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
