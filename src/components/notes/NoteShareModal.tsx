"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Button,
  Input,
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  Spinner,
} from "@heroui/react";
import { MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import clsx from "clsx";

import {
  NoteShareScope,
  ShareMember,
  fetchShareMemberListApi,
  isNoteConnected,
} from "@/apis/noteApi";
import { useChannelList } from "@/apis/departmentApi";

const SCOPE_LIST: {
  value: NoteShareScope;
  label: string;
  description: string;
}[] = [
  { value: "private", label: "나만 보기", description: "공유하지 않아요." },
  {
    value: "members",
    label: "특정 회원",
    description: "고른 회원만 볼 수 있어요.",
  },
  {
    value: "department",
    label: "부서",
    description: "고른 부서 회원이 볼 수 있어요.",
  },
  {
    value: "all",
    label: "모든 회원",
    description: "로그인한 회원 모두 볼 수 있어요.",
  },
];

export type ShareValue = {
  scope: NoteShareScope;
  departmentId: string;
  memberIds: string[];
};

export default function NoteShareModal({
  isOpen,
  initial,
  onClose,
  onSave,
}: {
  isOpen: boolean;
  initial: ShareValue;
  onClose: () => void;
  onSave: (value: ShareValue) => Promise<void>;
}) {
  const [value, setValue] = useState<ShareValue>(initial);
  const [memberList, setMemberList] = useState<ShareMember[] | null>(null);
  const [keyword, setKeyword] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const { channelList } = useChannelList();

  useEffect(() => {
    if (!isOpen) return;
    setValue(initial);
    setError("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || value.scope !== "members" || memberList) return;
    fetchShareMemberListApi()
      .then(setMemberList)
      .catch(() => setMemberList([]));
  }, [isOpen, value.scope, memberList]);

  const filteredList = useMemo(() => {
    const word = keyword.trim();
    const list = memberList ?? [];

    return word ? list.filter((member) => member.name.includes(word)) : list;
  }, [memberList, keyword]);

  const departmentName = (id: string) =>
    channelList.find((channel) => channel.id === id)?.name ?? "";

  const toggleMember = (id: string) =>
    setValue((prev) => ({
      ...prev,
      memberIds: prev.memberIds.includes(id)
        ? prev.memberIds.filter((memberId) => memberId !== id)
        : [...prev.memberIds, id],
    }));

  const handleSave = async () => {
    if (value.scope === "department" && !value.departmentId) {
      setError("공유할 부서를 골라 주세요.");

      return;
    }
    if (value.scope === "members" && !value.memberIds.length) {
      setError("공유할 회원을 한 명 이상 골라 주세요.");

      return;
    }
    setIsSaving(true);
    setError("");
    try {
      await onSave(value);
      onClose();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "공유 설정을 저장하지 못했어요.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      placement="center"
      scrollBehavior="inside"
      onClose={onClose}
    >
      <ModalContent>
        <ModalHeader className="flex flex-col">
          노트 공유
          <span className="text-xs font-normal text-default-500">
            공유받은 사람은 보기만 할 수 있어요. 고치는 건 나만 할 수 있어요.
          </span>
        </ModalHeader>
        <ModalBody className="gap-3">
          {!isNoteConnected && (
            <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-700 dark:bg-amber-900/30 dark:text-amber-200">
              체험 모드라서 공유 설정은 저장되지만 다른 사람에게는 보이지
              않아요.
            </p>
          )}
          <div className="grid grid-cols-2 gap-2">
            {SCOPE_LIST.map((scope) => (
              <button
                key={scope.value}
                className={clsx(
                  "rounded-xl border px-3 py-2 text-left transition",
                  value.scope === scope.value
                    ? "border-blue-500 bg-blue-50 dark:bg-blue-900/30"
                    : "border-default-200",
                )}
                type="button"
                onClick={() =>
                  setValue((prev) => ({ ...prev, scope: scope.value }))
                }
              >
                <p className="text-sm font-semibold">{scope.label}</p>
                <p className="text-[11px] text-default-500">
                  {scope.description}
                </p>
              </button>
            ))}
          </div>

          {value.scope === "department" && (
            <div className="flex flex-wrap gap-2">
              {channelList.map((channel) => (
                <button
                  key={channel.id}
                  className={clsx(
                    "rounded-full px-3 py-1.5 text-sm",
                    value.departmentId === channel.id
                      ? "bg-blue-500 text-white"
                      : channel.colorClass,
                  )}
                  type="button"
                  onClick={() =>
                    setValue((prev) => ({ ...prev, departmentId: channel.id }))
                  }
                >
                  {channel.emoji} {channel.name}
                </button>
              ))}
            </div>
          )}

          {value.scope === "members" && (
            <div className="flex flex-col gap-2">
              <Input
                placeholder="이름으로 찾기"
                size="sm"
                startContent={
                  <MagnifyingGlassIcon className="size-4 text-default-400" />
                }
                value={keyword}
                onValueChange={setKeyword}
              />
              {value.memberIds.length > 0 && (
                <p className="text-xs text-blue-600">
                  {value.memberIds.length}명 선택
                </p>
              )}
              <div className="max-h-64 overflow-y-auto rounded-xl border border-default-100">
                {memberList === null ? (
                  <div className="flex justify-center py-6">
                    <Spinner size="sm" />
                  </div>
                ) : filteredList.length === 0 ? (
                  <p className="py-6 text-center text-xs text-default-400">
                    {isNoteConnected
                      ? "회원이 없어요."
                      : "체험 모드에서는 회원 목록이 없어요."}
                  </p>
                ) : (
                  filteredList.map((member) => (
                    <button
                      key={member.id}
                      className="flex w-full items-center justify-between border-b border-default-100 px-3 py-2 text-left last:border-0"
                      type="button"
                      onClick={() => toggleMember(member.id)}
                    >
                      <span className="text-sm">
                        {member.name}
                        {member.departmentId && (
                          <span className="ml-2 text-xs text-default-400">
                            {departmentName(member.departmentId)}
                          </span>
                        )}
                      </span>
                      <span
                        className={clsx(
                          "flex size-5 items-center justify-center rounded-md border text-xs",
                          value.memberIds.includes(member.id)
                            ? "border-blue-500 bg-blue-500 text-white"
                            : "border-default-300",
                        )}
                      >
                        {value.memberIds.includes(member.id) && "✓"}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
          {error && <p className="text-xs text-color_error">{error}</p>}
        </ModalBody>
        <ModalFooter>
          <Button variant="light" onPress={onClose}>
            취소
          </Button>
          <Button color="primary" isLoading={isSaving} onPress={handleSave}>
            저장
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
