/**
 * 필기 노트 그리기 도구 모음 (캔버스)
 * 모든 좌표는 페이지 좌표(NOTE_PAGE_WIDTH × NOTE_PAGE_HEIGHT) 기준이고,
 * 호출하는 쪽에서 ctx 에 배율(scale)을 미리 걸어 둔다.
 */

import {
  NOTE_PAGE_HEIGHT,
  NOTE_PAGE_WIDTH,
  NoteBackground,
  NotePage,
  NoteStroke,
} from "@/apis/noteApi";

export const HIGHLIGHTER_ALPHA = 0.35;

export const BACKGROUND_LABEL: Record<NoteBackground, string> = {
  blank: "무지",
  lined: "줄",
  grid: "모눈",
  dot: "점",
};

export const drawBackground = (
  ctx: CanvasRenderingContext2D,
  background: NoteBackground,
) => {
  ctx.save();
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, NOTE_PAGE_WIDTH, NOTE_PAGE_HEIGHT);

  if (background === "lined") {
    ctx.strokeStyle = "#cfdcec";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let y = 120; y < NOTE_PAGE_HEIGHT - 40; y += 44) {
      ctx.moveTo(40, y);
      ctx.lineTo(NOTE_PAGE_WIDTH - 40, y);
    }
    ctx.stroke();
    ctx.strokeStyle = "#f3b6b6";
    ctx.beginPath();
    ctx.moveTo(110, 40);
    ctx.lineTo(110, NOTE_PAGE_HEIGHT - 40);
    ctx.stroke();
  } else if (background === "grid") {
    ctx.strokeStyle = "#e0e7f1";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let x = 40; x <= NOTE_PAGE_WIDTH - 40; x += 40) {
      ctx.moveTo(x, 40);
      ctx.lineTo(x, NOTE_PAGE_HEIGHT - 54);
    }
    for (let y = 40; y <= NOTE_PAGE_HEIGHT - 40; y += 40) {
      ctx.moveTo(40, y);
      ctx.lineTo(NOTE_PAGE_WIDTH - 40, y);
    }
    ctx.stroke();
  } else if (background === "dot") {
    ctx.fillStyle = "#b9c6d6";
    for (let x = 50; x < NOTE_PAGE_WIDTH - 20; x += 40) {
      for (let y = 50; y < NOTE_PAGE_HEIGHT - 20; y += 40) {
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
};

/** 필압(0~100)에 따른 펜 굵기 */
const penWidth = (w: number, pressure: number) =>
  w * (0.35 + (Math.min(100, Math.max(0, pressure)) / 100) * 1.1);

/**
 * 획 하나 그리기.
 * from 을 주면 그 점부터 이어서만 그린다 (쓰는 중에 조금씩 그릴 때).
 */
export const drawStroke = (
  ctx: CanvasRenderingContext2D,
  stroke: NoteStroke,
  from = 0,
) => {
  const p = stroke.p;
  const count = p.length / 3;

  if (count === 0) return;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = stroke.c;
  ctx.fillStyle = stroke.c;

  if (stroke.t === "highlighter") {
    // 형광펜은 한 번에 그려야 겹친 곳이 진해지지 않는다.
    ctx.globalAlpha = HIGHLIGHTER_ALPHA;
    ctx.lineCap = "butt";
    ctx.lineWidth = stroke.w;
    ctx.beginPath();
    ctx.moveTo(p[0], p[1]);
    if (count === 1) ctx.lineTo(p[0] + 0.1, p[1]);
    for (let i = 1; i < count - 1; i++) {
      const mx = (p[i * 3] + p[(i + 1) * 3]) / 2;
      const my = (p[i * 3 + 1] + p[(i + 1) * 3 + 1]) / 2;

      ctx.quadraticCurveTo(p[i * 3], p[i * 3 + 1], mx, my);
    }
    if (count > 1) ctx.lineTo(p[(count - 1) * 3], p[(count - 1) * 3 + 1]);
    ctx.stroke();
    ctx.restore();

    return;
  }

  if (count === 1) {
    ctx.beginPath();
    ctx.arc(p[0], p[1], penWidth(stroke.w, p[2]) / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    return;
  }

  // 펜: 점 사이마다 필압에 맞는 굵기로, 중간점을 잇는 곡선으로 그린다.
  const start = Math.max(1, from);

  for (let i = start; i < count; i++) {
    const x0 = p[(i - 1) * 3];
    const y0 = p[(i - 1) * 3 + 1];
    const x1 = p[i * 3];
    const y1 = p[i * 3 + 1];
    const prevMidX = i === 1 ? x0 : (p[(i - 2) * 3] + x0) / 2;
    const prevMidY = i === 1 ? y0 : (p[(i - 2) * 3 + 1] + y0) / 2;
    const midX = i === count - 1 ? x1 : (x0 + x1) / 2;
    const midY = i === count - 1 ? y1 : (y0 + y1) / 2;

    ctx.lineWidth = penWidth(stroke.w, (p[(i - 1) * 3 + 2] + p[i * 3 + 2]) / 2);
    ctx.beginPath();
    ctx.moveTo(prevMidX, prevMidY);
    ctx.quadraticCurveTo(x0, y0, midX, midY);
    ctx.stroke();
  }
  ctx.restore();
};

export const renderPage = (
  ctx: CanvasRenderingContext2D,
  page: NotePage,
  background: NoteBackground,
  scale: number,
) => {
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  drawBackground(ctx, background);
  page.strokes.forEach((stroke) => drawStroke(ctx, stroke));
};

/** 목록에 보여 줄 첫 페이지 미리보기 (작은 JPEG) */
export const makeThumbnail = (
  page: NotePage,
  background: NoteBackground,
): string => {
  if (typeof document === "undefined") return "";
  const canvas = document.createElement("canvas");
  const scale = 240 / NOTE_PAGE_WIDTH;

  canvas.width = 240;
  canvas.height = Math.round(NOTE_PAGE_HEIGHT * scale);
  const ctx = canvas.getContext("2d");

  if (!ctx) return "";
  renderPage(ctx, page, background, scale);

  return canvas.toDataURL("image/jpeg", 0.7);
};

/** 점(x, y)에서 반지름 r 안에 닿는 획인지 (지우개) */
export const strokeHitTest = (
  stroke: NoteStroke,
  x: number,
  y: number,
  r: number,
) => {
  const p = stroke.p;
  const reach = r + stroke.w / 2;
  const reach2 = reach * reach;

  for (let i = 0; i < p.length / 3; i++) {
    const ax = p[i * 3];
    const ay = p[i * 3 + 1];

    if (i === 0) {
      if ((ax - x) ** 2 + (ay - y) ** 2 <= reach2) return true;
      continue;
    }
    // 선분과 점 사이 거리
    const bx = p[(i - 1) * 3];
    const by = p[(i - 1) * 3 + 1];
    const dx = ax - bx;
    const dy = ay - by;
    const len2 = dx * dx + dy * dy;
    const t =
      len2 === 0
        ? 0
        : Math.max(0, Math.min(1, ((x - bx) * dx + (y - by) * dy) / len2));
    const cx = bx + t * dx;
    const cy = by + t * dy;

    if ((cx - x) ** 2 + (cy - y) ** 2 <= reach2) return true;
  }

  return false;
};
