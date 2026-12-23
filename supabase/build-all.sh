#!/bin/sh
# supabase/*.sql 을 실행 순서대로 이어 붙여 all.sql 을 만든다.
# 파일을 고치면 이 스크립트를 다시 돌려 주세요:  sh supabase/build-all.sh
cd "$(dirname "$0")"
ORDER="members kakao board notices prayer channel carpool push roles manna comments verse"
{
  echo "-- 춘천앱 Supabase 전체 설정 (자동 생성 파일: 직접 고치지 말고 각 파일을 고친 뒤 build-all.sh 실행)"
  echo "-- SQL Editor 에 통째로 붙여넣고 Run 하면 됩니다. 여러 번 실행해도 괜찮습니다."
  echo "-- 순서: $ORDER"
  for name in $ORDER; do
    echo
    echo "-- ════════════════════════════════════════"
    echo "-- $name.sql"
    echo "-- ════════════════════════════════════════"
    cat "$name.sql"
    echo
  done
  if [ -f admin.sql ]; then
    echo
    echo "-- ════════════════════════════════════════"
    echo "-- admin.sql"
    echo "-- ════════════════════════════════════════"
    cat admin.sql
    echo
  fi
  if [ -f attendance_qr.sql ]; then
    echo
    echo "-- ════════════════════════════════════════"
    echo "-- attendance_qr.sql"
    echo "-- ════════════════════════════════════════"
    cat attendance_qr.sql
    echo
  fi
  if [ -f newcomers.sql ]; then
    echo
    echo "-- ════════════════════════════════════════"
    echo "-- newcomers.sql"
    echo "-- ════════════════════════════════════════"
    cat newcomers.sql
    echo
  fi
  if [ -f notes.sql ]; then
    echo
    echo "-- ════════════════════════════════════════"
    echo "-- notes.sql"
    echo "-- ════════════════════════════════════════"
    cat notes.sql
    echo
  fi
  if [ -f suggestions.sql ]; then
    echo
    echo "-- ════════════════════════════════════════"
    echo "-- suggestions.sql"
    echo "-- ════════════════════════════════════════"
    cat suggestions.sql
    echo
  fi
  # 회원 전용 잠금은 모든 테이블이 만들어진 뒤 돌리고, 기도부탁·채널·사진 정책을 바꾸는 post_edit.sql 과 author_name.sql 을 맨 끝에 돌린다.
  echo
  echo "-- ════════════════════════════════════════"
  echo "-- members_only.sql"
  echo "-- ════════════════════════════════════════"
  cat members_only.sql
  echo
  echo
  echo "-- ════════════════════════════════════════"
  echo "-- post_edit.sql"
  echo "-- ════════════════════════════════════════"
  cat post_edit.sql
  echo
  echo
  echo "-- ════════════════════════════════════════"
  echo "-- author_name.sql"
  echo "-- ════════════════════════════════════════"
  cat author_name.sql
  echo
} > all.sql
