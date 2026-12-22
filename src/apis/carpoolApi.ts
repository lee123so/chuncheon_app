import { getAuthHeaders } from "@/apis/supabaseAuth";
/**
 * 차량편성(카풀) API
 *
 * 관리자가 회원가입 때 받은 "차량 유무 · 몇인승" 정보를 보고 차량을 짜면,
 * 게시된 편성표를 모든 회원이 차량편성 화면에서 본다.
 *
 * NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY 가 설정되어 있으면
 * Supabase 의 carpool_plans 테이블에 저장하고(supabase/carpool.sql),
 * 없으면 이 기기의 localStorage 에만 저장하는 체험 모드로 동작한다.
 */

export type CarpoolMember = {
  id: string;
  name: string;
  hasCar: boolean;
  carSeats: number | null;
};

export type CarpoolCar = {
  driverId: string;
  driverName: string;
  /** 운전자를 포함한 좌석 수 */
  seats: number;
  passengerList: { id: string; name: string }[];
};

export type CarpoolPlan = {
  id: string;
  title: string;
  /** YYYY-MM-DD */
  serviceDate: string;
  meetingPlace: string;
  memo: string;
  carList: CarpoolCar[];
  isPublished: boolean;
  updatedAt: string;
  /** 이 편성을 짠 출석 모임. 카풀은 그 모임에 출석한 사람으로만 짠다. */
  attendanceSessionId: string | null;
};

export type CarpoolPlanDraft = Omit<CarpoolPlan, "id" | "updatedAt"> & {
  id?: string;
};

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const TABLE_NAME = "carpool_plans";
const LOCAL_PLAN_KEY = "chuncheon-carpool-plans";
/** 회원가입 화면(체험 모드)이 가입자를 저장하는 곳 */
const LOCAL_MEMBER_KEY = "chuncheon-members";
const DEFAULT_SEATS = 5;

export const isCarpoolConnected = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

/** 가입자가 아직 없을 때 화면을 채워 보는 샘플 회원 */
export const SAMPLE_MEMBER_LIST: CarpoolMember[] = [
  { id: "sample-1", name: "김요한", hasCar: true, carSeats: 5 },
  { id: "sample-2", name: "이사라", hasCar: true, carSeats: 7 },
  { id: "sample-3", name: "박다윗", hasCar: true, carSeats: 4 },
  { id: "sample-4", name: "최마리아", hasCar: false, carSeats: null },
  { id: "sample-5", name: "정바울", hasCar: false, carSeats: null },
  { id: "sample-6", name: "한룻", hasCar: false, carSeats: null },
  { id: "sample-7", name: "윤베드로", hasCar: false, carSeats: null },
  { id: "sample-8", name: "강에스더", hasCar: false, carSeats: null },
  { id: "sample-9", name: "조디모데", hasCar: false, carSeats: null },
  { id: "sample-10", name: "임한나", hasCar: false, carSeats: null },
  { id: "sample-11", name: "오야곱", hasCar: false, carSeats: null },
];

type PlanRow = {
  id: string;
  title: string;
  service_date: string;
  attendance_session_id?: string | null;
  meeting_place: string | null;
  memo: string | null;
  car_list: CarpoolCar[];
  is_published: boolean;
  updated_at: string;
};

type MemberRow = {
  id: string;
  name: string;
  has_car: boolean;
  car_seats: number | null;
};

/** 로그인한 사람이면 그 토큰으로(만료되면 자동 갱신), 아니면 익명 키로 요청한다. */
const getHeaders = (extra: Record<string, string> = {}) =>
  getAuthHeaders(extra);

const toPlan = (row: PlanRow): CarpoolPlan => ({
  id: String(row.id),
  title: row.title,
  serviceDate: row.service_date,
  attendanceSessionId: row.attendance_session_id ?? null,
  meetingPlace: row.meeting_place ?? "",
  memo: row.memo ?? "",
  carList: row.car_list ?? [],
  isPublished: row.is_published,
  updatedAt: row.updated_at,
});

const getLocalPlanList = (): CarpoolPlan[] => {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(LOCAL_PLAN_KEY) ?? "[]");
  } catch {
    return [];
  }
};

