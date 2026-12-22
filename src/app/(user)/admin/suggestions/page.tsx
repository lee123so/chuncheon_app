"use client";

import { useState } from "react";
import { Button, Card, CardBody, Chip } from "@heroui/react";

import { formatDate } from "@/apis/adminApi";
import {
  SuggestionRow,
  checkSuggestionApi,
  deleteSuggestionApi,
  fetchAdminSuggestionListApi,
} from "@/apis/suggestionApi";
import {
  AdminListState,
  AdminTitle,
  Notice,
  confirmAction,
  useAdminData,
} from "@/components/admin/AdminUi";

export default function AdminSuggestionsPage() {
  const { data, setData, isLoading, errorMessage } = useAdminData<
    SuggestionRow[]
  >(fetchAdminSuggestionListApi, []);
  const [actionError, setActionError] = useState("");
  const uncheckedCount = data.filter((item) => !item.is_checked).length;

  const handleCheck = async (item: SuggestionRow) => {
    setActionError("");
    try {
      await checkSuggestionApi(item.id, !item.is_checked);
      setData((list) =>
        list.map((row) =>
          row.id === item.id ? { ...row, is_checked: !item.is_checked } : row,
        ),
      );
    } catch (error) {
      setActionError((error as Error).message);
    }
  };

  const handleDelete = async (item: SuggestionRow) => {
    if (!confirmAction("이 건의를 지울까요? 되돌릴 수 없어요.")) return;
    setActionError("");
    try {
      await deleteSuggestionApi(item.id);
      setData((list) => list.filter((row) => row.id !== item.id));
    } catch (error) {
      setActionError((error as Error).message);
    }
  };

  return (
    <div className="pb-8">
      <AdminTitle
        description="익명 건의는 작성자를 저장하지 않아서 누가 썼는지 알 수 없어요."
        title={`건의사항${uncheckedCount ? ` · 새 건의 ${uncheckedCount}개` : ""}`}
      />
      <Notice tone="error">{actionError}</Notice>
      <AdminListState
        emptyText="아직 들어온 건의가 없어요."
        errorMessage={errorMessage}
        isEmpty={data.length === 0}
        isLoading={isLoading}
      />
      <div className="grid gap-3 md:grid-cols-2">
        {data.map((item) => (
          <Card key={item.id} className="w-full" shadow="sm">
            <CardBody className="gap-3 p-4">
              <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed">
                {item.content}
              </p>
              <div className="mt-auto flex items-center gap-2 text-xs text-default-500">
                <Chip
                  color={item.is_anonymous ? "default" : "primary"}
                  size="sm"
                  variant="flat"
                >
                  {item.is_anonymous ? "익명" : (item.author ?? "탈퇴한 회원")}
                </Chip>
                <span>{formatDate(item.created_on)}</span>
                <div className="ml-auto flex gap-1">
                  <Button
                    color={item.is_checked ? "success" : "primary"}
                    size="sm"
                    variant="flat"
                    onPress={() => handleCheck(item)}
                  >
                    {item.is_checked ? "확인함" : "확인하기"}
                  </Button>
                  <Button
                    color="danger"
                    size="sm"
                    variant="light"
                    onPress={() => handleDelete(item)}
                  >
                    삭제
                  </Button>
                </div>
              </div>
            </CardBody>
          </Card>
        ))}
      </div>
    </div>
  );
}
