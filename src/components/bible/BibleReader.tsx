"use client";

import { FormEvent, ReactNode, useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { Button, Input, Spinner } from "@heroui/react";
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  MagnifyingGlassIcon,
} from "@heroicons/react/24/outline";

import BookChapterPicker from "@/components/bible/BookChapterPicker";
import { BIBLE_BOOKS, getBibleBook } from "@/data/bibleBooks";
import {
  BibleLocation,
  BiblePassage,
  formatVerseRange,
  getBibleFontSize,
  getLastReadLocation,
  loadBibleChapter,
  parseBibleReference,
  setBibleFontSize,
  setLastReadLocation,
} from "@/apis/bibleApi";

type Props = {
  /** 처음 펼칠 곳. 없으면 마지막으로 읽은 곳 */
  initialLocation?: BibleLocation & { verses?: number[] };
  /** 읽은 곳을 기억할지 (성경 읽기 화면만) */
  rememberLocation?: boolean;
  /** 구절을 골랐을 때 아래에 띄울 버튼들 */
  renderActions: (passage: BiblePassage, clear: () => void) => ReactNode;
  /** 창 안에서 쓸 때: 아래 버튼 줄을 화면 바닥이 아니라 목록 아래에 붙인다 */
  inline?: boolean;
};

/** 가장 가까운, 스스로 스크롤되는 부모 */
const findScrollParent = (element: HTMLElement) => {
  let node = element.parentElement;

  while (node && node !== document.body) {
    const { overflowY } = getComputedStyle(node);

    if (overflowY === "auto" || overflowY === "scroll") return node;
    node = node.parentElement;
  }

  return null;
};

const isPlaceholder = (text: string) => /^\((없음|\d+절에 포함)\)$/.test(text);

