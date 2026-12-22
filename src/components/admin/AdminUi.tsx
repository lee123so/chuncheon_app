"use client";

import { ReactNode, useCallback, useEffect, useState } from "react";
import { Card, CardBody, Spinner } from "@heroui/react";

import { isAdminConnected } from "@/apis/adminApi";

/** 관리자 화면에서 목록을 불러오고 다시 불러오는 공통 훅 */
export const useAdminData = <T,>(loader: () => Promise<T>, initial: T) => {
  const [data, setData] = useState<T>(initial);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const reload = useCallback(async () => {
    if (!isAdminConnected) {
      setIsLoading(false);

      return;
    }
    setIsLoading(true);
    setErrorMessage("");
    try {
      setData(await loader());
    } catch (error) {
      setErrorMessage((error as Error).message);
    }
    setIsLoading(false);
    // loader 는 화면마다 고정된 함수라 처음 한 번만 만든다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, setData, isLoading, errorMessage, setErrorMessage, reload };
};

export function AdminTitle({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-2 pb-3">
      <div>
        <h1 className="app-large-title">
          {title}
        </h1>
        {description && (
          <p className="app-subtitle mt-1">
            {description}
          </p>
        )}
      </div>
      {action}
    </header>
  );
}

export function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
}) {
  return (
    <Card className="w-full">
      <CardBody className="gap-1">
        <span className="text-xs text-color_text_highlight">{label}</span>
        <span className="text-2xl font-bold text-gray-800 dark:text-gray-50">
          {value}
        </span>
        {hint && (
          <span className="text-[11px] text-color_text_highlight">{hint}</span>
        )}
      </CardBody>
    </Card>
  );
}

/** 불러오는 중 · 에러 · 미연결 · 빈 목록 상태를 한 곳에서 보여 준다. */
export function AdminListState({
  isLoading,
  errorMessage,
  isEmpty,
  emptyText,
}: {
  isLoading: boolean;
  errorMessage: string;
  isEmpty: boolean;
  emptyText: string;
}) {
  if (!isAdminConnected) {
    return (
      <p className="rounded-[20px] bg-content1 px-4 py-8 text-center text-sm text-default-500">
        Supabase 를 연결하면 실제 데이터가 여기에 보여요.
      </p>
    );
  }
  if (isLoading) {
    return (
      <div className="flex justify-center py-10">
        <Spinner size="sm" />
      </div>
    );
  }
  if (errorMessage) {
    return (
      <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600 dark:bg-red-900/30 dark:text-red-300">
        {errorMessage}
      </p>
    );
  }
  if (isEmpty) {
    return (
      <p className="py-10 text-center text-sm text-gray-400">{emptyText}</p>
    );
  }

  return null;
}

export function Notice({
  tone = "success",
  children,
}: {
  tone?: "success" | "error";
  children: ReactNode;
}) {
  if (!children) return null;

  return (
    <p
      className={
        tone === "success"
          ? "rounded-xl bg-green-50 px-4 py-2 text-sm text-green-700 dark:bg-green-900/30 dark:text-green-300"
          : "rounded-xl bg-red-50 px-4 py-2 text-sm text-red-600 dark:bg-red-900/30 dark:text-red-300"
      }
    >
      {children}
    </p>
  );
}

/** window.confirm 을 감싼다. (지우기 같은 되돌릴 수 없는 동작 전에) */
export const confirmAction = (message: string) =>
  typeof window !== "undefined" && window.confirm(message);

/** 주소의 ?name=값 을 읽는다. 브라우저에서만 되므로 useEffect 안에서 부른다. */
export const getQueryParam = (name: string) =>
  new URLSearchParams(window.location.search).get(name) ?? "";
