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
