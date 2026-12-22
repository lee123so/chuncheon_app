/**
 * 출석 API (회원용)
 *
 * 관리자가 /admin/attendance 에서 "출석 받을 모임"을 열면,
 * 회원은 그날(한국 시간) 출석 탭에서 스스로 출석 체크를 한다.
 * 테이블은 supabase/admin.sql 의 attendance_sessions / attendance_records.
 *
 * Supabase 가 연결되지 않았으면 샘플 기록을 보여 주는 체험 모드로 동작한다.
 */

import { getAuthHeaders } from "@/apis/supabaseAuth";
import { attendanceRecords } from "@/data/sample";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const isAttendanceConnected = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export type AttendanceSession = {
  id: string;
  title: string;
  sessionDate: string;
  isOpen: boolean;
  /** QR 로만 출석 받는 모임이면 '출석 체크하기' 버튼을 숨긴다. */
  qrOnly: boolean;
};

export type MyAttendanceRecord = {
  sessionId: string;
  date: string;
  title: string;
  attended: boolean;
};

export type MyAttendance = {
  /** 오늘 열린 모임 (없으면 null) */
  todaySession: AttendanceSession | null;
  isTodayChecked: boolean;
  recordList: MyAttendanceRecord[];
  isSample: boolean;
  isLoggedIn: boolean;
};

type SessionRow = {
  id: string;
  title: string;
  session_date: string;
  is_open: boolean;
  qr_only?: boolean;
};

export const getTodayKey = () =>
  new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });

/** 로그인 토큰(JWT)에서 회원 id 를 꺼낸다. */
const getUserIdFromHeaders = (headers: Record<string, string>) => {
  const token = (headers.Authorization ?? "").replace("Bearer ", "");

  if (!token || token === SUPABASE_ANON_KEY) return "";
  try {
    const payload = JSON.parse(
      atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")),
    );

    return payload.role === "authenticated" ? String(payload.sub ?? "") : "";
  } catch {
    return "";
  }
};

/** 가입한 날짜(한국 시간, YYYY-MM-DD). 알 수 없으면 "" */
const getJoinedDateKey = async (response: Response) => {
  if (!response.ok) return "";
  const [row] = (await response.json()) as { created_at: string }[];

  return row
    ? new Date(row.created_at).toLocaleDateString("sv-SE", {
        timeZone: "Asia/Seoul",
      })
    : "";
};

const SAMPLE: MyAttendance = {
  todaySession: {
    id: "sample",
    title: "수요 말씀",
    sessionDate: "",
    isOpen: true,
    qrOnly: false,
  },
  isTodayChecked: false,
  recordList: attendanceRecords.map((record) => ({
    sessionId: `${record.date}-${record.title}`,
    ...record,
  })),
  isSample: true,
  isLoggedIn: false,
};

export const fetchMyAttendanceApi = async (): Promise<MyAttendance> => {
  if (!isAttendanceConnected) return SAMPLE;

  const headers = await getAuthHeaders();
  const userId = getUserIdFromHeaders(headers);

  if (!userId) {
    return {
      todaySession: null,
      isTodayChecked: false,
      recordList: [],
      isSample: false,
      isLoggedIn: false,
    };
  }

  const [sessionResponse, recordResponse, profileResponse] = await Promise.all([
    fetch(
      `${SUPABASE_URL}/rest/v1/attendance_sessions?select=*&session_date=lte.${getTodayKey()}&order=session_date.desc,created_at.desc&limit=30`,
      { headers, cache: "no-store" },
    ),
    fetch(
      `${SUPABASE_URL}/rest/v1/attendance_records?select=session_id&member_id=eq.${userId}`,
      { headers, cache: "no-store" },
    ),
    fetch(
      `${SUPABASE_URL}/rest/v1/member_profiles?select=created_at&id=eq.${userId}`,
      { headers, cache: "no-store" },
    ),
  ]);

  if (!sessionResponse.ok || !recordResponse.ok) {
    throw new Error("출석 기록을 불러오지 못했어요.");
  }

  const sessionList: SessionRow[] = await sessionResponse.json();
  const attendedIdSet = new Set(
    ((await recordResponse.json()) as { session_id: string }[]).map(
      (row) => row.session_id,
    ),
  );
  const joinedDate = await getJoinedDateKey(profileResponse);
  // 가입한 날까지의 모임은 결석으로 세지 않는다. (출석한 모임은 날짜와 상관없이 센다)
  const mySessionList = sessionList.filter(
    (row) => row.session_date > joinedDate || attendedIdSet.has(row.id),
  );
  const today = getTodayKey();
  const todayRow = sessionList.find(
    (row) => row.session_date === today && row.is_open,
  );

  return {
    todaySession: todayRow
      ? {
          id: todayRow.id,
          title: todayRow.title,
          sessionDate: todayRow.session_date,
          isOpen: todayRow.is_open,
          qrOnly: Boolean(todayRow.qr_only),
        }
      : null,
    isTodayChecked: todayRow ? attendedIdSet.has(todayRow.id) : false,
    recordList: mySessionList.map((row) => ({
      sessionId: row.id,
      date: row.session_date,
      title: row.title,
      attended: attendedIdSet.has(row.id),
    })),
    isSample: false,
    isLoggedIn: true,
  };
};

