"use client";

import Link from "next/link";
import { Card, CardBody, Spinner } from "@heroui/react";
import { CheckCircleIcon, ChevronRightIcon } from "@heroicons/react/24/outline";

import {
  fetchAdminMemberListApi,
  getTodayKey,
  isAdminConnected,
} from "@/apis/adminApi";
import { fetchNewcomerListApi, isContactDue } from "@/apis/newcomerApi";
import { fetchUncheckedSuggestionCountApi } from "@/apis/suggestionApi";
import { useAdminData } from "@/components/admin/AdminUi";

type Todo = { href: string; label: string; detail: string; count: string };

const PREVIEW_NAME_COUNT = 3;

const getNameText = (nameList: string[]) => {
  const rest = nameList.length - PREVIEW_NAME_COUNT;
  const names = nameList.slice(0, PREVIEW_NAME_COUNT).join(", ");

  return rest > 0 ? `${names} 외 ${rest}명` : names;
};

/** 한 가지를 못 불러와도 나머지 할 일은 보여 준다. */
const loadTodo = async () => {
  const [newcomers, members, suggestions] = await Promise.allSettled([
    fetchNewcomerListApi(),
    fetchAdminMemberListApi(),
    fetchUncheckedSuggestionCountApi(),
  ]);
  const todoList: Todo[] = [];
  const today = getTodayKey();

  if (newcomers.status === "fulfilled") {
    const dueList = newcomers.value.filter((row) => isContactDue(row, today));

    if (dueList.length) {
      todoList.push({
        href: "/admin/newcomers?filter=due",
        label: "오늘 연락할 새가족",
        detail: getNameText(dueList.map((row) => row.name)),
        count: `${dueList.length}명`,
      });
    }
  }
  if (members.status === "fulfilled") {
    const noDepartmentList = members.value.filter((row) => !row.department_id);

    if (noDepartmentList.length) {
      todoList.push({
        href: "/admin/members?department=none",
        label: "부서 없는 회원",
        detail: getNameText(noDepartmentList.map((row) => row.name)),
        count: `${noDepartmentList.length}명`,
      });
    }
  }
  if (suggestions.status === "fulfilled" && suggestions.value > 0) {
    todoList.push({
      href: "/admin/suggestions",
      label: "확인하지 않은 건의",
      detail: "읽고 '확인하기'를 눌러 주세요.",
      count: `${suggestions.value}개`,
    });
  }

  return {
    todoList,
    hasError: [newcomers, members, suggestions].some(
      (result) => result.status === "rejected",
    ),
  };
};

/** 대시보드 맨 위의 할 일 목록 */
export default function AdminTodoCard() {
  const { data, isLoading } = useAdminData(loadTodo, {
    todoList: [] as Todo[],
    hasError: false,
  });

  if (!isAdminConnected) return null;

  return (
    <section className="pb-5">
      <h2 className="app-group-label pb-2">오늘 할 일</h2>
      <Card className="w-full">
        <CardBody className="p-0">
          {isLoading ? (
            <div className="flex justify-center py-6">
              <Spinner size="sm" />
            </div>
          ) : (
            <>
              <ul className="divide-y divide-gray-100 dark:divide-white/10">
                {data.todoList.map((todo) => (
                  <li key={todo.href}>
                    <Link
                      className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-content2"
                      href={todo.href}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-[15px] font-semibold text-gray-800 dark:text-gray-50">
                          {todo.label}
                        </p>
                        <p className="truncate text-[13px] text-default-600">
                          {todo.detail}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-red-50 px-2.5 py-0.5 text-sm font-semibold text-red-600 dark:bg-red-900/30 dark:text-red-300">
                        {todo.count}
                      </span>
                      <ChevronRightIcon className="size-4 shrink-0 text-default-500" />
                    </Link>
                  </li>
                ))}
              </ul>
              {data.todoList.length === 0 && !data.hasError && (
                <p className="flex items-center justify-center gap-2 py-5 text-sm text-default-600">
                  <CheckCircleIcon className="size-5 text-green-600" />
                  지금은 챙길 일이 없어요.
                </p>
              )}
              {data.hasError && (
                <p className="px-4 py-3 text-[13px] text-red-600 dark:text-red-300">
                  일부 할 일을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.
                </p>
              )}
            </>
          )}
        </CardBody>
      </Card>
    </section>
  );
}
