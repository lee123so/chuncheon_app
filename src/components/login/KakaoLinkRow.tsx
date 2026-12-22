"use client";

import { useEffect, useState } from "react";

import {
  fetchIsKakaoEnabledApi,
  fetchIsKakaoLinkedApi,
  startKakaoLinkApi,
} from "@/apis/kakaoAuthApi";

/**
 * 내 정보 > 계정의 '카카오 로그인' 줄.
 *
 * 이메일로 가입한 회원이 카카오 로그인을 그냥 누르면 새 계정이 생길 수 있어서,
 * 여기서 지금 계정에 카카오를 이어 붙인다. 카카오가 꺼져 있으면 보이지 않는다.
 */
export default function KakaoLinkRow() {
  const [isLinked, setIsLinked] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    fetchIsKakaoEnabledApi()
      .then((isEnabled) => (isEnabled ? fetchIsKakaoLinkedApi() : null))
      .then(setIsLinked)
      .catch(() => setIsLinked(null));
  }, []);

  if (isLinked === null) return null;

  const handleLink = async () => {
    setIsLoading(true);
    setErrorMessage("");
    try {
      await startKakaoLinkApi();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "카카오톡을 연결하지 못했어요.",
      );
      setIsLoading(false);
    }
  };

  return (
    <li className="py-3 text-sm">
      <div className="flex items-center justify-between">
        <span className="text-gray-800 dark:text-gray-50">카카오 로그인</span>
        {isLinked ? (
          <span className="text-gray-500">연결됨</span>
        ) : (
          <button
            className="rounded-full bg-[#FEE500] px-3 py-1 text-xs font-semibold text-black/85 disabled:opacity-50"
            disabled={isLoading}
            type="button"
            onClick={handleLink}
          >
            연결하기
          </button>
        )}
      </div>
      {errorMessage && (
        <p className="mt-1 text-xs text-color_error">{errorMessage}</p>
      )}
    </li>
  );
}