export const checkInApi = async (sessionId: string) => {
  if (!isAttendanceConnected) return;

  const headers = await getAuthHeaders();
  const response = await fetch(`${SUPABASE_URL}/rest/v1/attendance_records`, {
    method: "POST",
    headers: {
      ...headers,
      "Content-Type": "application/json",
      Prefer: "resolution=ignore-duplicates",
    },
    body: JSON.stringify({ session_id: sessionId, method: "self" }),
  });

  if (!response.ok) {
    throw new Error("출석 체크를 하지 못했어요. 출석이 마감되었을 수 있어요.");
  }
};

/** 출석률(%) — 가입한 뒤 열린 모임 중 출석한 비율. 모임이 없으면 null */
export const getAttendanceRate = (recordList: MyAttendanceRecord[]) => {
  if (recordList.length === 0) return null;
  const attendedCount = recordList.filter((record) => record.attended).length;

  return Math.round((attendedCount / recordList.length) * 100);
};

/* ── QR 출석 ─────────────────────────────────────────── */

/** QR 에 담는 주소: https://앱주소/attendance/check?t=코드 */
export const QR_CHECK_PATH = "/attendance/check";

export const buildQrCheckUrl = (origin: string, token: string) =>
  `${origin}${QR_CHECK_PATH}?t=${encodeURIComponent(token)}`;

/** 스캔한 글자에서 출석 코드를 꺼낸다. 우리 앱의 출석 QR 이 아니면 "" */
export const parseQrToken = (text: string) => {
  try {
    const url = new URL(text.trim());

    if (!url.pathname.endsWith(QR_CHECK_PATH)) return "";

    return url.searchParams.get("t") ?? "";
  } catch {
    return /^[0-9a-f]{32}$/.test(text.trim()) ? text.trim() : "";
  }
};

export type QrCheckInResult = {
  title: string;
  sessionDate: string;
  already: boolean;
};

const getRpcErrorText = async (response: Response) => {
  if (response.status === 401)
    return "로그인이 풀렸어요. 다시 로그인해 주세요.";
  try {
    const body = await response.json();
    const raw = String(body.message ?? "");

    if (/does not exist|schema cache|Could not find the function/i.test(raw)) {
      return "QR 출석이 아직 준비되지 않았어요. 관리자에게 알려 주세요. (attendance_qr.sql)";
    }
    if (raw) return raw;
  } catch {
    // JSON 이 아니면 기본 문구
  }

  return "QR 로 출석하지 못했어요.";
};

export const checkInWithQrApi = async (
  token: string,
): Promise<QrCheckInResult> => {
  if (!isAttendanceConnected) {
    return { title: "수요 말씀", sessionDate: getTodayKey(), already: false };
  }

  const headers = await getAuthHeaders();
  const response = await fetch(
    `${SUPABASE_URL}/rest/v1/rpc/attendance_qr_check_in`,
    {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ p_token: token }),
      cache: "no-store",
    },
  );

  if (!response.ok) throw new Error(await getRpcErrorText(response));

  const row = (await response.json()) as {
    title: string;
    session_date: string;
    already: boolean;
  };

  return {
    title: row.title,
    sessionDate: row.session_date,
    already: row.already,
  };
};
