/**
 * 필기 노트 API
 *
 * Supabase 가 연결되어 있으면 notes / note_shares 테이블(supabase/notes.sql)에 저장하고,
 * 없으면 이 기기의 localStorage 에만 저장하는 체험 모드로 동작한다.
 *
 * 필기는 획(stroke) 목록을 JSON 으로 저장한다. 좌표는 페이지 크기(NOTE_PAGE_WIDTH × NOTE_PAGE_HEIGHT)
 * 기준 정수라서 화면 크기가 달라도 똑같이 그려진다.
 */

import {
  SUPABASE_URL,
  getAuthHeaders,
  getSession,
  isSupabaseConnected,
  requireLogin,
} from "@/apis/supabaseAuth";

export const NOTE_PAGE_WIDTH = 1000;
export const NOTE_PAGE_HEIGHT = 1414; // A4 비율

export type NoteTool = "pen" | "highlighter";
export type NoteBackground = "blank" | "lined" | "grid" | "dot";
export type NoteShareScope = "private" | "members" | "department" | "all";

export type NoteStroke = {
  /** 도구 */
  t: NoteTool;
  /** 색 (#rrggbb) */
  c: string;
  /** 굵기 (페이지 좌표 기준) */
  w: number;
  /** [x, y, 필압(0~100), x, y, 필압, ...] */
  p: number[];
};

export type NotePage = { strokes: NoteStroke[] };

export type NoteSummary = {
  id: string;
  ownerId: string;
  ownerName: string;
  title: string;
  background: NoteBackground;
  pageCount: number;
  thumbnail: string;
  shareScope: NoteShareScope;
  shareDepartmentId: string;
  updatedAt: string;
};

export type Note = NoteSummary & {
  pages: NotePage[];
  /** share_scope = members 일 때 공유한 회원 id */
  sharedMemberIds: string[];
};

export type ShareMember = { id: string; name: string; departmentId: string };

export const isNoteConnected = isSupabaseConnected;

const LOCAL_KEY = "chuncheon-notes";
const SUMMARY_COLUMNS =
  "id,owner_id,owner_name,title,background,page_count,thumbnail,share_scope,share_department_id,updated_at";

type NoteRow = {
  id: string;
  owner_id: string;
  owner_name: string;
  title: string;
  background: NoteBackground;
  page_count: number;
  thumbnail: string | null;
  share_scope: NoteShareScope;
  share_department_id: string | null;
  updated_at: string;
  pages?: NotePage[];
};

const toSummary = (row: NoteRow): NoteSummary => ({
  id: row.id,
  ownerId: row.owner_id,
  ownerName: row.owner_name,
  title: row.title,
  background: row.background,
  pageCount: row.page_count,
  thumbnail: row.thumbnail ?? "",
  shareScope: row.share_scope,
  shareDepartmentId: row.share_department_id ?? "",
  updatedAt: row.updated_at,
});

export const getMyUserId = () =>
  isNoteConnected ? (getSession()?.userId ?? "") : "local";

// ───────────── 체험 모드 (localStorage) ─────────────

const readLocal = (): Note[] => {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(LOCAL_KEY) ?? "[]");
  } catch {
    return [];
  }
};

const writeLocal = (noteList: Note[]) => {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(noteList));
  } catch {
    throw new Error("이 기기의 저장 공간이 가득 찼어요.");
  }
};

const stripPages = ({ pages: _p, sharedMemberIds: _s, ...rest }: Note) => rest;

// ───────────── 공통 ─────────────

const request = async (path: string, init: RequestInit = {}) => {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: await getAuthHeaders({
      "Content-Type": "application/json",
      ...(init.headers as Record<string, string>),
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    const text = await response.text();

    if (text.includes("notes") && response.status === 404) {
      throw new Error(
        "노트 테이블이 아직 없어요. supabase/notes.sql 을 실행해 주세요.",
      );
    }
    throw new Error("노트를 처리하지 못했어요. 잠시 후 다시 시도해 주세요.");
  }

  return response;
};

const sortByUpdated = <T extends { updatedAt: string }>(list: T[]) =>
  [...list].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );

/** 내가 만든 노트 */
export const fetchMyNoteListApi = async (): Promise<NoteSummary[]> => {
  if (!isNoteConnected) return sortByUpdated(readLocal().map(stripPages));
  const userId = getSession()?.userId;

  if (!userId) return [];
  const response = await request(
    `notes?select=${SUMMARY_COLUMNS}&owner_id=eq.${userId}&order=updated_at.desc`,
  );

  return ((await response.json()) as NoteRow[]).map(toSummary);
};

/** 다른 사람이 나(또는 내 부서, 모두)에게 공유한 노트 */
export const fetchSharedNoteListApi = async (): Promise<NoteSummary[]> => {
  if (!isNoteConnected) return [];
  const userId = getSession()?.userId;

  if (!userId) return [];
  // 읽을 수 있는 노트만 돌아오도록 DB 정책이 걸러 준다.
  const response = await request(
    `notes?select=${SUMMARY_COLUMNS}&owner_id=neq.${userId}&share_scope=neq.private&order=updated_at.desc&limit=200`,
  );

  return ((await response.json()) as NoteRow[]).map(toSummary);
};