const setLocalPlanList = (planList: CarpoolPlan[]) => {
  localStorage.setItem(LOCAL_PLAN_KEY, JSON.stringify(planList));
};

const getSortedPlanList = (planList: CarpoolPlan[]) =>
  [...planList].sort((a, b) => b.serviceDate.localeCompare(a.serviceDate));

/** 체험 모드: 이 기기에서 가입한 회원 (비밀번호 등은 빼고 차량 정보만) */
const getLocalMemberList = (): CarpoolMember[] => {
  if (typeof window === "undefined") return [];
  try {
    const rawList: Record<string, unknown>[] = JSON.parse(
      localStorage.getItem(LOCAL_MEMBER_KEY) ?? "[]",
    );

    return rawList.map((raw) => ({
      id: String(raw.email ?? raw.name),
      name: String(raw.name ?? "이름 없음"),
      hasCar: Boolean(raw.hasCar),
      carSeats: typeof raw.carSeats === "number" ? raw.carSeats : null,
    }));
  } catch {
    return [];
  }
};

/** 차량 배정에 쓸 회원 명단 (이름 · 차량 유무 · 몇인승만) */
export const fetchCarpoolMemberListApi = async (): Promise<{
  memberList: CarpoolMember[];
  isSample: boolean;
}> => {
  if (!isCarpoolConnected) {
    const memberList = getLocalMemberList();

    return memberList.length
      ? { memberList, isSample: false }
      : { memberList: SAMPLE_MEMBER_LIST, isSample: true };
  }

  const response = await fetch(
    `${SUPABASE_URL}/rest/v1/rpc/carpool_member_list`,
    {
      method: "POST",
      headers: await getHeaders({ "Content-Type": "application/json" }),
      body: "{}",
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throw new Error(
      "회원 명단을 불러오지 못했어요. 로그인했는지 확인해 주세요.",
    );
  }

  const rowList: MemberRow[] = await response.json();

  return {
    memberList: rowList.map((row) => ({
      id: String(row.id),
      name: row.name,
      hasCar: row.has_car,
      carSeats: row.car_seats,
    })),
    isSample: false,
  };
};

/** 관리자용: 게시 전 초안까지 모두 */
export const fetchCarpoolPlanListApi = async (): Promise<CarpoolPlan[]> => {
  if (!isCarpoolConnected) return getSortedPlanList(getLocalPlanList());

  const response = await fetch(
    `${SUPABASE_URL}/rest/v1/${TABLE_NAME}?select=*&order=service_date.desc`,
    { headers: await getHeaders(), cache: "no-store" },
  );

  if (!response.ok) throw new Error("차량편성을 불러오지 못했어요.");

  const rowList: PlanRow[] = await response.json();

  return rowList.map(toPlan);
};

/** 회원용: 게시된 편성표만 */
export const fetchPublishedCarpoolPlanListApi = async (): Promise<
  CarpoolPlan[]
> => {
  if (!isCarpoolConnected) {
    return getSortedPlanList(getLocalPlanList()).filter(
      (plan) => plan.isPublished,
    );
  }

  const response = await fetch(
    `${SUPABASE_URL}/rest/v1/${TABLE_NAME}?select=*&is_published=eq.true&order=service_date.desc`,
    { headers: await getHeaders(), cache: "no-store" },
  );

  if (!response.ok) throw new Error("차량편성을 불러오지 못했어요.");

  const rowList: PlanRow[] = await response.json();

  return rowList.map(toPlan);
};

export const saveCarpoolPlanApi = async (
  draft: CarpoolPlanDraft,
): Promise<CarpoolPlan> => {
  if (!isCarpoolConnected) {
    const plan: CarpoolPlan = {
      ...draft,
      id: draft.id ?? crypto.randomUUID(),
      updatedAt: new Date().toISOString(),
    };
    const planList = getLocalPlanList().filter((item) => item.id !== plan.id);

    setLocalPlanList([plan, ...planList]);

    return plan;
  }

  const body = {
    title: draft.title,
    service_date: draft.serviceDate,
    attendance_session_id: draft.attendanceSessionId,
    meeting_place: draft.meetingPlace,
    memo: draft.memo,
    car_list: draft.carList,
    is_published: draft.isPublished,
    updated_at: new Date().toISOString(),
  };
  const url = draft.id
    ? `${SUPABASE_URL}/rest/v1/${TABLE_NAME}?id=eq.${encodeURIComponent(draft.id)}`
    : `${SUPABASE_URL}/rest/v1/${TABLE_NAME}`;

  const response = await fetch(url, {
    method: draft.id ? "PATCH" : "POST",
    headers: await getHeaders({
      "Content-Type": "application/json",
      Prefer: "return=representation",
    }),
    body: JSON.stringify(body),
  });

  if (!response.ok) throw new Error("차량편성을 저장하지 못했어요.");

  const rowList: PlanRow[] = await response.json();

  return toPlan(rowList[0]);
};

export const deleteCarpoolPlanApi = async (id: string) => {
  if (!isCarpoolConnected) {
    setLocalPlanList(getLocalPlanList().filter((plan) => plan.id !== id));

    return;
  }

  const response = await fetch(
    `${SUPABASE_URL}/rest/v1/${TABLE_NAME}?id=eq.${encodeURIComponent(id)}`,
    { method: "DELETE", headers: await getHeaders() },
  );

  if (!response.ok) throw new Error("차량편성을 지우지 못했어요.");
};

/** 운전자 좌석에서 본인 자리를 뺀 태울 수 있는 인원 */
export const getPassengerCapacity = (car: CarpoolCar) =>
  Math.max(0, car.seats - 1);

/** 차가 있는 회원으로 빈 차량 목록을 만든다. */
export const getEmptyCarList = (memberList: CarpoolMember[]): CarpoolCar[] =>
  memberList
    .filter((member) => member.hasCar)
    .map((member) => ({
      driverId: member.id,
      driverName: member.name,
      seats: member.carSeats ?? DEFAULT_SEATS,
      passengerList: [],
    }));

/**
 * 자동 배정: 남은 자리가 가장 많은 차부터 한 명씩 채운다.
 * 자리가 모자라면 태우지 못한 사람 목록을 함께 돌려준다.
 */
export const getAutoAssignedCarList = (
  carList: CarpoolCar[],
  riderList: { id: string; name: string }[],
) => {
  const nextCarList = carList.map((car) => ({
    ...car,
    passengerList: [] as CarpoolCar["passengerList"],
  }));
  const leftoverList: { id: string; name: string }[] = [];

  riderList.forEach((rider) => {
    const target = nextCarList
      .filter((car) => car.passengerList.length < getPassengerCapacity(car))
      .sort(
        (a, b) =>
          getPassengerCapacity(b) -
          b.passengerList.length -
          (getPassengerCapacity(a) - a.passengerList.length),
      )[0];

    if (!target) {
      leftoverList.push(rider);

      return;
    }
    target.passengerList.push(rider);
  });

  return { carList: nextCarList, leftoverList };
};

/* ── 출석 모임 (카풀은 출석한 사람으로만 짠다) ─────────────── */

export type CarpoolSession = {
  id: string;
  title: string;
  sessionDate: string;
  /** 출석한 회원 id */
  attendeeIdList: string[];
};

/** 최근 출석 모임과 각 모임의 출석자 (관리자만 볼 수 있다) */
export const fetchCarpoolSessionListApi = async (): Promise<
  CarpoolSession[]
> => {
  if (!isCarpoolConnected) return [];

  const response = await fetch(
    `${SUPABASE_URL}/rest/v1/attendance_sessions?select=id,title,session_date,attendance_records(member_id)&order=session_date.desc,created_at.desc&limit=20`,
    { headers: await getHeaders(), cache: "no-store" },
  );

  if (!response.ok) throw new Error("출석 모임을 불러오지 못했어요.");

  const rowList: {
    id: string;
    title: string;
    session_date: string;
    attendance_records: { member_id: string }[];
  }[] = await response.json();

  return rowList.map((row) => ({
    id: row.id,
    title: row.title,
    sessionDate: row.session_date,
    attendeeIdList: row.attendance_records.map((record) => record.member_id),
  }));
};
