// 백엔드 연결 전까지 화면에 보여 줄 샘플 데이터입니다.

export type ScheduleItem = {
  date: string; // YYYY-MM-DD
  time: string;
  title: string;
  place: string;
  category: "예배" | "교제" | "봉사" | "모임";
  /** 관리자가 적은 안내. 일정 탭에 그대로 보인다. */
  memo?: string;
};

export const scheduleList: ScheduleItem[] = [
  { date: "2026-12-12", time: "14:00", title: "토요교제", place: "청년회실", category: "교제" },
  { date: "2026-12-13", time: "11:00", title: "주일 말씀", place: "본당", category: "예배" },
  { date: "2026-12-16", time: "19:30", title: "수요 말씀", place: "본당", category: "예배" },
  { date: "2026-12-19", time: "10:00", title: "성탄 준비 봉사", place: "교육관", category: "봉사" },
  { date: "2026-12-20", time: "11:00", title: "주일 말씀", place: "본당", category: "예배" },
  { date: "2026-12-24", time: "19:00", title: "성탄 전야 행사", place: "본당", category: "모임" },
  { date: "2026-12-25", time: "11:00", title: "성탄 감사 말씀", place: "본당", category: "예배" },
  { date: "2026-12-27", time: "13:00", title: "청년회 정기 모임", place: "청년회실", category: "모임", memo: "새해 계획을 함께 나눠요. 필기도구를 가져와 주세요." },
  { date: "2026-12-31", time: "22:00", title: "송구영신 말씀", place: "본당", category: "예배" },
  { date: "2027-01-03", time: "11:00", title: "신년 주일 말씀", place: "본당", category: "예배" },
  { date: "2027-01-10", time: "14:00", title: "신년 교제 모임", place: "교육관", category: "교제" },
];

export type AttendanceRecord = {
  date: string;
  title: string;
  attended: boolean;
};

export const attendanceRecords: AttendanceRecord[] = [
  { date: "2026-12-06", title: "주일 말씀", attended: true },
  { date: "2026-12-05", title: "토요교제", attended: true },
  { date: "2026-12-02", title: "수요 말씀", attended: false },
  { date: "2026-11-29", title: "주일 말씀", attended: true },
  { date: "2026-11-28", title: "토요교제", attended: true },
  { date: "2026-11-25", title: "수요 말씀", attended: true },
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

export type NoticeCategory = "공지" | "행사" | "회비" | "봉사";

export type Notice = {
  id: string;
  title: string;
  content: string;
  category: NoticeCategory;
  author: string;
  isPinned: boolean;
  createdAt: string; // ISO
};

export const noticeList: Notice[] = [
  {
    id: "sample-1",
    title: "청년회 회비 안내",
    content:
      "청년회 회비 관련해서 공지 드립니다.\n\n청년회 회비는 직장인 15,000원, 비직장인 10,000원입니다.\n매달 첫째 주일까지 회계 담당에게 내 주세요.\n\n문의: 회계 담당",
    category: "회비",
    author: "회장단",
    isPinned: true,
    createdAt: "2026-12-07T10:00:00+09:00",
  },
  {
    id: "sample-2",
    title: "성탄 전야 행사 순서 및 준비 안내",
    content:
      "12월 24일(목) 저녁 7시 본당에서 성탄 전야 행사가 있어요.\n\n- 18:00 리허설\n- 19:00 찬양과 경배\n- 19:40 청년회 특송\n- 20:10 성탄 축하 나눔\n\n특송 연습은 12월 20일(주일) 말씀 후 교육관에서 진행합니다.",
    category: "행사",
    author: "회장단",
    isPinned: true,
    createdAt: "2026-12-05T21:00:00+09:00",
  },
  {
    id: "sample-3",
    title: "성탄 준비 봉사자 모집",
    content:
      "12월 19일(토) 오전 10시 교육관에서 성탄 장식과 선물 포장 봉사를 해요.\n참여할 수 있는 분은 단톡방 투표에 체크해 주세요. 점심 함께 먹어요!",
    category: "봉사",
    author: "봉사부",
    isPinned: false,
    createdAt: "2026-12-03T19:30:00+09:00",
  },
  {
    id: "sample-4",
    title: "송구영신 말씀 후 떡국 나눔",
    content:
      "12월 31일 송구영신 말씀 후 청년회실에서 떡국을 함께 나눠요.\n늦은 시간이니 귀가 방법을 미리 챙겨 주세요.",
    category: "행사",
    author: "교제부",
    isPinned: false,
    createdAt: "2026-12-01T09:00:00+09:00",
  },
  {
    id: "sample-5",
    title: "만나 묵상 앱 사용 안내",
    content:
      "이제 앱에서 일정, 출석, 만나 묵상, 사진 게시판을 한 곳에서 볼 수 있어요.\n휴대폰에서는 홈 화면에 추가하면 앱처럼 쓸 수 있습니다.",
    category: "공지",
    author: "회장단",
    isPinned: false,
    createdAt: "2026-11-28T12:00:00+09:00",
  },
];
