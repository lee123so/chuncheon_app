// 백엔드 연결 전까지 화면에 보여 줄 샘플 데이터입니다.

export type ScheduleItem = {
  date: string; // YYYY-MM-DD
  time: string;
  title: string;
  place: string;
  category: "예배" | "교제" | "봉사" | "모임";
};

export const scheduleList: ScheduleItem[] = [
  { date: "2026-12-13", time: "14:00", title: "토요교제", place: "청년회실", category: "교제" },
  { date: "2026-12-14", time: "11:00", title: "주일예배", place: "본당", category: "예배" },
  { date: "2026-12-17", time: "19:30", title: "수요예배", place: "본당", category: "예배" },
  { date: "2026-12-20", time: "10:00", title: "성탄 준비 봉사", place: "교육관", category: "봉사" },
  { date: "2026-12-21", time: "11:00", title: "주일예배", place: "본당", category: "예배" },
  { date: "2026-12-24", time: "19:00", title: "성탄 전야 행사", place: "본당", category: "모임" },
];

export type AttendanceRecord = {
  date: string;
  title: string;
  attended: boolean;
};

export const attendanceRecords: AttendanceRecord[] = [
  { date: "2026-12-07", title: "주일예배", attended: true },
  { date: "2026-12-06", title: "토요교제", attended: true },
  { date: "2026-12-03", title: "수요예배", attended: false },
  { date: "2026-11-30", title: "주일예배", attended: true },
  { date: "2026-11-29", title: "토요교제", attended: true },
  { date: "2026-11-26", title: "수요예배", attended: true },
];

export const todayMeditation = {
  date: "2026-12-09",
  title: "빛으로 오신 예수",
  reference: "요한복음 1:9-14",
  verse:
    "참 빛 곧 세상에 와서 각 사람에게 비추는 빛이 있었나니 그는 세상에 계셨으며 세상은 그로 말미암아 지은 바 되었으되 세상이 그를 알지 못하였고",
  summary:
    "말씀이 육신이 되어 우리 가운데 거하셨습니다. 오늘 하루, 내 안에 오신 빛을 따라 걸어가요.",
};

export const recentMeditations = [
  { date: "2026-12-08", title: "태초에 말씀이 계시니라", reference: "요한복음 1:1-8" },
  { date: "2026-12-07", title: "믿음의 주요 온전하게 하시는 이", reference: "히브리서 12:1-3" },
  { date: "2026-12-06", title: "쉬지 말고 기도하라", reference: "데살로니가전서 5:16-18" },
];

export const profile = {
  name: "이희수",
  title: "형제",
  department: "사랑부",
  joinedAt: "2023-03",
  stats: { attendanceRate: 83, meditationCount: 15, rank: 1 },
};
