/**
 * 부서 API
 *
 * 부서 이름은 해마다 바뀔 수 있어서 Supabase 의 departments 테이블(supabase/admin.sql)에 두고
 * 관리자 화면(/admin/organization)에서 추가·수정한다.
 * 부서 id 는 부서 채널 글(channel_posts.channel_id)과 이어지므로 이름을 바꿔도 글이 그대로 남는다.
 *
 * Supabase 가 연결되지 않았거나 불러오지 못하면 src/data/channel.ts 의 기본 부서를 쓴다.
 */

"use client";

import { useEffect, useState } from "react";

import { Channel, channelList as defaultChannelList } from "@/data/channel";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const isDepartmentConnected = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

/** tailwind 가 클래스를 찾을 수 있게 색마다 클래스를 그대로 적어 둔다. */
export const DEPARTMENT_COLOR_CLASS = {
  rose: "bg-rose-100 text-rose-600 dark:bg-rose-900/40 dark:text-rose-300",
  sky: "bg-sky-100 text-sky-600 dark:bg-sky-900/40 dark:text-sky-300",
  amber: "bg-amber-100 text-amber-600 dark:bg-amber-900/40 dark:text-amber-300",
  emerald:
    "bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-300",
  violet:
    "bg-violet-100 text-violet-600 dark:bg-violet-900/40 dark:text-violet-300",
  orange:
    "bg-orange-100 text-orange-600 dark:bg-orange-900/40 dark:text-orange-300",
  teal: "bg-teal-100 text-teal-600 dark:bg-teal-900/40 dark:text-teal-300",
  pink: "bg-pink-100 text-pink-600 dark:bg-pink-900/40 dark:text-pink-300",
  indigo:
    "bg-indigo-100 text-indigo-600 dark:bg-indigo-900/40 dark:text-indigo-300",
  lime: "bg-lime-100 text-lime-600 dark:bg-lime-900/40 dark:text-lime-300",
} as const;

export type DepartmentColor = keyof typeof DEPARTMENT_COLOR_CLASS;

export const DEPARTMENT_COLOR_LIST = Object.keys(
  DEPARTMENT_COLOR_CLASS,
) as DepartmentColor[];

export type DepartmentRow = {
  id: string;
  name: string;
  description: string | null;
  emoji: string;
  color: DepartmentColor;
  sort_order: number;
  is_active: boolean;
  created_at: string;
};

export const toChannel = (row: DepartmentRow): Channel => ({
  id: row.id,
  name: row.name,
  description: row.description ?? "",
  emoji: row.emoji,
  colorClass: DEPARTMENT_COLOR_CLASS[row.color] ?? DEPARTMENT_COLOR_CLASS.sky,
});

let cache: Channel[] | null = null;

/** 지금 쓰는(숨기지 않은) 부서를 순서대로. 부서 채널 목록으로도 쓴다. */
export const fetchChannelListApi = async (): Promise<Channel[]> => {
  if (!isDepartmentConnected) return defaultChannelList;
  if (cache) return cache;
  try {
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/departments?select=*&is_active=eq.true&order=sort_order.asc,created_at.asc`,
      {
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        },
        cache: "no-store",
      },
    );

    if (!response.ok) return defaultChannelList;
    const rowList = (await response.json()) as DepartmentRow[];

    cache = rowList.length ? rowList.map(toChannel) : defaultChannelList;

    return cache;
  } catch {
    return defaultChannelList;
  }
};

/** 관리자가 부서를 고친 뒤 다시 불러오게 한다. */
export const clearChannelListCache = () => {
  cache = null;
};

/**
 * 부서 채널 목록 훅.
 * Supabase 가 연결되어 있으면 불러오기 전까지 빈 목록이라 옛 이름이 깜빡이지 않는다.
 */
export const useChannelList = () => {
  const [channelList, setChannelList] = useState<Channel[]>(
    isDepartmentConnected ? (cache ?? []) : defaultChannelList,
  );
  const [isLoading, setIsLoading] = useState(isDepartmentConnected && !cache);

  useEffect(() => {
    fetchChannelListApi().then((list) => {
      setChannelList(list);
      setIsLoading(false);
    });
  }, []);

  return { channelList, isLoading };
};

/** 로그인한 회원의 부서 id (관리자가 정해 준 것). 없으면 "" */
export const fetchMyDepartmentIdApi = async (): Promise<string> => {
  if (!isDepartmentConnected) return "";
  const { getAuthHeaders, getSession } = await import("@/apis/supabaseAuth");
  const userId = getSession()?.userId;

  if (!userId) return "";
  try {
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/member_profiles?select=department_id&id=eq.${encodeURIComponent(userId)}`,
      { headers: await getAuthHeaders(), cache: "no-store" },
    );

    if (!response.ok) return "";
    const rowList = (await response.json()) as {
      department_id: string | null;
    }[];

    return rowList[0]?.department_id ?? "";
  } catch {
    return "";
  }
};