export const fetchNoteApi = async (id: string): Promise<Note | null> => {
  if (!isNoteConnected) {
    return readLocal().find((note) => note.id === id) ?? null;
  }
  const response = await request(
    `notes?select=${SUMMARY_COLUMNS},pages&id=eq.${encodeURIComponent(id)}`,
  );
  const [row] = (await response.json()) as NoteRow[];

  if (!row) return null;
  const note: Note = {
    ...toSummary(row),
    pages: row.pages?.length ? row.pages : [{ strokes: [] }],
    sharedMemberIds: [],
  };

  if (note.ownerId === getSession()?.userId && note.shareScope === "members") {
    const shares = await request(
      `note_shares?select=member_id&note_id=eq.${encodeURIComponent(id)}`,
    );

    note.sharedMemberIds = (
      (await shares.json()) as { member_id: string }[]
    ).map((share) => share.member_id);
  }

  return note;
};

export const createNoteApi = async ({
  title,
  background,
}: {
  title: string;
  background: NoteBackground;
}): Promise<string> => {
  const cleanTitle = title.trim().slice(0, 60) || "제목 없는 노트";

  if (!isNoteConnected) {
    const note: Note = {
      id: `local-${Date.now()}`,
      ownerId: "local",
      ownerName: "나",
      title: cleanTitle,
      background,
      pageCount: 1,
      thumbnail: "",
      shareScope: "private",
      shareDepartmentId: "",
      updatedAt: new Date().toISOString(),
      pages: [{ strokes: [] }],
      sharedMemberIds: [],
    };

    writeLocal([note, ...readLocal()]);

    return note.id;
  }
  await requireLogin();
  const response = await request("notes?select=id", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({
      title: cleanTitle,
      background,
      owner_name: (getSession()?.name ?? "").slice(0, 20),
      pages: [{ strokes: [] }],
    }),
  });
  const [row] = (await response.json()) as { id: string }[];

  return row.id;
};

/** 필기 내용 저장 (자동 저장에서 부른다) */
export const saveNoteContentApi = async (
  id: string,
  {
    title,
    background,
    pages,
    thumbnail,
  }: {
    title: string;
    background: NoteBackground;
    pages: NotePage[];
    thumbnail: string;
  },
) => {
  const cleanTitle = title.trim().slice(0, 60) || "제목 없는 노트";

  if (!isNoteConnected) {
    writeLocal(
      readLocal().map((note) =>
        note.id === id
          ? {
              ...note,
              title: cleanTitle,
              background,
              pages,
              pageCount: pages.length,
              thumbnail,
              updatedAt: new Date().toISOString(),
            }
          : note,
      ),
    );

    return;
  }
  await request(`notes?id=eq.${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify({
      title: cleanTitle,
      background,
      pages,
      page_count: pages.length,
      thumbnail: thumbnail || null,
    }),
  });
};

export const saveNoteShareApi = async (
  id: string,
  {
    scope,
    departmentId,
    memberIds,
  }: { scope: NoteShareScope; departmentId: string; memberIds: string[] },
) => {
  if (!isNoteConnected) {
    writeLocal(
      readLocal().map((note) =>
        note.id === id
          ? {
              ...note,
              shareScope: scope,
              shareDepartmentId: departmentId,
              sharedMemberIds: memberIds,
            }
          : note,
      ),
    );

    return;
  }
  const noteId = encodeURIComponent(id);

  await request(`notes?id=eq.${noteId}`, {
    method: "PATCH",
    body: JSON.stringify({
      share_scope: scope,
      share_department_id: scope === "department" ? departmentId || null : null,
    }),
  });
  // 회원 공유 목록은 지우고 다시 넣는다.
  await request(`note_shares?note_id=eq.${noteId}`, { method: "DELETE" });
  if (scope === "members" && memberIds.length) {
    await request("note_shares", {
      method: "POST",
      body: JSON.stringify(
        memberIds.map((memberId) => ({ note_id: id, member_id: memberId })),
      ),
    });
  }
};

export const deleteNoteApi = async (id: string) => {
  if (!isNoteConnected) {
    writeLocal(readLocal().filter((note) => note.id !== id));

    return;
  }
  await request(`notes?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" });
};

/** 공유할 회원 목록 (이름·부서만) */
export const fetchShareMemberListApi = async (): Promise<ShareMember[]> => {
  if (!isNoteConnected) return [];
  const response = await request("rpc/note_share_members", {
    method: "POST",
    body: "{}",
  });

  return (
    (await response.json()) as {
      id: string;
      name: string;
      department_id: string | null;
    }[]
  ).map((row) => ({
    id: row.id,
    name: row.name,
    departmentId: row.department_id ?? "",
  }));
};

export const getNoteUpdatedLabel = (iso: string) => {
  const date = new Date(iso);
  const diff = Date.now() - date.getTime();

  if (diff < 60_000) return "방금";
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}분 전`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}시간 전`;

  return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, "0")}.${String(date.getDate()).padStart(2, "0")}`;
};