export default function BibleReader({
  initialLocation,
  rememberLocation = false,
  renderActions,
  inline = false,
}: Props) {
  const [location, setLocation] = useState<BibleLocation | null>(null);
  const [verseList, setVerseList] = useState<string[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [queryError, setQueryError] = useState("");
  const [fontSize, setFontSize] = useState(17);
  const scrollTarget = useRef<number | null>(null);
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    setFontSize(getBibleFontSize());
    if (initialLocation) {
      setLocation(initialLocation);
      if (initialLocation.verses?.length) {
        setSelected(initialLocation.verses);
        scrollTarget.current = initialLocation.verses[0];
      }
    } else {
      setLocation(getLastReadLocation());
    }
    // 처음 한 번만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!location) return;
    let alive = true;

    setLoading(true);
    setError("");
    loadBibleChapter(location.bookId, location.chapter)
      .then((list) => {
        if (!alive) return;
        setVerseList(list);
        if (rememberLocation) setLastReadLocation(location);
      })
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));

    return () => {
      alive = false;
    };
  }, [location, rememberLocation]);

  // 장을 바꾸면 맨 위로, 장절 찾기로 왔으면 그 절로
  useEffect(() => {
    if (loading || !listRef.current) return;
    const target = scrollTarget.current;

    scrollTarget.current = null;
    if (target) {
      const element = listRef.current.querySelector<HTMLElement>(
        `[data-verse="${target}"]`,
      );
      const scroller = inline ? findScrollParent(listRef.current) : null;

      if (element && scroller) {
        // 창 안에서는 그 창만 움직인다 (바깥 화면까지 같이 스크롤되지 않게)
        const top =
          element.getBoundingClientRect().top -
          scroller.getBoundingClientRect().top +
          scroller.scrollTop -
          scroller.clientHeight / 2 +
          element.offsetHeight / 2;

        scroller.scrollTo({ top });
      } else {
        element?.scrollIntoView({ block: "center" });
      }
    } else if (!inline) {
      window.scrollTo({ top: 0 });
    } else {
      listRef.current.parentElement?.scrollTo?.({ top: 0 });
    }
  }, [loading, location, inline]);

  if (!location) return null;
  const book = getBibleBook(location.bookId) ?? BIBLE_BOOKS[0];

  const goTo = (bookId: number, chapter: number, verses: number[] = []) => {
    setSelected(verses);
    scrollTarget.current = verses[0] ?? null;
    setLocation({ bookId, chapter });
  };

  const move = (step: 1 | -1) => {
    let bookId = location.bookId;
    let chapter = location.chapter + step;

    if (chapter < 1) {
      if (bookId === 1) return;
      bookId -= 1;
      chapter = getBibleBook(bookId)!.chapters;
    } else if (chapter > book.chapters) {
      if (bookId === 66) return;
      bookId += 1;
      chapter = 1;
    }
    goTo(bookId, chapter);
  };

  const toggleVerse = (verse: number) =>
    setSelected((list) =>
      list.includes(verse)
        ? list.filter((v) => v !== verse)
        : [...list, verse].sort((a, b) => a - b),
    );

  const handleSearch = (event: FormEvent) => {
    event.preventDefault();
    const passage = parseBibleReference(query);

    if (!passage) {
      setQueryError("예: 요 3:16, 시편 23, 롬 8:28-30");

      return;
    }
    setQueryError("");
    setQuery("");
    goTo(passage.book.id, passage.chapter, passage.verses);
  };

  const changeFont = (step: number) => {
    const next = Math.min(26, Math.max(14, fontSize + step));

    setFontSize(next);
    setBibleFontSize(next);
  };

  const passage: BiblePassage = {
    book,
    chapter: location.chapter,
    verses: selected.filter((v) => v <= verseList.length),
  };
  const isFirst = location.bookId === 1 && location.chapter === 1;
  const isLast = location.bookId === 66 && location.chapter === book.chapters;

  return (
    <div className="flex flex-col gap-3">
      {/* 책 · 장 고르기 */}
      <div className="flex items-center gap-2">
        <Button
          isIconOnly
          aria-label="이전 장"
          isDisabled={isFirst}
          radius="full"
          size="sm"
          variant="flat"
          onPress={() => move(-1)}
        >
          <ChevronLeftIcon className="size-4" />
        </Button>
        <button
          className="flex flex-1 items-center justify-center gap-1 rounded-full bg-gray-100 py-1.5 text-base font-bold text-gray-800 dark:bg-slate-800 dark:text-gray-50"
          type="button"
          onClick={() => setPickerOpen(true)}
        >
          {book.name} {location.chapter}
          {book.id === 19 ? "편" : "장"}
          <ChevronDownIcon className="size-4" />
        </button>
        <Button
          isIconOnly
          aria-label="다음 장"
          isDisabled={isLast}
          radius="full"
          size="sm"
          variant="flat"
          onPress={() => move(1)}
        >
          <ChevronRightIcon className="size-4" />
        </Button>
      </div>

      {/* 장절 찾기 · 글자 크기 */}
      <div className="flex items-start gap-2">
        <form className="flex-1" onSubmit={handleSearch}>
          <Input
            aria-label="장절 찾기"
            errorMessage={queryError}
            isInvalid={Boolean(queryError)}
            placeholder="장절 찾기 (예: 요 3:16)"
            size="sm"
            startContent={
              <MagnifyingGlassIcon className="size-4 text-gray-400" />
            }
            value={query}
            onValueChange={(v) => {
              setQuery(v);
              setQueryError("");
            }}
          />
        </form>
        <div className="flex shrink-0 overflow-hidden rounded-xl bg-gray-100 dark:bg-slate-800">
          <button
            aria-label="글자 작게"
            className="px-3 py-2 text-xs text-gray-600 dark:text-gray-300"
            type="button"
            onClick={() => changeFont(-1)}
          >
            가-
          </button>
          <button
            aria-label="글자 크게"
            className="px-3 py-2 text-base text-gray-600 dark:text-gray-300"
            type="button"
            onClick={() => changeFont(1)}
          >
            가+
          </button>
        </div>
      </div>

      {/* 본문 */}
      {loading && verseList.length === 0 ? (
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      ) : error ? (
        <p className="py-20 text-center text-sm text-danger">{error}</p>
      ) : (
        <ol
          ref={listRef}
          className={clsx(
            "flex flex-col gap-0.5 transition-opacity",
            loading && "opacity-50",
          )}
          style={{ fontSize }}
        >
          {verseList.map((text, i) => {
            const verse = i + 1;
            const empty = isPlaceholder(text);
            const active = selected.includes(verse);

            return (
              <li key={verse} data-verse={verse}>
                <button
                  className={clsx(
                    "flex w-full gap-2 rounded-lg px-2 py-1 text-left leading-relaxed transition-colors",
                    active
                      ? "bg-amber-100 dark:bg-amber-900/40"
                      : "hover:bg-gray-50 dark:hover:bg-slate-900",
                    empty && "cursor-default",
                  )}
                  disabled={empty}
                  type="button"
                  onClick={() => toggleVerse(verse)}
                >
                  <span className="mt-[0.3em] w-6 shrink-0 text-right text-[0.7em] font-bold text-[#005197] dark:text-blue-300">
                    {verse}
                  </span>
                  <span
                    className={
                      empty
                        ? "text-gray-400"
                        : "text-gray-800 dark:text-gray-100"
                    }
                  >
                    {text}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      )}

      {!loading && !error && !inline && (
        <div className="flex justify-between pb-4 pt-2">
          <Button
            isDisabled={isFirst}
            radius="full"
            size="sm"
            startContent={<ChevronLeftIcon className="size-4" />}
            variant="light"
            onPress={() => move(-1)}
          >
            이전 장
          </Button>
          <Button
            endContent={<ChevronRightIcon className="size-4" />}
            isDisabled={isLast}
            radius="full"
            size="sm"
            variant="light"
            onPress={() => move(1)}
          >
            다음 장
          </Button>
        </div>
      )}

      {/* 구절을 고르면 나타나는 버튼 줄 */}
      {passage.verses.length > 0 && (
        <div
          className={clsx(
            "z-30 flex flex-wrap items-center gap-2 rounded-2xl border bg-white p-3 shadow-lg dark:border-slate-700 dark:bg-slate-900",
            inline
              ? "sticky bottom-0"
              : "fixed inset-x-4 bottom-[calc(env(safe-area-inset-bottom)+4.8rem)] mx-auto max-w-md md:max-w-xl lg:bottom-6 lg:left-60",
          )}
        >
          <span className="mr-auto text-sm font-semibold text-gray-700 dark:text-gray-200">
            {book.short} {location.chapter}:{formatVerseRange(passage.verses)}
          </span>
          {renderActions(passage, () => setSelected([]))}
        </div>
      )}

      <BookChapterPicker
        bookId={location.bookId}
        chapter={location.chapter}
        isOpen={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={(bookId, chapter) => {
          setPickerOpen(false);
          goTo(bookId, chapter);
        }}
      />
    </div>
  );
}
