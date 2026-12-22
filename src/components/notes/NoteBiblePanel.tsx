"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import clsx from "clsx";
import { Button } from "@heroui/react";
import {
  ArrowsPointingInIcon,
  ArrowsPointingOutIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";

import { passageToText } from "@/apis/bibleApi";
import BibleReader from "@/components/bible/BibleReader";

/**
 * 필기 노트 옆에 띄우는 성경 창.
 * - side   : 넓은 화면(아이패드 가로 · PC) — 노트 오른쪽에 나란히, 따로 스크롤
 * - bottom : 좁은 화면(아이패드 세로 · 휴대폰) — 화면 아래쪽 절반에 붙는 창
 */
export default function NoteBiblePanel({
  mode,
  stickyTop,
  expanded,
  onToggleExpanded,
  onClose,
}: {
  mode: "side" | "bottom";
  /** side 모드에서 위쪽 도구 모음 높이(px) */
  stickyTop: number;
  expanded: boolean;
  onToggleExpanded: () => void;
  onClose: () => void;
}) {
  const [toast, setToast] = useState("");
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const showToast = (text: string) => {
    setToast(text);
    setTimeout(() => setToast(""), 1500);
  };

  const header = (
    <div className="flex items-center justify-between border-b border-default-100 px-3 py-2 dark:border-slate-800">
      <p className="text-sm font-semibold text-[#005197] dark:text-blue-300">
        성경 (개역한글)
      </p>
      <div className="flex items-center gap-1">
        {toast && <span className="mr-1 text-xs text-blue-600">{toast}</span>}
        <button
          aria-label={expanded ? "성경 창 작게" : "성경 창 크게"}
          className="rounded-full p-1.5 text-default-500"
          type="button"
          onClick={onToggleExpanded}
        >
          {expanded ? (
            <ArrowsPointingInIcon className="size-4" />
          ) : (
            <ArrowsPointingOutIcon className="size-4" />
          )}
        </button>
        <button
          aria-label="성경 닫기"
          className="rounded-full p-1.5 text-default-500"
          type="button"
          onClick={onClose}
        >
          <XMarkIcon className="size-5" />
        </button>
      </div>
    </div>
  );

  const reader = (
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pt-3">
      <BibleReader
        inline
        rememberLocation
        renderActions={(passage, clear) => (
          <Button
            radius="full"
            size="sm"
            variant="flat"
            onPress={async () => {
              const text = await passageToText(passage);

              try {
                await navigator.clipboard.writeText(text);
                showToast("복사했어요");
              } catch {
                showToast("복사하지 못했어요");
              }
              clear();
            }}
          >
            복사
          </Button>
        )}
      />
    </div>
  );

  if (mode === "side") {
    return (
      <aside
        className={clsx(
          "sticky flex shrink-0 flex-col overflow-hidden rounded-xl bg-white shadow-md ring-1 ring-black/5 dark:bg-slate-900",
          expanded ? "w-1/2" : "w-[38%]",
        )}
        style={{
          top: stickyTop + 12,
          height: `calc(100dvh - ${stickyTop + 24}px)`,
        }}
      >
        {header}
        {reader}
      </aside>
    );
  }

  if (!mounted) return null;

  // 화면 전환 효과(transform) 안에서는 fixed 가 화면 기준이 아니게 되므로 body 에 띄운다.
  return createPortal(
    <aside
      className="fixed inset-x-0 z-40 flex flex-col overflow-hidden rounded-t-2xl bg-white shadow-[0_-8px_24px_rgba(0,0,0,0.12)] ring-1 ring-black/5 dark:bg-slate-900"
      style={{
        bottom: "calc(env(safe-area-inset-bottom) + 4.2rem)",
        height: expanded ? "70dvh" : "45dvh",
      }}
    >
      {header}
      {reader}
    </aside>,
    document.body,
  );
}
