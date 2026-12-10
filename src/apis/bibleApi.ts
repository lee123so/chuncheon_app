/**
 * 개역한글 성경 본문 불러오기
 *
 * 외부 API 를 부르지 않고, 앱에 함께 들어 있는 책별 JSON(public/bible/krv/{번호}.json)을
 * 필요할 때 한 권씩 내려받는다. 한 번 받은 책은 메모리에 두고 다시 쓰며,
 * 서비스 워커가 파일을 캐시하므로 한 번 읽은 책은 인터넷이 없어도 열린다.
 *
 * JSON 형태: string[][]  → [장 번호 - 1][절 번호 - 1] = 본문
 */

import { BIBLE_BOOKS, BibleBook, getBibleBook } from "@/data/bibleBooks";

export type BibleChapter = string[];

export type BiblePassage = {
  book: BibleBook;
  chapter: number;
  /** 1부터 시작하는 절 번호 (오름차순) */
  verses: number[];
};

const cache = new Map<number, Promise<BibleChapter[]>>();

/** 책 한 권 전체(장 목록)를 불러온다. */
export const loadBibleBook = (bookId: number): Promise<BibleChapter[]> => {
  let promise = cache.get(bookId);

  if (!promise) {
    promise = fetch(`/bible/krv/${bookId}.json`).then((response) => {
      if (!response.ok) throw new Error("성경 본문을 불러오지 못했어요.");

      return response.json() as Promise<BibleChapter[]>;
    });
    promise.catch(() => cache.delete(bookId));
    cache.set(bookId, promise);
  }

  return promise;
};

export const loadBibleChapter = async (bookId: number, chapter: number) =>
  (await loadBibleBook(bookId))[chapter - 1] ?? [];

/** 절 번호 목록을 "16-18, 20" 처럼 줄여 쓴다. */
export const formatVerseRange = (verses: number[]) => {
  const sorted = verses
    .filter((v, i) => verses.indexOf(v) === i)
    .sort((a, b) => a - b);
  const parts: string[] = [];

  for (let i = 0; i < sorted.length; i++) {
    const start = sorted[i];

    while (i + 1 < sorted.length && sorted[i + 1] === sorted[i] + 1) i++;
    parts.push(start === sorted[i] ? `${start}` : `${start}-${sorted[i]}`);
  }

  return parts.join(", ");
};

/** "요한복음 3:16-18" */
export const formatPassageReference = ({
  book,
  chapter,
  verses,
}: BiblePassage) =>
  verses.length
    ? `${book.name} ${chapter}:${formatVerseRange(verses)}`
    : `${book.name} ${chapter}장`;

/** 본문 + 출처를 한 덩어리 글로 만든다 (복사 · 만나에 담기). */
export const passageToText = async (passage: BiblePassage) => {
  const chapter = await loadBibleChapter(passage.book.id, passage.chapter);
  const sorted = [...passage.verses].sort((a, b) => a - b);
  const body =
    sorted.length === 1
      ? chapter[sorted[0] - 1]
      : sorted.map((v) => `${v} ${chapter[v - 1] ?? ""}`).join("\n");

  return `${formatPassageReference(passage)} (개역한글)\n${body}`;
};

// 장절 찾기 -----------------------------------------------------------------

const normalize = (text: string) => text.replace(/\s+/g, "");

/** "요", "요한", "요한복음", "고전" 등에서 책을 찾는다. */
export const findBibleBook = (query: string): BibleBook | undefined => {
  const q = normalize(query);

  if (!q) return undefined;

  return (
    BIBLE_BOOKS.find((book) => book.short === q || book.name === q) ??
    BIBLE_BOOKS.find((book) => book.name.startsWith(q))
  );
};

/**
 * "요 3:16", "요한복음 3장 16-18절", "시편 23", "창1:1-3" 같은 글을 해석한다.
 * 절을 적지 않으면 verses 가 빈 배열(장 전체)이다.
 */
export const parseBibleReference = (text: string): BiblePassage | null => {
  const match = text
    .trim()
    .match(
      /^(.+?)\s*(\d+)\s*(?:장|편)?\s*(?:[:：.]\s*|\s+)?(\d+)?\s*(?:[-~]\s*(\d+))?\s*절?$/,
    );

  if (!match) return null;
  const book = findBibleBook(match[1]);
  const chapter = Number(match[2]);

  if (!book || chapter < 1 || chapter > book.chapters) return null;

  const from = match[3] ? Number(match[3]) : 0;
  const to = match[4] ? Number(match[4]) : from;
  const verses: number[] = [];

  for (let v = from; v > 0 && v <= Math.max(from, to); v++) verses.push(v);

  return { book, chapter, verses };
};

// 마지막으로 읽은 곳 · 만나로 넘기기 -------------------------------------------

const LAST_READ_KEY = "chuncheon-bible-last-read";
const MANNA_DRAFT_KEY = "chuncheon-bible-to-manna";
const FONT_SIZE_KEY = "chuncheon-bible-font-size";

export type BibleLocation = { bookId: number; chapter: number };

export const getLastReadLocation = (): BibleLocation => {
  try {
    const saved = JSON.parse(localStorage.getItem(LAST_READ_KEY) ?? "null");
    const book = getBibleBook(Number(saved?.bookId));

    if (book && saved.chapter >= 1 && saved.chapter <= book.chapters) {
      return { bookId: book.id, chapter: Number(saved.chapter) };
    }
  } catch {
    // 저장된 값이 없거나 깨졌으면 창세기 1장
  }

  return { bookId: 1, chapter: 1 };
};

export const setLastReadLocation = (location: BibleLocation) => {
  localStorage.setItem(LAST_READ_KEY, JSON.stringify(location));
};

export const getBibleFontSize = () => {
  const size = Number(localStorage.getItem(FONT_SIZE_KEY));

  return size >= 14 && size <= 26 ? size : 17;
};

export const setBibleFontSize = (size: number) => {
  localStorage.setItem(FONT_SIZE_KEY, String(size));
};

/** 성경 읽기 화면에서 고른 구절을 만나 쓰기 화면으로 넘긴다. */
export const setMannaVerseDraft = (text: string) => {
  sessionStorage.setItem(MANNA_DRAFT_KEY, text);
};

/** 넘겨받은 구절을 꺼낸다 (한 번 꺼내면 지워진다). */
export const takeMannaVerseDraft = () => {
  const text = sessionStorage.getItem(MANNA_DRAFT_KEY);

  sessionStorage.removeItem(MANNA_DRAFT_KEY);

  return text;
};
