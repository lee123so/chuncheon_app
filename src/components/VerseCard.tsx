"use client";

import { useEffect, useState } from "react";

import {
  DEFAULT_HOME_VERSE,
  HomeVerse,
  fetchHomeVerseApi,
} from "@/apis/verseApi";

/** 말씀이 길수록 글자를 줄여 카드가 화면을 다 차지하지 않게 한다. */
const getContentSizeClass = (length: number) => {
  if (length <= 50) return "text-[21px] leading-snug";
  if (length <= 90) return "text-[18px] leading-snug";

  return "text-[16px] leading-relaxed";
};

/** 푯대 말씀 카드 모양. 홈과 관리자 미리보기에 함께 쓴다. */
export function VerseCardView({ content, reference }: HomeVerse) {
  return (
    <section className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#2B6CD4] via-[#14509F] to-[#002E62] px-5 py-6 text-white">
      {/* 은은한 빛 번짐 */}
      <div
        aria-hidden
        className="pointer-events-none absolute -right-10 -top-12 size-48 rounded-full bg-white/10 blur-2xl"
      />
      <p className="relative text-[13px] font-medium text-white/70">
        청년회 푯대 말씀
      </p>
      <p
        className={`relative mt-3 whitespace-pre-line break-words break-keep font-bold tracking-[-0.02em] ${getContentSizeClass(content.length)}`}
      >
        {content}
      </p>
      {reference && (
        <p className="relative mt-3 text-[14px] font-medium text-white/70">
          {reference}
        </p>
      )}
    </section>
  );
}

/** 홈 맨 위: 청년회 푯대 말씀 (관리자 화면 > 푯대 말씀 에서 바꾼다) */
export default function VerseCard() {
  const [verse, setVerse] = useState<HomeVerse>(DEFAULT_HOME_VERSE);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    // 불러오지 못하면 기본 말씀을 보여 준다.
    fetchHomeVerseApi()
      .then(setVerse)
      .catch(() => undefined)
      .finally(() => setIsReady(true));
  }, []);

  // 불러오는 동안 기본 말씀이 잠깐 보였다 바뀌지 않게, 자리만 잡아 두고 글은 숨긴다.
  return (
    <div className={isReady ? "" : "[&_p]:invisible"}>
      <VerseCardView {...verse} />
    </div>
  );
}
