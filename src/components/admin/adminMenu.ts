export type AdminMenu = { href: string; label: string; description: string };

export type AdminMenuGroup = {
  key: string;
  label: string;
  menuList: AdminMenu[];
};

/** 관리자 화면 메뉴 묶음. 상단 메뉴와 대시보드 바로가기에 함께 쓴다. */
export const ADMIN_MENU_GROUP_LIST: AdminMenuGroup[] = [
  {
    key: "people",
    label: "사람",
    menuList: [
      {
        href: "/admin/members",
        label: "회원",
        description: "가입 정보를 보고 부서·등급을 정하고 임원을 지정해요.",
      },
      {
        href: "/admin/newcomers",
        label: "새가족",
        description:
          "새로 온 분을 등록하고 담당자·연락 기록으로 정착을 챙겨요.",
      },
    ],
  },
  {
    key: "gathering",
    label: "모임",
    menuList: [
      {
        href: "/admin/attendance",
        label: "출석",
        description: "출석 받을 모임을 열고 누가 왔는지 확인해요.",
      },
      {
        href: "/admin/schedule",
        label: "일정",
        description: "일정 탭 달력에 보이는 행사를 관리해요.",
      },
      {
        href: "/admin/carpool",
        label: "카풀",
        description: "차량이 있는 회원에게 탈 사람을 배정하고 게시해요.",
      },
    ],
  },
  {
    key: "post",
    label: "글",
    menuList: [
      {
        href: "/admin/notices",
        label: "공지",
        description: "앱 전체 공지사항을 쓰고 고정하거나 지워요.",
      },
      {
        href: "/admin/verse",
        label: "푯대 말씀",
        description: "홈 맨 위에 보이는 푯대 말씀을 바꿔요.",
      },
      {
        href: "/admin/prayer",
        label: "기도부탁",
        description: "기도부탁 글을 살피고 부적절한 글을 지워요.",
      },
      {
        href: "/admin/suggestions",
        label: "건의사항",
        description: "회원들이 익명이나 실명으로 보낸 건의를 읽고 확인해요.",
      },
      {
        href: "/admin/albums",
        label: "앨범",
        description: "사진첩 앨범과 사진을 정리해요.",
      },
      {
        href: "/admin/channels",
        label: "부서 채널",
        description: "사랑부·합심부·감사부 글을 관리하고 공지를 올려요.",
      },
    ],
  },
  {
    key: "setting",
    label: "설정",
    menuList: [
      {
        href: "/admin/organization",
        label: "부서·등급",
        description: "해마다 바뀌는 부서 이름과 회원 등급을 정해요.",
      },
      {
        href: "/admin/push",
        label: "알림",
        description: "알림을 켠 모든 회원에게 푸시 알림을 보내요.",
      },
    ],
  },
];
