"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Button,
  Chip,
  Dropdown,
  DropdownItem,
  DropdownMenu,
  DropdownTrigger,
  Input,
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  Select,
  SelectItem,
  Switch,
} from "@heroui/react";
import { MagnifyingGlassIcon } from "@heroicons/react/24/outline";

import {
  AdminMember,
  AdminMemberPatch,
  MemberGrade,
  fetchAdminDepartmentListApi,
  fetchAdminMemberListApi,
  fetchMemberGradeListApi,
  formatDate,
  updateAdminMemberApi,
} from "@/apis/adminApi";
import { DEPARTMENT_COLOR_CLASS, DepartmentRow } from "@/apis/departmentApi";
import { CAR_SEAT_OPTION_LIST } from "@/apis/memberApi";
import {
  AdminListState,
  AdminTitle,
  Notice,
  confirmAction,
  getQueryParam,
  useAdminData,
} from "@/components/admin/AdminUi";

type FilterKey = "all" | "admin" | "car" | "married" | "single" | "salvation";

const FILTER_LIST: { key: FilterKey; label: string }[] = [
  { key: "all", label: "전체" },
  { key: "admin", label: "관리자" },
  { key: "car", label: "차량 있음" },
  { key: "married", label: "기혼" },
  { key: "single", label: "미혼" },
  { key: "salvation", label: "이번 달 구원생일" },
];

const GENDER_LABEL = { male: "남", female: "여" } as const;
const MARITAL_LABEL = { single: "미혼", married: "기혼" } as const;

const thisMonth = () => new Date().getMonth() + 1;

const matchFilter = (member: AdminMember, filter: FilterKey) => {
  switch (filter) {
    case "admin":
      return member.role === "admin";
    case "car":
      return member.has_car;
    case "married":
      return member.marital_status === "married";
    case "single":
      return member.marital_status === "single";
    case "salvation":
      return (
        Boolean(member.salvation_date) &&
        Number(member.salvation_date!.slice(5, 7)) === thisMonth()
      );
    default:
      return true;
  }
};

const getCarText = (member: AdminMember) =>
  member.has_car ? `${member.car_seats ?? "?"}인승` : "없음";

/** 엑셀에서 열리도록 BOM 을 붙인 CSV 로 내려받는다. */
const downloadCsv = (
  memberList: AdminMember[],
  getDepartmentName: (id: string | null) => string,
  getGradeName: (id: string | null) => string,
) => {
  const header = [
    "이름",
    "부서",
    "직분·등급",
    "이메일",
    "연락처",
    "생년월일",
    "성별",
    "차량",
    "결혼",
    "구원생일",
    "권한",
    "가입일",
  ];
  const rowList = memberList.map((m) => [
    m.name,
    getDepartmentName(m.department_id),
    m.grade_ids
      .map((id) => getGradeName(id))
      .filter(Boolean)
      .join(" · "),
    m.email ?? "",
    m.phone ?? "",
    m.birth_date ?? "",
    m.gender ? GENDER_LABEL[m.gender] : "",
    getCarText(m),
    m.marital_status ? MARITAL_LABEL[m.marital_status] : "",
    m.salvation_date ?? "",
    m.role === "admin" ? "관리자" : "회원",
    formatDate(m.created_at),
  ]);
  const csv = [header, ...rowList]
    .map((row) =>
      row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(","),
    )
    .join("\n");
  const url = URL.createObjectURL(
    new Blob([`﻿${csv}`], { type: "text/csv;charset=utf-8" }),
  );
  const link = document.createElement("a");

  link.href = url;
  link.download = `청년회-회원명단-${new Date().toLocaleDateString("sv-SE")}.csv`;
  link.click();
  URL.revokeObjectURL(url);
};

