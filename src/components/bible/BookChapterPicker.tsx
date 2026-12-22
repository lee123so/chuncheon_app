"use client";

import type { BookChapterPickerProps } from "@/components/bible/BookChapterPickerModal";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

// 창 · 탭 부품이 무거워서, 처음 열 때 불러온다.
const BookChapterPickerModal = dynamic(
  () => import("@/components/bible/BookChapterPickerModal"),
  { ssr: false },
);

/** 책 → 장 순서로 고르는 창 */
export default function BookChapterPicker(props: BookChapterPickerProps) {
  const [hasOpened, setHasOpened] = useState(false);

  useEffect(() => {
    if (props.isOpen) setHasOpened(true);
  }, [props.isOpen]);

  return hasOpened ? <BookChapterPickerModal {...props} /> : null;
}
