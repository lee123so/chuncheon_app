"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";

import {
  NOTE_PAGE_HEIGHT,
  NOTE_PAGE_WIDTH,
  NoteBackground,
  NotePage,
  NoteStroke,
  NoteTool,
} from "@/apis/noteApi";
import {
  drawStroke,
  renderPage,
  strokeHitTest,
} from "@/components/notes/noteRender";

export type EditorTool = NoteTool | "eraser";

export type PenSetting = {
  tool: EditorTool;
  color: string;
  width: number;
  /** 손가락으로도 그릴지. 끄면 손가락은 화면 넘기기만 한다 (펜슬 전용) */
  fingerDraw: boolean;
};

type Props = {
  page: NotePage;
  pageIndex: number;
  background: NoteBackground;
  editable: boolean;
  setting?: PenSetting;
  onStrokeAdd?: (pageIndex: number, stroke: NoteStroke) => void;
  onErase?: (
    pageIndex: number,
    gestureId: number,
    hitList: NoteStroke[],
  ) => void;
  onPenDetected?: () => void;
};

const ERASER_RADIUS = 14;
let gestureSeed = 0;

function NotePageCanvas({
  page,
  pageIndex,
  background,
  editable,
  setting,
  onStrokeAdd,
  onErase,
  onPenDetected,
}: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const baseRef = useRef<HTMLCanvasElement>(null);
  const liveRef = useRef<HTMLCanvasElement>(null);
  const [cssWidth, setCssWidth] = useState(0);

  // 지금 그리는 중인 획 정보
  const drawingRef = useRef<{
    pointerId: number;
    stroke: NoteStroke | null;
    gestureId: number;
  } | null>(null);
  const scrollRef = useRef<{ pointerId: number; y: number } | null>(null);
  const touchCountRef = useRef(0);
  const frameRef = useRef(0);
  const pageRef = useRef(page);

  pageRef.current = page;

  // 화면 폭에 맞춰 캔버스 크기 맞추기
  useEffect(() => {
    const element = wrapRef.current;

    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      setCssWidth(Math.round(entry.contentRect.width));
    });

    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  const getScale = () => cssWidth / NOTE_PAGE_WIDTH;
  const getDpr = () =>
    typeof window === "undefined"
      ? 1
      : Math.min(window.devicePixelRatio || 1, 3);

  // 저장된 획 다시 그리기
  useEffect(() => {
    const canvas = baseRef.current;
    const live = liveRef.current;

    if (!canvas || !live || !cssWidth) return;
    const dpr = getDpr();
    const width = Math.round(cssWidth * dpr);
    const height = Math.round(
      ((cssWidth * NOTE_PAGE_HEIGHT) / NOTE_PAGE_WIDTH) * dpr,
    );

    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      live.width = width;
      live.height = height;
    }
    const ctx = canvas.getContext("2d");

    if (ctx) renderPage(ctx, page, background, getScale() * dpr);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, background, cssWidth]);

  const clearLive = () => {
    const live = liveRef.current;
    const ctx = live?.getContext("2d");

    if (!live || !ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, live.width, live.height);
  };

  const paintLive = useCallback(() => {
    frameRef.current = 0;
    const stroke = drawingRef.current?.stroke;
    const ctx = liveRef.current?.getContext("2d");

    if (!ctx) return;
    clearLive();
    if (!stroke) return;
    const s = getScale() * getDpr();

    ctx.setTransform(s, 0, 0, s, 0, 0);
    drawStroke(ctx, stroke);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cssWidth]);

  const toPagePoint = (event: { clientX: number; clientY: number }) => {
    const rect = baseRef.current!.getBoundingClientRect();
    const scale = rect.width / NOTE_PAGE_WIDTH;

    return {
      x: Math.round((event.clientX - rect.left) / scale),
      y: Math.round((event.clientY - rect.top) / scale),
    };
  };

  const findHits = (x: number, y: number, hit: Set<NoteStroke>) => {
    pageRef.current.strokes.forEach((stroke) => {
      if (strokeHitTest(stroke, x, y, ERASER_RADIUS)) hit.add(stroke);
    });
  };

  const eraseAt = (
    pointList: { x: number; y: number }[],
    gestureId: number,
  ) => {
    const hit = new Set<NoteStroke>();

    pointList.forEach(({ x, y }) => findHits(x, y, hit));
    if (hit.size) onErase?.(pageIndex, gestureId, Array.from(hit));
  };

  const addPoints = (event: React.PointerEvent) => {
    const drawing = drawingRef.current;

    if (!drawing) return;
    const native = event.nativeEvent as PointerEvent;
    const eventList =
      typeof native.getCoalescedEvents === "function"
        ? native.getCoalescedEvents()
        : [];
    const list = eventList.length ? eventList : [native];

    if (!drawing.stroke) {
      eraseAt(list.map(toPagePoint), drawing.gestureId);

      return;
    }
    for (const e of list) {
      const { x, y } = toPagePoint(e);
      const p = drawing.stroke.p;
      const lastX = p[p.length - 3];
      const lastY = p[p.length - 2];

      if ((x - lastX) ** 2 + (y - lastY) ** 2 < 4) continue;
      const pressure =
        e.pointerType === "pen" && e.pressure > 0
          ? Math.round(e.pressure * 100)
          : 50;

      p.push(x, y, pressure);
    }
    if (drawing.stroke && !frameRef.current) {
      frameRef.current = requestAnimationFrame(paintLive);
    }
  };

  const finishStroke = () => {
    const drawing = drawingRef.current;

    drawingRef.current = null;
    if (frameRef.current) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = 0;
    }
    if (drawing?.stroke) {
      // 바탕 캔버스에 먼저 그려 두면 깜빡이지 않는다.
      const ctx = baseRef.current?.getContext("2d");

      if (ctx) {
        const s = getScale() * getDpr();

        ctx.setTransform(s, 0, 0, s, 0, 0);
        drawStroke(ctx, drawing.stroke);
      }
      onStrokeAdd?.(pageIndex, drawing.stroke);
    }
    clearLive();
  };

  const cancelStroke = () => {
    drawingRef.current = null;
    clearLive();
  };

  const handlePointerDown = (event: React.PointerEvent) => {
    if (!editable || !setting) return;
    if (event.pointerType === "touch") touchCountRef.current += 1;
    if (event.pointerType === "pen") onPenDetected?.();

    const isFinger = event.pointerType === "touch";

    // 손가락 두 개면 그리던 것을 취소하고 화면 넘기기로
    if (isFinger && touchCountRef.current > 1) {
      if (drawingRef.current?.stroke) cancelStroke();
      drawingRef.current = null;

      return;
    }
    if (isFinger && !setting.fingerDraw) {
      scrollRef.current = { pointerId: event.pointerId, y: event.clientY };

      return;
    }
    if (drawingRef.current) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;

    event.preventDefault();
    (event.target as HTMLElement).setPointerCapture?.(event.pointerId);
    const { x, y } = toPagePoint(event);
    const gestureId = ++gestureSeed;

    if (setting.tool === "eraser") {
      drawingRef.current = {
        pointerId: event.pointerId,
        stroke: null,
        gestureId,
      };
      eraseAt([{ x, y }], gestureId);

      return;
    }
    const pressure =
      event.pointerType === "pen" && event.pressure > 0
        ? Math.round(event.pressure * 100)
        : 50;

    drawingRef.current = {
      pointerId: event.pointerId,
      gestureId,
      stroke: {
        t: setting.tool,
        c: setting.color,
        w: setting.width,
        p: [x, y, pressure],
      },
    };
    frameRef.current = requestAnimationFrame(paintLive);
  };

  const handlePointerMove = (event: React.PointerEvent) => {
    const scroll = scrollRef.current;

    if (scroll && scroll.pointerId === event.pointerId) {
      window.scrollBy(0, scroll.y - event.clientY);
      scroll.y = event.clientY;

      return;
    }
    if (drawingRef.current?.pointerId !== event.pointerId) return;
    event.preventDefault();
    addPoints(event);
  };

  const handlePointerUp = (event: React.PointerEvent) => {
    if (event.pointerType === "touch") {
      touchCountRef.current = Math.max(0, touchCountRef.current - 1);
    }
    if (scrollRef.current?.pointerId === event.pointerId) {
      scrollRef.current = null;

      return;
    }
    if (drawingRef.current?.pointerId !== event.pointerId) return;
    if (event.type === "pointercancel") cancelStroke();
    else finishStroke();
  };

  const height = (cssWidth * NOTE_PAGE_HEIGHT) / NOTE_PAGE_WIDTH;

  return (
    <div
      ref={wrapRef}
      className="relative w-full select-none overflow-hidden rounded-md bg-white shadow-md ring-1 ring-black/5"
      style={{
        aspectRatio: `${NOTE_PAGE_WIDTH} / ${NOTE_PAGE_HEIGHT}`,
        WebkitTouchCallout: "none",
        WebkitUserSelect: "none",
      }}
    >
      <canvas
        ref={baseRef}
        className="absolute inset-0"
        style={{ width: cssWidth, height }}
      />
      <canvas
        ref={liveRef}
        className="absolute inset-0"
        style={{
          width: cssWidth,
          height,
          touchAction: editable ? "none" : "auto",
          cursor: editable
            ? setting?.tool === "eraser"
              ? "cell"
              : "crosshair"
            : "default",
        }}
        onContextMenu={(event) => editable && event.preventDefault()}
        onPointerCancel={handlePointerUp}
        onPointerDown={handlePointerDown}
        onPointerLeave={(event) => {
          if (event.pointerType === "mouse") handlePointerUp(event);
        }}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      />
    </div>
  );
}

export default memo(NotePageCanvas);
