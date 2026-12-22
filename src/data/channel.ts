// 부서 채널 목록과, 백엔드 연결 전 체험 모드에서 보여 줄 샘플 글입니다.
// 부서를 늘리거나 바꾸려면 channelList 만 고치면 됩니다.

export type Channel = {
  id: string;
  name: string;
  description: string;
  emoji: string;
  /** 채널 대표 색 (tailwind 클래스) */
  colorClass: string;
};

export type ChannelPostType = "notice" | "post";

export type ChannelPost = {
  id: string;
  channelId: string;
  type: ChannelPostType;
  title: string;
  content: string;
  author: string;
  createdAt: string;
  /** 내가 쓴 글인지 (수정 · 삭제 버튼) */
  isMine?: boolean;
};

export const channelList: Channel[] = [
  {
    id: "love",
    name: "사랑부",
    description: "서로 사랑하며 섬기는 사랑부 채널",
    emoji: "❤️",
    colorClass: "bg-rose-100 text-rose-600 dark:bg-rose-900/40 dark:text-rose-300",
  },
  {
    id: "unity",
    name: "합심부",
    description: "마음을 모아 함께하는 합심부 채널",
    emoji: "🤝",
    colorClass: "bg-sky-100 text-sky-600 dark:bg-sky-900/40 dark:text-sky-300",
  },
  {
    id: "thanks",
    name: "감사부",
    description: "범사에 감사하는 감사부 채널",
    emoji: "🙏",
    colorClass: "bg-amber-100 text-amber-600 dark:bg-amber-900/40 dark:text-amber-300",
  },
];

export const getChannel = (id: string) =>
  channelList.find((channel) => channel.id === id);

export const sampleChannelPostList: ChannelPost[] = [
  {
    id: "sample-love-1",
    channelId: "love",
    type: "notice",
    title: "12월 사랑부 모임 안내",
    content:
      "이번 주 토요일 오후 2시, 청년회실에서 사랑부 모임이 있습니다.\n성탄 준비 역할 나눔이 있으니 꼭 참석해 주세요.",
    author: "사랑부장",
    createdAt: "2026-12-08T09:00:00+09:00",
  },
  {
    id: "sample-love-2",
    channelId: "love",
    type: "post",
    title: "지난주 교제 너무 즐거웠어요",
    content: "다들 와 주셔서 감사해요. 다음에도 맛있는 거 먹으러 가요!",
    author: "김사랑",
    createdAt: "2026-12-07T21:30:00+09:00",
  },
  {
    id: "sample-unity-1",
    channelId: "unity",
    type: "notice",
    title: "합심부 성탄 찬양 연습 일정",
    content: "매주 수요 말씀 후 30분간 본당에서 찬양 연습을 합니다.",
    author: "합심부장",
    createdAt: "2026-12-06T18:00:00+09:00",
  },
  {
    id: "sample-unity-2",
    channelId: "unity",
    type: "post",
    title: "찬양 악보 공유합니다",
    content: "연습할 곡 목록: 기쁘다 구주 오셨네, 고요한 밤 거룩한 밤",
    author: "박합심",
    createdAt: "2026-12-05T20:10:00+09:00",
  },
  {
    id: "sample-thanks-1",
    channelId: "thanks",
    type: "notice",
    title: "감사 나눔 게시판을 시작해요",
    content: "한 주 동안 감사했던 일을 자유롭게 나눠 주세요.",
    author: "감사부장",
    createdAt: "2026-12-04T10:00:00+09:00",
  },
];
