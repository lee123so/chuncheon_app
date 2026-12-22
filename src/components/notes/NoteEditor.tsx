"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import {
  ArrowUturnLeftIcon,
  ArrowUturnRightIcon,
  BookOpenIcon,
  ChevronLeftIcon,
  DocumentPlusIcon,
  ShareIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";

import {
  Note,
  NoteBackground,
  NotePage,
  NoteStroke,
  saveNoteContentApi,
  saveNoteShareApi,
} from "@/apis/noteApi";
import NotePageCanvas, {
  EditorTool,
  PenSetting,
} from "@/components/notes/NotePageCanvas";
import NoteBiblePanel from "@/components/notes/NoteBiblePanel";
import NoteShareModal, { ShareValue } from "@/components/notes/NoteShareModal";
import { BACKGROUND_LABEL, makeThumbnail } from "@/components/notes/noteRender";

const PEN_COLOR_LIST = [
  "#1f2937",
  "#2563eb",
  "#dc2626",
  "#16a34a",
  "#7c3aed",
  "#ea580c",
];
const HIGHLIGHT_COLOR_LIST = [
  "#facc15",
  "#4ade80",
  "#f472b6",
  "#60a5fa",
  "#fb923c",
];
const PEN_WIDTH_LIST = [3, 5, 9];
const HIGHLIGHT_WIDTH_LIST = [18, 28, 40];
const MAX_PAGES = 200;
const BIBLE_OPEN_KEY = "chuncheon-note-bible-open";

type HistoryItem =
  | { kind: "add"; page: number; index: number; stroke: NoteStroke }
  | {
      kind: "erase";
      page: number;
      gestureId: number;
      steps: { index: number; stroke: NoteStroke }[][];
    };

type SaveState = "saved" | "dirty" | "saving" | "error";

const SAVE_LABEL: Record<SaveState, string> = {
  saved: "저장됨",
  dirty: "저장 대기",
  saving: "저장 중…",
  error: "저장 실패 · 다시 시도",
};

const removeIndices = (strokes: NoteStroke[], indices: number[]) => {
  const set = new Set(indices);

  return strokes.filter((_, index) => !set.has(index));
};

