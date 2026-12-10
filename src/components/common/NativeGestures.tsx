"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowPathIcon, ChevronLeftIcon } from "@heroicons/react/24/outline";

import { getAccessToken } from "@/apis/supabaseAuth";
import { haptic, isIos, isStandalone } from "@/lib/native";

/** 이만큼 끌어내리면 새로고침 */
const PULL_THRESHOLD = 72;
/** 이만큼 오른쪽으로 밀면 뒤로 가기 */
const BACK_THRESHOLD = 80;
/** 왼쪽 가장자리에서 이 안쪽에서 시작해야 뒤로 가기 동작으로 본다 */
const EDGE_WIDTH = 24;

type Gesture =
  | { kind: "idle" }
  | { kind: "pending"; x: number; y: number; edge: boolean; top: boolean }
  | { kind: "pull"; y: number }
  | { kind: "back"; x: number };

/** 손가락이 이 안에서 움직이고 있으면 화면 제스처를 쓰지 않는다 */
const isInsideScrollableOrDialog = (target: EventTarget | null) => {
  let el = target instanceof Element ? target : null;

  while (el && el !== document.body) {
    if (el.closest('[role="dialog"], [data-no-gesture]')) return true;
    const style = window.getComputedStyle(el);

    if (
      /(auto|scroll)/.test(style.overflowY) &&
      el.scrollHeight > el.clientHeight &&
      el.scrollTop > 0
    ) {
      return true;
    }
    el = el.parentElement;
  }

  return false;
};

/**
 * 휴대폰 앱 같은 손동작
 *
 * - 맨 위에서 아래로 끌어내리면 새로고침 (당겨서 새로고침)
 * - 아이폰 홈 화면 앱에서는 왼쪽 가장자리에서 오른쪽으로 밀면 뒤로 가기
 *   (사파리와 달리 홈 화면 앱에는 이 동작이 없어서 직접 넣는다)
 * - 앱을 다시 열면 로그인이 끊기지 않게 토큰을 미리 새로 받아 둔다
 */
export default function NativeGestures() {
  const router = useRouter();
  const gesture = useRef<Gesture>({ kind: "idle" });
  const [pull, setPull] = useState(0);
  const [back, setBack] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [dragging, setDragging] = useState(false);

  // 이벤트 안에서 최신 값을 읽기 위한 ref
  const pullRef = useRef(0);
  const backRef = useRef(0);
  const refreshingRef = useRef(false);

  // 앱으로 돌아오면 로그인 토큰을 미리 갱신해 둔다.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        getAccessToken().catch(() => {});
      }
    };

    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pageshow", onVisible);

    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pageshow", onVisible);
    };
  }, []);

  useEffect(() => {
    if (!("ontouchstart" in window)) return;
    const backEnabled = isIos() && isStandalone();

    const onStart = (e: TouchEvent) => {
      if (e.touches.length !== 1 || refreshingRef.current) return;
      const t = e.touches[0];

      if (isInsideScrollableOrDialog(e.target)) return;
      const inSlider =
        e.target instanceof Element && Boolean(e.target.closest(".swiper"));

      gesture.current = {
        kind: "pending",
        x: t.clientX,
        y: t.clientY,
        edge: backEnabled && !inSlider && t.clientX <= EDGE_WIDTH,
        top: window.scrollY <= 0,
      };
    };

    const onMove = (e: TouchEvent) => {
      const g = gesture.current;
      const t = e.touches[0];

      if (!t || g.kind === "idle") return;

      if (g.kind === "pending") {
        // 지도 · 슬라이더처럼 화면 안에서 손동작을 직접 쓰는 곳이면 양보한다.
        if (e.defaultPrevented) {
          gesture.current = { kind: "idle" };

          return;
        }
        const dx = t.clientX - g.x;
        const dy = t.clientY - g.y;

        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;

        if (g.edge && dx > 0 && Math.abs(dx) > Math.abs(dy)) {
          gesture.current = { kind: "back", x: g.x };
          setDragging(true);
        } else if (g.top && dy > 0 && Math.abs(dy) > Math.abs(dx)) {
          gesture.current = { kind: "pull", y: g.y };
          setDragging(true);
        } else {
          gesture.current = { kind: "idle" };

          return;
        }
      }

      const cur = gesture.current;

      if (cur.kind === "pull") {
        // 끌수록 점점 무거워지게
        const dist = Math.max(0, t.clientY - cur.y);
        const eased = Math.min(130, dist * 0.5);

        if (eased >= PULL_THRESHOLD && pullRef.current < PULL_THRESHOLD) {
          haptic(10);
        }
        pullRef.current = eased;
        setPull(eased);
        if (e.cancelable) e.preventDefault();
      } else if (cur.kind === "back") {
        const dist = Math.max(0, t.clientX - cur.x);

        if (dist >= BACK_THRESHOLD && backRef.current < BACK_THRESHOLD) {
          haptic(10);
        }
        backRef.current = dist;
        setBack(dist);
        if (e.cancelable) e.preventDefault();
      }
    };

    const onEnd = () => {
      const g = gesture.current;

      gesture.current = { kind: "idle" };
      setDragging(false);

      if (g.kind === "pull") {
        if (pullRef.current >= PULL_THRESHOLD) {
          refreshingRef.current = true;
          setRefreshing(true);
          setPull(PULL_THRESHOLD * 0.8);
          window.location.reload();
        } else {
          setPull(0);
        }
        pullRef.current = 0;
      } else if (g.kind === "back") {
        if (backRef.current >= BACK_THRESHOLD && window.history.length > 1) {
          router.back();
        }
        backRef.current = 0;
        setBack(0);
      }
    };

    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchmove", onMove, { passive: false });
    window.addEventListener("touchend", onEnd);
    window.addEventListener("touchcancel", onEnd);

    return () => {
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
      window.removeEventListener("touchcancel", onEnd);
    };
  }, [router]);

  const pullReady = pull >= PULL_THRESHOLD;
  const backReady = back >= BACK_THRESHOLD;

  return (
    <>
      {/* 당겨서 새로고침 표시 */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 z-50 flex justify-center"
        style={{
          top: "env(safe-area-inset-top)",
          transform: `translateY(${pull - 44}px)`,
          opacity: Math.min(1, pull / 40),
          transition: dragging ? "none" : "all 200ms ease",
        }}
      >
        <div className="flex size-9 items-center justify-center rounded-full bg-white shadow-md dark:bg-slate-800">
          <ArrowPathIcon
            className={`size-5 ${pullReady || refreshing ? "text-blue-500" : "text-gray-400"} ${refreshing ? "animate-spin" : ""}`}
            style={
              refreshing ? undefined : { transform: `rotate(${pull * 3}deg)` }
            }
          />
        </div>
      </div>

      {/* 가장자리에서 밀어서 뒤로 가기 표시 */}
      {back > 0 && (
        <div
          aria-hidden
          className="pointer-events-none fixed left-0 top-1/2 z-50 -translate-y-1/2"
          style={{
            transform: `translate(${Math.min(back, 120) * 0.5 - 20}px, -50%)`,
          }}
        >
          <div
            className={`flex size-10 items-center justify-center rounded-full shadow-md transition-colors ${backReady ? "bg-blue-500 text-white" : "bg-white text-gray-500 dark:bg-slate-800"}`}
          >
            <ChevronLeftIcon className="size-5" />
          </div>
        </div>
      )}
    </>
  );
}
