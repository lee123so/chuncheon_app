"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Button,
  Card,
  CardBody,
  Checkbox,
  Chip,
  Input,
  Spinner,
} from "@heroui/react";

import {
  AdminMember,
  adminDelete,
  adminInsert,
  adminSelect,
  adminUpdate,
  eq,
  fetchAdminMemberListApi,
  formatDate,
  getTodayKey,
} from "@/apis/adminApi";
import {
  AdminListState,
  AdminTitle,
  Notice,
  confirmAction,
  useAdminData,
} from "@/components/admin/AdminUi";

type SessionRow = {
  id: string;
  title: string;
  session_date: string;
  is_open: boolean;
  qr_only?: boolean;
  created_at: string;
  attendance_records: { count: number }[];
};

type RecordRow = {
  member_id: string;
  method: "self" | "admin" | "qr";
  checked_at: string;
};

const QUICK_TITLE_LIST = ["주일예배", "수요예배", "토요교제", "정기 모임"];

const loadSessionList = () =>
  adminSelect<SessionRow>(
    "attendance_sessions",
    "select=*,attendance_records(count)&order=session_date.desc,created_at.desc&limit=60",
  );

export default function AdminAttendancePage() {
  const { data, isLoading, errorMessage, reload } = useAdminData<SessionRow[]>(
    loadSessionList,
    [],
  );
  const members = useAdminData<AdminMember[]>(fetchAdminMemberListApi, []);
  const [form, setForm] = useState({ title: "주일예배", date: getTodayKey() });
  const [selectedId, setSelectedId] = useState("");
  const [recordList, setRecordList] = useState<RecordRow[]>([]);
  const [isRecordLoading, setIsRecordLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [actionError, setActionError] = useState("");

  const selected = data.find((session) => session.id === selectedId);
  const recordByMember = useMemo(
    () => new Map(recordList.map((record) => [record.member_id, record])),
    [recordList],
  );

  useEffect(() => {
    if (!selectedId && data.length) setSelectedId(data[0].id);
  }, [data, selectedId]);

  useEffect(() => {
    if (!selectedId) return;
    setIsRecordLoading(true);
    adminSelect<RecordRow>(
      "attendance_records",
      `select=member_id,method,checked_at&${eq("session_id", selectedId)}`,
    )
      .then(setRecordList)
      .catch((error: Error) => setActionError(error.message))
      .finally(() => setIsRecordLoading(false));
  }, [selectedId]);

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    setActionError("");
    try {
      const created = await adminInsert<SessionRow>("attendance_sessions", {
        title: form.title.trim(),
        session_date: form.date,
        is_open: true,
      });

      setMessage(
        `${formatDate(form.date)} ${form.title} 출석을 열었어요. 회원이 그날 출석 탭에서 체크할 수 있어요.`,
      );
      await reload();
      if (created) setSelectedId(created.id);
    } catch (error) {
      setActionError((error as Error).message);
    }
  };

  const toggleOpen = async (session: SessionRow) => {
    try {
      await adminUpdate("attendance_sessions", eq("id", session.id), {
        is_open: !session.is_open,
      });
      reload();
    } catch (error) {
      setActionError((error as Error).message);
    }
  };

  const handleDeleteSession = async (session: SessionRow) => {
    if (
      !confirmAction(
        `${formatDate(session.session_date)} ${session.title} 모임과 출석 기록을 모두 지울까요?`,
      )
    ) {
      return;
    }
    try {
      await adminDelete("attendance_sessions", eq("id", session.id));
      setSelectedId("");
      setRecordList([]);
      reload();
    } catch (error) {
      setActionError((error as Error).message);
    }
  };

  /** 관리자가 직접 출석/결석으로 바꾼다. */
  const toggleMember = async (memberId: string, isChecked: boolean) => {
    if (!selectedId) return;
    setActionError("");
    try {
      if (isChecked) {
        await adminInsert("attendance_records", {
          session_id: selectedId,
          member_id: memberId,
          method: "admin",
        });
        setRecordList((list) => [
          ...list,
          {
            member_id: memberId,
            method: "admin",
            checked_at: new Date().toISOString(),
          },
        ]);
      } else {
        await adminDelete(
          "attendance_records",
          `${eq("session_id", selectedId)}&${eq("member_id", memberId)}`,
        );
        setRecordList((list) =>
          list.filter((record) => record.member_id !== memberId),
        );
      }
      reload();
    } catch (error) {
      setActionError((error as Error).message);
    }
  };

  return (
    <div className="pb-8 lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-8">
      <div>
        <AdminTitle
          description="모임을 열면 회원이 그날 출석 탭에서 체크하거나, 'QR 띄우기'로 현장 QR 을 찍어 출석해요."
          title="출석 받기"
        />
        <Card className="w-full">
          <CardBody>
            <form className="flex flex-col gap-3" onSubmit={handleCreate}>
              <div className="flex flex-wrap gap-2">
                {QUICK_TITLE_LIST.map((title) => (
                  <Chip
                    key={title}
                    as="button"
                    color={form.title === title ? "primary" : "default"}
                    variant="flat"
                    onClick={() => setForm({ ...form, title })}
                  >
                    {title}
                  </Chip>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Input
                  isRequired
                  label="모임 이름"
                  maxLength={50}
                  value={form.title}
                  onValueChange={(title) => setForm({ ...form, title })}
                />
                <Input
                  isRequired
                  label="날짜"
                  type="date"
                  value={form.date}
                  onValueChange={(date) => setForm({ ...form, date })}
                />
              </div>
              <Button
                color="primary"
                isDisabled={!form.title.trim() || !form.date}
                type="submit"
              >
                출석 열기
              </Button>
            </form>
          </CardBody>
        </Card>

        <div className="flex flex-col gap-2 pt-3">
          <Notice>{message}</Notice>
          <Notice tone="error">{actionError}</Notice>
        </div>

        <p className="pb-2 pt-5 text-sm font-semibold text-color_text_sub dark:text-color_light">
          모임 목록
        </p>
        <AdminListState
          emptyText="아직 연 모임이 없어요."
          errorMessage={errorMessage}
          isEmpty={data.length === 0}
          isLoading={isLoading}
        />
        <div className="flex flex-col gap-2">
          {data.map((session) => (
            <Card
              key={session.id}
              isPressable
              className={
                session.id === selectedId
                  ? "w-full border-2 border-[#005197]"
                  : "w-full border-2 border-transparent"
              }
              onPress={() => setSelectedId(session.id)}
            >
              <CardBody className="flex flex-row items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-gray-800 dark:text-gray-50">
                    {session.title}
                  </p>
                  <span className="text-xs text-gray-400">
                    {formatDate(session.session_date)} · 출석{" "}
                    {session.attendance_records?.[0]?.count ?? 0}명
                  </span>
                </div>
                <Chip
                  color={session.is_open ? "success" : "default"}
                  size="sm"
                  variant="flat"
                >
                  {session.is_open
                    ? session.qr_only
                      ? "QR 전용"
                      : "받는 중"
                    : "마감"}
                </Chip>
              </CardBody>
            </Card>
          ))}
        </div>
      </div>

      <div className="pt-6 lg:pt-0">
        {selected ? (
          <>
            <AdminTitle
              action={
                <div className="flex gap-1">
                  {selected.is_open && (
                    <Button
                      as={Link}
                      color="primary"
                      href={`/admin/attendance/qr?session=${selected.id}`}
                      size="sm"
                    >
                      QR 띄우기
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="flat"
                    onPress={() => toggleOpen(selected)}
                  >
                    {selected.is_open ? "출석 마감" : "다시 열기"}
                  </Button>
                  <Button
                    color="danger"
                    size="sm"
                    variant="light"
                    onPress={() => handleDeleteSession(selected)}
                  >
                    모임 삭제
                  </Button>
                </div>
              }
              description={`${formatDate(selected.session_date)} · ${recordList.length}명 출석 / 회원 ${members.data.length}명. 체크로 직접 고칠 수 있어요.`}
              title={selected.title}
            />
            {isRecordLoading || members.isLoading ? (
              <div className="flex justify-center py-10">
                <Spinner size="sm" />
              </div>
            ) : (
              <Card className="w-full">
                <CardBody>
                  {members.data.length === 0 && (
                    <p className="py-6 text-center text-sm text-gray-400">
                      가입한 회원이 없어요.
                    </p>
                  )}
                  <ul className="grid gap-1 sm:grid-cols-2">
                    {members.data.map((member) => {
                      const record = recordByMember.get(member.id);

                      return (
                        <li key={member.id} className="py-1">
                          <Checkbox
                            isSelected={Boolean(record)}
                            onValueChange={(isChecked) =>
                              toggleMember(member.id, isChecked)
                            }
                          >
                            <span className="text-sm">{member.name}</span>
                            {record && (
                              <span className="ml-1 text-[11px] text-gray-400">
                                {record.method === "qr"
                                  ? "QR"
                                  : record.method === "self"
                                    ? "본인 체크"
                                    : "임원 체크"}
                              </span>
                            )}
                          </Checkbox>
                        </li>
                      );
                    })}
                  </ul>
                </CardBody>
              </Card>
            )}
          </>
        ) : (
          <p className="py-10 text-center text-sm text-gray-400">
            왼쪽에서 모임을 고르면 출석한 사람을 볼 수 있어요.
          </p>
        )}
      </div>
    </div>
  );
}