export default function NoteEditor({ note }: { note: Note }) {
  const router = useRouter();
  const [title, setTitle] = useState(note.title);
  const [background, setBackground] = useState<NoteBackground>(note.background);
  const [pages, setPages] = useState<NotePage[]>(note.pages);
  const [share, setShare] = useState<ShareValue>({
    scope: note.shareScope,
    departmentId: note.shareDepartmentId,
    memberIds: note.sharedMemberIds,
  });
  const [tool, setTool] = useState<EditorTool>("pen");
  const [penColor, setPenColor] = useState(PEN_COLOR_LIST[0]);
  const [penWidth, setPenWidth] = useState(PEN_WIDTH_LIST[1]);
  const [highlightColor, setHighlightColor] = useState(HIGHLIGHT_COLOR_LIST[0]);
  const [highlightWidth, setHighlightWidth] = useState(HIGHLIGHT_WIDTH_LIST[1]);
  const [fingerDraw, setFingerDraw] = useState(true);
  const undoRef = useRef<HistoryItem[]>([]);
  const redoRef = useRef<HistoryItem[]>([]);
  const [history, setHistory] = useState({ canUndo: false, canRedo: false });
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [isBackgroundOpen, setIsBackgroundOpen] = useState(false);

  const [isBibleOpen, setIsBibleOpen] = useState(false);
  const [isBibleExpanded, setIsBibleExpanded] = useState(false);
  const [isWide, setIsWide] = useState(false);
  const [toolbarHeight, setToolbarHeight] = useState(0);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const pagesRef = useRef<NotePage[]>(note.pages);
  const latestRef = useRef({ title, background, pages });
  const penSeenRef = useRef(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout>>();
  const savingRef = useRef<Promise<void> | null>(null);
  const dirtyRef = useRef(false);

  latestRef.current = { title, background, pages };

  const syncHistory = () =>
    setHistory({
      canUndo: undoRef.current.length > 0,
      canRedo: redoRef.current.length > 0,
    });

  // ───── 성경 나란히 보기 ─────
  // 넓은 화면(아이패드 가로 · PC)은 옆에, 좁은 화면(아이패드 세로 · 휴대폰)은 아래에 띄운다.
  useEffect(() => {
    const query = window.matchMedia("(min-width: 900px)");
    const sync = () => setIsWide(query.matches);

    sync();
    setIsBibleOpen(localStorage.getItem(BIBLE_OPEN_KEY) === "1");
    query.addEventListener("change", sync);

    return () => query.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const element = toolbarRef.current;

    if (!element) return;
    const observer = new ResizeObserver(() =>
      setToolbarHeight(element.offsetHeight),
    );

    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  const toggleBible = (open: boolean) => {
    setIsBibleOpen(open);
    localStorage.setItem(BIBLE_OPEN_KEY, open ? "1" : "0");
  };

  // ───── 저장 ─────
  const save = useCallback(async () => {
    if (savingRef.current) await savingRef.current;
    if (!dirtyRef.current) return;
    dirtyRef.current = false;
    setSaveState("saving");
    const { title: t, background: b, pages: p } = latestRef.current;
    const job = saveNoteContentApi(note.id, {
      title: t,
      background: b,
      pages: p,
      thumbnail: makeThumbnail(p[0], b),
    })
      .then(() => setSaveState(dirtyRef.current ? "dirty" : "saved"))
      .catch(() => {
        dirtyRef.current = true;
        setSaveState("error");
      });

    savingRef.current = job;
    await job;
    savingRef.current = null;
  }, [note.id]);

  const markDirty = useCallback(() => {
    dirtyRef.current = true;
    setSaveState("dirty");
    clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(save, 1500);
  }, [save]);

  useEffect(() => {
    const handleHide = () => {
      if (document.visibilityState === "hidden") save();
    };
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!dirtyRef.current && !savingRef.current) return;
      save();
      event.preventDefault();
    };

    document.addEventListener("visibilitychange", handleHide);
    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      document.removeEventListener("visibilitychange", handleHide);
      window.removeEventListener("beforeunload", handleBeforeUnload);
      clearTimeout(saveTimerRef.current);
      save();
    };
  }, [save]);

  const handleBack = async () => {
    clearTimeout(saveTimerRef.current);
    await save();
    router.push("/notes");
  };

  // ───── 필기 ─────
  // 필기 내용은 ref 를 기준으로 바꾸고 화면(state)에 반영한다. (빠르게 여러 번 바뀌어도 꼬이지 않게)
  const commitPages = useCallback(
    (next: NotePage[]) => {
      pagesRef.current = next;
      setPages(next);
      markDirty();
    },
    [markDirty],
  );

  const handleStrokeAdd = useCallback(
    (pageIndex: number, stroke: NoteStroke) => {
      const next = [...pagesRef.current];

      if (!next[pageIndex]) return;
      const index = next[pageIndex].strokes.length;

      next[pageIndex] = { strokes: [...next[pageIndex].strokes, stroke] };
      undoRef.current = [
        ...undoRef.current.slice(-199),
        { kind: "add", page: pageIndex, index, stroke },
      ];
      redoRef.current = [];
      syncHistory();
      commitPages(next);
    },
    [commitPages],
  );

  const handleErase = useCallback(
    (pageIndex: number, gestureId: number, hitList: NoteStroke[]) => {
      const current = pagesRef.current[pageIndex]?.strokes;

      if (!current) return;
      const indices = hitList
        .map((stroke) => current.indexOf(stroke))
        .filter((index) => index >= 0);

      if (!indices.length) return;
      const step = indices.map((index) => ({ index, stroke: current[index] }));
      const next = [...pagesRef.current];

      next[pageIndex] = { strokes: removeIndices(current, indices) };
      const stack = undoRef.current;
      const last = stack[stack.length - 1];

      // 한 번 문지른 동안 지운 것은 실행 취소 한 번으로 되돌린다.
      undoRef.current =
        last?.kind === "erase" && last.gestureId === gestureId
          ? [...stack.slice(0, -1), { ...last, steps: [...last.steps, step] }]
          : [
              ...stack.slice(-199),
              { kind: "erase", page: pageIndex, gestureId, steps: [step] },
            ];
      redoRef.current = [];
      syncHistory();
      commitPages(next);
    },
    [commitPages],
  );

  const applyUndo = (item: HistoryItem, list: NotePage[]) => {
    const next = [...list];
    const strokes = [...next[item.page].strokes];

    if (item.kind === "add") {
      strokes.splice(item.index, 1);
    } else {
      [...item.steps].reverse().forEach((step) => {
        [...step]
          .sort((a, b) => a.index - b.index)
          .forEach(({ index, stroke }) => strokes.splice(index, 0, stroke));
      });
    }
    next[item.page] = { strokes };

    return next;
  };

  const applyRedo = (item: HistoryItem, list: NotePage[]) => {
    const next = [...list];
    let strokes = [...next[item.page].strokes];

    if (item.kind === "add") {
      strokes.splice(item.index, 0, item.stroke);
    } else {
      item.steps.forEach((step) => {
        strokes = removeIndices(
          strokes,
          step.map(({ index }) => index),
        );
      });
    }
    next[item.page] = { strokes };

    return next;
  };

  const handleUndo = () => {
    const item = undoRef.current[undoRef.current.length - 1];

    if (!item || !pagesRef.current[item.page]) return;
    undoRef.current = undoRef.current.slice(0, -1);
    redoRef.current = [...redoRef.current, item];
    syncHistory();
    commitPages(applyUndo(item, pagesRef.current));
  };

  const handleRedo = () => {
    const item = redoRef.current[redoRef.current.length - 1];

    if (!item || !pagesRef.current[item.page]) return;
    redoRef.current = redoRef.current.slice(0, -1);
    undoRef.current = [...undoRef.current, item];
    syncHistory();
    commitPages(applyRedo(item, pagesRef.current));
  };

  // 키보드 단축키 (아이패드 키보드 · PC)
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;

      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA") return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) handleRedo();
        else handleUndo();
      }
    };

    window.addEventListener("keydown", handleKey);

    return () => window.removeEventListener("keydown", handleKey);
  });

  // 펜슬을 처음 쓰면 손가락은 화면 넘기기로 바꾼다 (손바닥이 닿아도 안 그려지게).
  const handlePenDetected = useCallback(() => {
    if (penSeenRef.current) return;
    penSeenRef.current = true;
    setFingerDraw(false);
  }, []);

  // ───── 페이지 ─────
  const addPage = () => {
    if (pagesRef.current.length >= MAX_PAGES) return;
    commitPages([...pagesRef.current, { strokes: [] }]);
    setTimeout(() => {
      window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
    }, 50);
  };

  const deletePage = (pageIndex: number) => {
    if (pages.length <= 1) return;
    if (!window.confirm(`${pageIndex + 1}쪽을 지울까요? 되돌릴 수 없어요.`))
      return;
    commitPages(pagesRef.current.filter((_, index) => index !== pageIndex));
    // 페이지 번호가 바뀌므로 실행 취소 기록은 비운다.
    undoRef.current = [];
    redoRef.current = [];
    syncHistory();
  };

  const handleShareSave = async (value: ShareValue) => {
    await saveNoteShareApi(note.id, value);
    setShare(value);
  };

  const setting: PenSetting = {
    tool,
    color: tool === "highlighter" ? highlightColor : penColor,
    width: tool === "highlighter" ? highlightWidth : penWidth,
    fingerDraw,
  };
  const colorList =
    tool === "highlighter" ? HIGHLIGHT_COLOR_LIST : PEN_COLOR_LIST;
  const widthList =
    tool === "highlighter" ? HIGHLIGHT_WIDTH_LIST : PEN_WIDTH_LIST;
  const shareLabel =
    share.scope === "private"
      ? "공유"
      : share.scope === "all"
        ? "전체 공유"
        : share.scope === "department"
          ? "부서 공유"
          : `${share.memberIds.length}명 공유`;

  return (
    <div className="pb-10">
      {/* 위쪽: 제목 · 저장 상태 · 공유 */}
      <header className="flex items-center gap-2 py-2">
        <button
          aria-label="뒤로"
          className="-ml-1 p-1"
          type="button"
          onClick={handleBack}
        >
          <ChevronLeftIcon className="size-5" />
        </button>
        <input
          aria-label="노트 제목"
          className="min-w-0 flex-1 bg-transparent text-lg font-bold text-[#005197] outline-none dark:text-blue-300"
          maxLength={60}
          value={title}
          onBlur={() => !title.trim() && setTitle("제목 없는 노트")}
          onChange={(event) => {
            setTitle(event.target.value);
            markDirty();
          }}
        />
        <button
          className={clsx(
            "shrink-0 text-[11px]",
            saveState === "error" ? "text-color_error" : "text-default-400",
          )}
          type="button"
          onClick={() => {
            dirtyRef.current = true;
            save();
          }}
        >
          {SAVE_LABEL[saveState]}
        </button>
        <button
          className={clsx(
            "flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold",
            share.scope === "private"
              ? "bg-default-100 text-default-700"
              : "bg-blue-500 text-white",
          )}
          type="button"
          onClick={() => setIsShareOpen(true)}
        >
          <ShareIcon className="size-4" />
          {shareLabel}
        </button>
      </header>

      {/* 도구 모음 (스크롤해도 위에 붙어 있음) */}
      <div
        ref={toolbarRef}
        className="sticky top-0 z-30 -mx-4 border-b border-default-100 bg-white/95 px-4 py-2 backdrop-blur dark:border-slate-800 dark:bg-black/90 md:-mx-8 md:px-8 lg:-mx-10 lg:px-10"
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <div className="flex rounded-full bg-default-100 p-0.5">
            {(
              [
                ["pen", "펜"],
                ["highlighter", "형광펜"],
                ["eraser", "지우개"],
              ] as [EditorTool, string][]
            ).map(([value, label]) => (
              <button
                key={value}
                className={clsx(
                  "rounded-full px-3 py-1.5 text-xs font-semibold",
                  tool === value
                    ? "bg-white text-blue-600 shadow dark:bg-slate-700 dark:text-blue-300"
                    : "text-default-500",
                )}
                type="button"
                onClick={() => setTool(value)}
              >
                {label}
              </button>
            ))}
          </div>

          {tool !== "eraser" && (
            <>
              <div className="flex items-center gap-1.5">
                {colorList.map((color) => {
                  const selected =
                    (tool === "highlighter" ? highlightColor : penColor) ===
                    color;

                  return (
                    <button
                      key={color}
                      aria-label={`색 ${color}`}
                      className={clsx(
                        "size-6 rounded-full ring-offset-2 ring-offset-white dark:ring-offset-black",
                        selected
                          ? "ring-2 ring-blue-500"
                          : "ring-1 ring-black/10",
                      )}
                      style={{ backgroundColor: color }}
                      type="button"
                      onClick={() =>
                        tool === "highlighter"
                          ? setHighlightColor(color)
                          : setPenColor(color)
                      }
                    />
                  );
                })}
              </div>
              <div className="flex items-center gap-1">
                {widthList.map((width, index) => {
                  const selected =
                    (tool === "highlighter" ? highlightWidth : penWidth) ===
                    width;

                  return (
                    <button
                      key={width}
                      aria-label={`굵기 ${index + 1}`}
                      className={clsx(
                        "flex size-7 items-center justify-center rounded-full",
                        selected ? "bg-blue-100 dark:bg-blue-900/40" : "",
                      )}
                      type="button"
                      onClick={() =>
                        tool === "highlighter"
                          ? setHighlightWidth(width)
                          : setPenWidth(width)
                      }
                    >
                      <span
                        className="rounded-full bg-default-600"
                        style={{ width: 4 + index * 4, height: 4 + index * 4 }}
                      />
                    </button>
                  );
                })}
              </div>
            </>
          )}
          {tool === "eraser" && (
            <span className="text-xs text-default-400">
              문지르면 닿은 획이 지워져요
            </span>
          )}

          <div className="ml-auto flex items-center gap-1">
            <button
              className={clsx(
                "mr-1 flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-semibold",
                isBibleOpen
                  ? "bg-[#005197] text-white"
                  : "bg-default-100 text-default-600",
              )}
              type="button"
              onClick={() => toggleBible(!isBibleOpen)}
            >
              <BookOpenIcon className="size-4" />
              성경
            </button>
            <button
              aria-label="실행 취소"
              className="rounded-full p-1.5 disabled:opacity-30"
              disabled={!history.canUndo}
              type="button"
              onClick={handleUndo}
            >
              <ArrowUturnLeftIcon className="size-5" />
            </button>
            <button
              aria-label="다시 실행"
              className="rounded-full p-1.5 disabled:opacity-30"
              disabled={!history.canRedo}
              type="button"
              onClick={handleRedo}
            >
              <ArrowUturnRightIcon className="size-5" />
            </button>
          </div>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
          <button
            className={clsx(
              "rounded-full px-2.5 py-1",
              fingerDraw
                ? "bg-default-100 text-default-600"
                : "bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-200",
            )}
            type="button"
            onClick={() => setFingerDraw((prev) => !prev)}
          >
            {fingerDraw ? "✋ 손가락으로 쓰기" : "✏️ 펜슬로만 쓰기"}
          </button>
          <div className="relative">
            <button
              className="rounded-full bg-default-100 px-2.5 py-1 text-default-600"
              type="button"
              onClick={() => setIsBackgroundOpen((prev) => !prev)}
            >
              속지: {BACKGROUND_LABEL[background]}
            </button>
            {isBackgroundOpen && (
              <div className="absolute left-0 top-8 z-40 flex gap-1 rounded-xl bg-white p-1 shadow-lg ring-1 ring-black/5 dark:bg-slate-800">
                {(Object.keys(BACKGROUND_LABEL) as NoteBackground[]).map(
                  (value) => (
                    <button
                      key={value}
                      className={clsx(
                        "rounded-lg px-3 py-1.5",
                        background === value ? "bg-blue-500 text-white" : "",
                      )}
                      type="button"
                      onClick={() => {
                        setBackground(value);
                        setIsBackgroundOpen(false);
                        markDirty();
                      }}
                    >
                      {BACKGROUND_LABEL[value]}
                    </button>
                  ),
                )}
              </div>
            )}
          </div>
          <span className="text-default-400">{pages.length}쪽</span>
        </div>
      </div>

      <div
        className={clsx(
          "mt-4 flex items-start gap-4",
          isBibleOpen &&
            !isWide &&
            (isBibleExpanded ? "pb-[70dvh]" : "pb-[45dvh]"),
        )}
      >
        {/* 페이지들 */}
        <div className="mx-auto flex min-w-0 max-w-3xl flex-1 flex-col gap-6">
          {pages.map((page, index) => (
            <div key={index}>
              <NotePageCanvas
                editable
                background={background}
                page={page}
                pageIndex={index}
                setting={setting}
                onErase={handleErase}
                onPenDetected={handlePenDetected}
                onStrokeAdd={handleStrokeAdd}
              />
              <div className="mt-1 flex items-center justify-between px-1 text-xs text-default-400">
                <span>
                  {index + 1} / {pages.length}
                </span>
                {pages.length > 1 && (
                  <button
                    className="flex items-center gap-1 hover:text-color_error"
                    type="button"
                    onClick={() => deletePage(index)}
                  >
                    <TrashIcon className="size-3.5" />쪽 지우기
                  </button>
                )}
              </div>
            </div>
          ))}
          {pages.length < MAX_PAGES && (
            <button
              className="flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-default-200 py-6 text-sm text-default-500"
              type="button"
              onClick={addPage}
            >
              <DocumentPlusIcon className="size-5" />새 쪽 추가
            </button>
          )}
        </div>
        {isBibleOpen && (
          <NoteBiblePanel
            expanded={isBibleExpanded}
            mode={isWide ? "side" : "bottom"}
            stickyTop={toolbarHeight}
            onClose={() => toggleBible(false)}
            onToggleExpanded={() => setIsBibleExpanded((prev) => !prev)}
          />
        )}
      </div>

      <NoteShareModal
        initial={share}
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        onSave={handleShareSave}
      />
    </div>
  );
}