export default function AdminMembersPage() {
  const { data, setData, isLoading, errorMessage } = useAdminData<
    AdminMember[]
  >(fetchAdminMemberListApi, []);
  const departments = useAdminData<DepartmentRow[]>(
    fetchAdminDepartmentListApi,
    [],
  );
  const grades = useAdminData<MemberGrade[]>(fetchMemberGradeListApi, []);
  const [keyword, setKeyword] = useState("");
  /** "" 전체, "none" 부서 없음, 그 밖에는 부서 id */
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [editing, setEditing] = useState<AdminMember | null>(null);
  const [message, setMessage] = useState("");
  const [saveError, setSaveError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  // 대시보드의 '부서 없는 회원'에서 오면 그 목록부터 보여 준다.
  useEffect(() => {
    if (getQueryParam("department") === "none") setDepartmentFilter("none");
  }, []);

  const visibleList = useMemo(() => {
    const word = keyword.trim().toLowerCase();

    return data.filter(
      (member) =>
        matchFilter(member, filter) &&
        (!departmentFilter ||
          (departmentFilter === "none"
            ? !member.department_id
            : member.department_id === departmentFilter)) &&
        (!word ||
          member.name.toLowerCase().includes(word) ||
          (member.email ?? "").toLowerCase().includes(word) ||
          (member.phone ?? "").includes(word)),
    );
  }, [data, keyword, filter, departmentFilter]);

  const getDepartmentName = (id: string | null) =>
    departments.data.find((row) => row.id === id)?.name ?? "";
  const getGradeName = (id: string | null) =>
    grades.data.find((row) => row.id === id)?.name ?? "";

  /** 목록에서 배지를 눌러 부서·등급을 바로 저장한다. */
  const quickSave = async (
    member: AdminMember,
    patch: Pick<AdminMemberPatch, "department_id" | "grade_ids">,
  ) => {
    const before = member;

    setMessage("");
    setData((list) =>
      list.map((item) =>
        item.id === member.id ? { ...item, ...patch } : item,
      ),
    );
    try {
      await updateAdminMemberApi(member.id, patch);
    } catch (error) {
      setData((list) =>
        list.map((item) => (item.id === member.id ? before : item)),
      );
      setMessage("");
      alertError((error as Error).message);
    }
  };

  const [listError, setListError] = useState("");
  const alertError = (text: string) => setListError(text);

  const handleSave = async () => {
    if (!editing) return;
    const original = data.find((member) => member.id === editing.id);

    if (
      original &&
      original.role !== editing.role &&
      !confirmAction(
        editing.role === "admin"
          ? `${editing.name} 님에게 관리자 권한을 줄까요? 관리자 화면의 모든 기능을 쓸 수 있게 돼요.`
          : `${editing.name} 님의 관리자 권한을 해제할까요?`,
      )
    ) {
      return;
    }

    const patch: AdminMemberPatch = {
      name: editing.name.trim(),
      phone: editing.phone || null,
      birth_date: editing.birth_date || null,
      gender: editing.gender,
      has_car: editing.has_car,
      car_seats: editing.has_car ? editing.car_seats : null,
      marital_status: editing.marital_status,
      salvation_date: editing.salvation_date || null,
      role: editing.role,
      department_id: editing.department_id || null,
      grade_ids: editing.grade_ids,
    };

    setIsSaving(true);
    setSaveError("");
    try {
      await updateAdminMemberApi(editing.id, patch);
      setData((list) =>
        list.map((member) =>
          member.id === editing.id ? { ...member, ...patch } : member,
        ),
      );
      setMessage(`${editing.name} 님 정보를 저장했어요.`);
      setEditing(null);
    } catch (error) {
      setSaveError((error as Error).message);
    }
    setIsSaving(false);
  };

  const update = (patch: Partial<AdminMember>) =>
    setEditing((member) => (member ? { ...member, ...patch } : member));

  return (
    <div className="pb-8">
      <AdminTitle
        action={
          <Button
            isDisabled={visibleList.length === 0}
            size="sm"
            variant="flat"
            onPress={() =>
              downloadCsv(visibleList, getDepartmentName, getGradeName)
            }
          >
            명단 내려받기 (CSV)
          </Button>
        }
        description="가입할 때 받은 인적사항이에요. 개인정보라 임원만 볼 수 있어요."
        title={`회원 ${data.length ? `${data.length}명` : ""}`}
      />

      <div className="flex flex-col gap-3 pb-3">
        <Input
          aria-label="회원 검색"
          placeholder="이름 · 이메일 · 연락처로 찾기"
          startContent={
            <MagnifyingGlassIcon className="size-4 text-gray-400" />
          }
          value={keyword}
          onValueChange={setKeyword}
        />
        <Select
          aria-label="부서로 거르기"
          className="max-w-xs"
          selectedKeys={[departmentFilter || "all"]}
          size="sm"
          onChange={(event) =>
            setDepartmentFilter(
              event.target.value === "all" ? "" : event.target.value,
            )
          }
        >
          {[
            { id: "all", name: "모든 부서" },
            ...departments.data,
            { id: "none", name: "부서 없음" },
          ].map((row) => (
            <SelectItem key={row.id}>{row.name}</SelectItem>
          ))}
        </Select>
        <div className="flex flex-wrap gap-2">
          {FILTER_LIST.map((item) => (
            <Chip
              key={item.key}
              as="button"
              color={filter === item.key ? "primary" : "default"}
              variant={filter === item.key ? "solid" : "flat"}
              onClick={() => setFilter(item.key)}
            >
              {item.label}
            </Chip>
          ))}
        </div>
        <Notice>{message}</Notice>
        <Notice tone="error">{listError}</Notice>
        {data.length > 0 && (
          <p className="text-xs text-color_text_highlight">
            부서 배지를 누르면 부서를, &lsquo;+ 직분&rsquo;을 누르면 부서·등급
            메뉴에서 만든 직분(예: 임원, 총무)을 바로 달 수 있어요. 배지의 ✕로
            뺄 수 있어요.
          </p>
        )}
      </div>

      <AdminListState
        emptyText={
          data.length
            ? "조건에 맞는 회원이 없어요."
            : "아직 가입한 회원이 없어요."
        }
        errorMessage={errorMessage}
        isEmpty={visibleList.length === 0}
        isLoading={isLoading}
      />

      {visibleList.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-gray-100 dark:border-white/10">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500 dark:bg-content1 dark:text-gray-400">
              <tr>
                <th className="px-3 py-2">이름</th>
                <th className="px-3 py-2">부서 · 등급</th>
                <th className="px-3 py-2">연락처</th>
                <th className="px-3 py-2">생년월일</th>
                <th className="px-3 py-2">차량</th>
                <th className="px-3 py-2">결혼</th>
                <th className="px-3 py-2">구원생일</th>
                <th className="px-3 py-2">가입일</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {visibleList.map((member) => (
                <tr
                  key={member.id}
                  className="border-t border-gray-100 dark:border-white/10"
                >
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-gray-800 dark:text-gray-50">
                        {member.name}
                      </span>
                      {member.gender && (
                        <span className="text-xs text-gray-400">
                          {GENDER_LABEL[member.gender]}
                        </span>
                      )}
                      {member.role === "admin" && (
                        <Chip color="warning" size="sm" variant="dot">
                          관리자
                        </Chip>
                      )}
                    </div>
                    <span className="text-xs text-gray-400">
                      {member.email ?? "카카오 로그인"}
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex max-w-[280px] flex-wrap items-center gap-1">
                      <Dropdown>
                        <DropdownTrigger>
                          <button
                            className={
                              member.department_id
                                ? `rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                    DEPARTMENT_COLOR_CLASS[
                                      departments.data.find(
                                        (row) =>
                                          row.id === member.department_id,
                                      )?.color ?? "sky"
                                    ]
                                  }`
                                : "rounded-full border border-dashed border-gray-300 px-2.5 py-0.5 text-xs text-gray-400 dark:border-white/20"
                            }
                            type="button"
                          >
                            {getDepartmentName(member.department_id) ||
                              "+ 부서"}
                          </button>
                        </DropdownTrigger>
                        <DropdownMenu
                          disallowEmptySelection
                          aria-label={`${member.name} 부서`}
                          selectedKeys={[member.department_id ?? "none"]}
                          selectionMode="single"
                          onAction={(key) =>
                            quickSave(member, {
                              department_id:
                                key === "none" ? null : String(key),
                            })
                          }
                        >
                          {[
                            { id: "none", name: "부서 없음", emoji: "" },
                            ...departments.data,
                          ].map((row) => (
                            <DropdownItem key={row.id}>
                              {`${row.emoji} ${row.name}`.trim()}
                            </DropdownItem>
                          ))}
                        </DropdownMenu>
                      </Dropdown>
                      {member.grade_ids.map((gradeId) => (
                        <Chip
                          key={gradeId}
                          color="primary"
                          size="sm"
                          variant="flat"
                          onClose={() =>
                            quickSave(member, {
                              grade_ids: member.grade_ids.filter(
                                (id) => id !== gradeId,
                              ),
                            })
                          }
                        >
                          {getGradeName(gradeId) || "?"}
                        </Chip>
                      ))}
                      {grades.data.length > 0 && (
                        <Dropdown closeOnSelect={false}>
                          <DropdownTrigger>
                            <button
                              className="rounded-full border border-dashed border-gray-300 px-2 py-0.5 text-xs text-gray-400 dark:border-white/20"
                              type="button"
                            >
                              + 직분
                            </button>
                          </DropdownTrigger>
                          <DropdownMenu
                            aria-label={`${member.name} 등급`}
                            selectedKeys={member.grade_ids}
                            selectionMode="multiple"
                            onAction={(key) => {
                              const id = String(key);

                              quickSave(member, {
                                grade_ids: member.grade_ids.includes(id)
                                  ? member.grade_ids.filter(
                                      (item) => item !== id,
                                    )
                                  : [...member.grade_ids, id],
                              });
                            }}
                          >
                            {grades.data.map((row) => (
                              <DropdownItem key={row.id}>
                                {row.name}
                              </DropdownItem>
                            ))}
                          </DropdownMenu>
                        </Dropdown>
                      )}
                    </div>
                  </td>
                  <td className="px-3 py-2">{member.phone || "-"}</td>
                  <td className="px-3 py-2">{formatDate(member.birth_date)}</td>
                  <td className="px-3 py-2">{getCarText(member)}</td>
                  <td className="px-3 py-2">
                    {member.marital_status
                      ? MARITAL_LABEL[member.marital_status]
                      : "-"}
                  </td>
                  <td className="px-3 py-2">
                    {formatDate(member.salvation_date)}
                  </td>
                  <td className="px-3 py-2 text-xs text-gray-500">
                    {formatDate(member.created_at)}
                  </td>
                  <td className="px-3 py-2 text-right">
                    <Button
                      size="sm"
                      variant="light"
                      onPress={() => {
                        setSaveError("");
                        setEditing({ ...member });
                      }}
                    >
                      수정
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        isOpen={Boolean(editing)}
        placement="center"
        scrollBehavior="inside"
        onClose={() => setEditing(null)}
      >
        <ModalContent>
          {editing && (
            <>
              <ModalHeader className="flex flex-col">
                {editing.name}
                <span className="text-xs font-normal text-gray-400">
                  {editing.email ?? "카카오 로그인"} · 마지막 로그인{" "}
                  {formatDate(editing.last_sign_in_at)}
                </span>
              </ModalHeader>
              <ModalBody className="gap-3">
                <div className="grid grid-cols-2 gap-3">
                  <Select
                    label="부서"
                    selectedKeys={[editing.department_id ?? "none"]}
                    onChange={(event) =>
                      update({
                        department_id:
                          !event.target.value || event.target.value === "none"
                            ? null
                            : event.target.value,
                      })
                    }
                  >
                    {[
                      { id: "none", name: "부서 없음" },
                      ...departments.data,
                    ].map((row) => (
                      <SelectItem key={row.id}>{row.name}</SelectItem>
                    ))}
                  </Select>
                  <Select
                    description={
                      grades.data.length
                        ? undefined
                        : "부서·등급 메뉴에서 등급을 먼저 만들어요."
                    }
                    label="직분 · 등급 (여러 개)"
                    selectedKeys={editing.grade_ids}
                    selectionMode="multiple"
                    onSelectionChange={(keys) =>
                      update({
                        grade_ids:
                          keys === "all"
                            ? grades.data.map((row) => row.id)
                            : Array.from(keys).map(String),
                      })
                    }
                  >
                    {grades.data.map((row) => (
                      <SelectItem key={row.id}>{row.name}</SelectItem>
                    ))}
                  </Select>
                </div>
                <Input
                  label="이름"
                  maxLength={20}
                  value={editing.name}
                  onValueChange={(name) => update({ name })}
                />
                <Input
                  label="연락처"
                  value={editing.phone ?? ""}
                  onValueChange={(phone) => update({ phone })}
                />
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label="생년월일"
                    type="date"
                    value={editing.birth_date ?? ""}
                    onValueChange={(birth_date) => update({ birth_date })}
                  />
                  <Select
                    label="성별"
                    selectedKeys={editing.gender ? [editing.gender] : []}
                    onChange={(event) =>
                      update({
                        gender: (event.target.value ||
                          null) as AdminMember["gender"],
                      })
                    }
                  >
                    <SelectItem key="male">남</SelectItem>
                    <SelectItem key="female">여</SelectItem>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Select
                    label="결혼 여부"
                    selectedKeys={
                      editing.marital_status ? [editing.marital_status] : []
                    }
                    onChange={(event) =>
                      update({
                        marital_status: (event.target.value ||
                          null) as AdminMember["marital_status"],
                      })
                    }
                  >
                    <SelectItem key="single">미혼</SelectItem>
                    <SelectItem key="married">기혼</SelectItem>
                  </Select>
                  <Input
                    label="구원생일"
                    type="date"
                    value={editing.salvation_date ?? ""}
                    onValueChange={(salvation_date) =>
                      update({ salvation_date })
                    }
                  />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <Switch
                    isSelected={editing.has_car}
                    size="sm"
                    onValueChange={(has_car) => update({ has_car })}
                  >
                    차량 있음
                  </Switch>
                  {editing.has_car && (
                    <Select
                      className="max-w-[140px]"
                      label="인승"
                      selectedKeys={
                        editing.car_seats ? [String(editing.car_seats)] : []
                      }
                      size="sm"
                      onChange={(event) =>
                        update({
                          car_seats: event.target.value
                            ? Number(event.target.value)
                            : null,
                        })
                      }
                    >
                      {CAR_SEAT_OPTION_LIST.map((seats) => (
                        <SelectItem
                          key={String(seats)}
                        >{`${seats}인승`}</SelectItem>
                      ))}
                    </Select>
                  )}
                </div>
                <div className="rounded-xl bg-gray-50 p-3 dark:bg-content1">
                  <Switch
                    isSelected={editing.role === "admin"}
                    size="sm"
                    onValueChange={(isAdmin) =>
                      update({ role: isAdmin ? "admin" : "member" })
                    }
                  >
                    관리자 권한 (관리자 화면 사용)
                  </Switch>
                </div>
                <Notice tone="error">{saveError}</Notice>
              </ModalBody>
              <ModalFooter>
                <Button variant="light" onPress={() => setEditing(null)}>
                  취소
                </Button>
                <Button
                  color="primary"
                  isDisabled={!editing.name.trim()}
                  isLoading={isSaving}
                  onPress={handleSave}
                >
                  저장
                </Button>
              </ModalFooter>
            </>
          )}
        </ModalContent>
      </Modal>
    </div>
  );
}
