"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  Button,
  Card,
  CardBody,
  Chip,
  Input,
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  Select,
  SelectItem,
  Textarea,
} from "@heroui/react";
import { MagnifyingGlassIcon, PlusIcon } from "@heroicons/react/24/outline";
import clsx from "clsx";

import {
  AdminMember,
  fetchAdminDepartmentListApi,
  fetchAdminMemberListApi,
  formatDate,
  getTodayKey,
} from "@/apis/adminApi";
import {
  NEWCOMER_NOTE_KIND_LIST,
  NEWCOMER_STAGE_LIST,
  NewcomerInput,
  NewcomerNoteKind,
  NewcomerNoteRow,
  NewcomerRow,
  NewcomerStage,
  createNewcomerApi,
  createNewcomerNoteApi,
  deleteNewcomerApi,
  deleteNewcomerNoteApi,
  fetchNewcomerListApi,
  fetchNewcomerNoteListApi,
  getNextStage,
  getStageInfo,
  updateNewcomerApi,
} from "@/apis/newcomerApi";
import { DepartmentRow } from "@/apis/departmentApi";
import {
  AdminListState,
  AdminTitle,
  Notice,
  StatCard,
  confirmAction,
  useAdminData,
} from "@/components/admin/AdminUi";

type FilterKey = "all" | "due" | NewcomerStage;

/** 앱에 가입한 지 이 기간 안이면 '새로 가입한 회원'으로 보여 준다. */
const RECENT_SIGNUP_DAYS = 60;

const GENDER_LABEL = { male: "남", female: "여" } as const;

const addDays = (date: string, days: number) => {
  const d = new Date(`${date}T00:00:00`);

  d.setDate(d.getDate() + days);

  return d.toLocaleDateString("sv-SE");
};

const daysBetween = (from: string, to: string) =>
  Math.round(
    (new Date(`${to}T00:00:00`).getTime() -
      new Date(`${from}T00:00:00`).getTime()) /
      86400000,
  );

const getEmptyForm = (): NewcomerInput => ({
  name: "",
  phone: null,
  gender: null,
  birth_year: null,
  member_id: null,
  first_visit_date: getTodayKey(),
  invited_by: null,
  stage: "first_visit",
  caretaker_id: null,
  department_id: null,
  next_contact_date: addDays(getTodayKey(), 3),
  education_done_date: null,
  settled_date: null,
  memo: null,
});

const toForm = (row: NewcomerRow): NewcomerInput => {
  const input: Partial<NewcomerRow> = { ...row };

  delete input.id;
  delete input.created_at;
  delete input.updated_at;

  return input as NewcomerInput;
};

/** 빈 글자는 null 로 저장한다. */
const textOrNull = (value: string) => (value.trim() ? value.trim() : null);

/** 단계를 바꿀 때 함께 채우면 좋은 날짜 */
const withStageDates = (
  form: NewcomerInput,
  stage: NewcomerStage,
): NewcomerInput => {
  const today = getTodayKey();
  const next = { ...form, stage };

  if (stage === "assigned" && !next.education_done_date) {
    next.education_done_date = today;
  }
  if (stage === "settled") {
    if (!next.settled_date) next.settled_date = today;
    next.next_contact_date = null;
  }

  return next;
};

const isDue = (row: NewcomerRow, today: string) =>
  row.stage !== "settled" &&
  Boolean(row.next_contact_date) &&
  (row.next_contact_date as string) <= today;

const loadAll = async () => {
  const [newcomers, members, departments] = await Promise.all([
    fetchNewcomerListApi(),
    fetchAdminMemberListApi().catch(() => [] as AdminMember[]),
    fetchAdminDepartmentListApi().catch(() => [] as DepartmentRow[]),
  ]);

  return { newcomers, members, departments };
};

export default function AdminNewcomersPage() {
  const { data, setData, isLoading, errorMessage } = useAdminData(loadAll, {
    newcomers: [] as NewcomerRow[],
    members: [] as AdminMember[],
    departments: [] as DepartmentRow[],
  });
  const [filter, setFilter] = useState<FilterKey>("all");
  const [keyword, setKeyword] = useState("");
  const [message, setMessage] = useState("");
  const [actionError, setActionError] = useState("");
  /** 열려 있는 모달: null 이면 닫힘, id 가 "" 이면 새로 등록 */
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<NewcomerInput>(getEmptyForm);
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const today = getTodayKey();
  const { newcomers, members, departments } = data;

  const memberById = useMemo(
    () => new Map(members.map((member) => [member.id, member])),
    [members],
  );
  const departmentById = useMemo(
    () => new Map(departments.map((row) => [row.id, row])),
    [departments],
  );

  const countByStage = useMemo(() => {
    const counts = new Map<NewcomerStage, number>();

    newcomers.forEach((row) =>
      counts.set(row.stage, (counts.get(row.stage) ?? 0) + 1),
    );

    return counts;
  }, [newcomers]);
  const dueCount = newcomers.filter((row) => isDue(row, today)).length;
  const inProgressCount = newcomers.length - (countByStage.get("settled") ?? 0);
  const settledThisYear = newcomers.filter(
    (row) => row.settled_date?.slice(0, 4) === today.slice(0, 4),
  ).length;

  /** 최근 가입했지만 아직 새가족으로 등록하지 않은 회원 */
  const recentSignupList = useMemo(() => {
    const linked = new Set(newcomers.map((row) => row.member_id));
    const since = addDays(today, -RECENT_SIGNUP_DAYS);

    return members.filter(
      (member) =>
        !linked.has(member.id) &&
        member.role !== "admin" &&
        member.created_at.slice(0, 10) >= since,
    );
  }, [members, newcomers, today]);

  const visibleList = useMemo(() => {
    const word = keyword.trim();

    return newcomers
      .filter((row) => {
        if (filter === "due") return isDue(row, today);
        if (filter !== "all") return row.stage === filter;

        return true;
      })
      .filter((row) => {
        if (!word) return true;
        const caretaker = row.caretaker_id
          ? memberById.get(row.caretaker_id)?.name
          : "";

        return [row.name, row.phone, row.invited_by, caretaker, row.memo].some(
          (text) => text?.includes(word),
        );
      });
  }, [newcomers, filter, keyword, today, memberById]);

  const editing =
    editingId === null || editingId === ""
      ? null
      : (newcomers.find((row) => row.id === editingId) ?? null);

  const openCreate = (preset?: Partial<NewcomerInput>) => {
    setForm({ ...getEmptyForm(), ...preset });
    setFormError("");
    setEditingId("");
  };

  const openEdit = (row: NewcomerRow) => {
    setForm(toForm(row));
    setFormError("");
    setEditingId(row.id);
  };

  const registerSignup = (member: AdminMember) =>
    openCreate({
      name: member.name,
      phone: member.phone,
      gender: member.gender,
      birth_year: member.birth_date
        ? Number(member.birth_date.slice(0, 4))
        : null,
      member_id: member.id,
      first_visit_date: member.created_at.slice(0, 10),
    });

  const replaceRow = (row: NewcomerRow) =>
    setData((prev) => ({
      ...prev,
      newcomers: prev.newcomers.some((item) => item.id === row.id)
        ? prev.newcomers.map((item) => (item.id === row.id ? row : item))
        : [row, ...prev.newcomers],
    }));

  const handleSubmit = async (event?: FormEvent) => {
    event?.preventDefault();
    if (!form.name.trim()) return;
    setIsSaving(true);
    setFormError("");
    try {
      const input = { ...form, name: form.name.trim() };
      const saved = editingId
        ? await updateNewcomerApi(editingId, input)
        : await createNewcomerApi(input);

      replaceRow(saved);
      setMessage(
        editingId
          ? `${saved.name} 님 정보를 저장했어요.`
          : `${saved.name} 님을 새가족으로 등록했어요.`,
      );
      if (!editingId) setEditingId(saved.id);
    } catch (error) {
      setFormError((error as Error).message);
    }
    setIsSaving(false);
  };

  const handleAdvance = async (row: NewcomerRow) => {
    const nextStage = getNextStage(row.stage);

    if (!nextStage) return;
    setActionError("");
    try {
      const next = withStageDates(toForm(row), nextStage);
      const saved = await updateNewcomerApi(row.id, {
        stage: next.stage,
        education_done_date: next.education_done_date,
        settled_date: next.settled_date,
        next_contact_date: next.next_contact_date,
      });

      replaceRow(saved);
      setMessage(
        `${row.name} 님을 '${getStageInfo(nextStage).label}' 단계로 옮겼어요.`,
      );
    } catch (error) {
      setActionError((error as Error).message);
    }
  };

  const handleDelete = async () => {
    if (!editing) return;
    if (
      !confirmAction(
        `${editing.name} 님의 새가족 기록과 돌봄 메모를 모두 지울까요? 되돌릴 수 없어요.`,
      )
    )
      return;
    try {
      await deleteNewcomerApi(editing.id);
      setData((prev) => ({
        ...prev,
        newcomers: prev.newcomers.filter((row) => row.id !== editing.id),
      }));
      setMessage(`${editing.name} 님 기록을 지웠어요.`);
      setEditingId(null);
    } catch (error) {
      setFormError((error as Error).message);
    }
  };

  const filterList: { key: FilterKey; label: string; count: number }[] = [
    { key: "all", label: "전체", count: newcomers.length },
    { key: "due", label: "연락할 때", count: dueCount },
    ...NEWCOMER_STAGE_LIST.map((stage) => ({
      key: stage.key,
      label: stage.label,
      count: countByStage.get(stage.key) ?? 0,
    })),
  ];

  return (
    <div className="pb-8">
      <AdminTitle
        action={
          <Button
            color="primary"
            radius="full"
            size="sm"
            startContent={<PlusIcon className="size-4" />}
            onPress={() => openCreate()}
          >
            새가족 등록
          </Button>
        }
        description="처음 온 분을 등록하고, 정착할 때까지 담당자와 연락 기록을 챙겨요. 관리자만 볼 수 있어요."
        title="새가족 관리"
      />

      <div className="grid grid-cols-2 gap-3 pb-4 md:grid-cols-4">
        <StatCard
          hint="정착 전 새가족"
          label="돌보는 중"
          value={`${inProgressCount}명`}
        />
        <StatCard
          hint="다음 연락일이 오늘이거나 지났어요"
          label="연락할 때"
          value={`${dueCount}명`}
        />
        <StatCard
          hint={`${today.slice(0, 4)}년`}
          label="올해 정착"
          value={`${settledThisYear}명`}
        />
        <StatCard
          hint={`최근 ${RECENT_SIGNUP_DAYS}일, 아직 미등록`}
          label="새로 가입한 회원"
          value={`${recentSignupList.length}명`}
        />
      </div>

      {recentSignupList.length > 0 && (
        <Card className="mb-4 w-full border border-amber-200 bg-amber-50/60 shadow-none dark:border-amber-800 dark:bg-amber-900/20">
          <CardBody className="gap-2">
            <p className="text-sm font-semibold text-amber-800 dark:text-amber-200">
              최근 앱에 가입한 회원이에요. 새가족이면 등록해 주세요.
            </p>
            <div className="flex flex-wrap gap-2">
              {recentSignupList.map((member) => (
                <Button
                  key={member.id}
                  radius="full"
                  size="sm"
                  startContent={<PlusIcon className="size-3" />}
                  variant="flat"
                  onPress={() => registerSignup(member)}
                >
                  {member.name}
                  <span className="text-[11px] text-gray-400">
                    {formatDate(member.created_at)} 가입
                  </span>
                </Button>
              ))}
            </div>
          </CardBody>
        </Card>
      )}

      <div className="flex flex-col gap-3 pb-3">
        <div className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
          {filterList.map((item) => (
            <button
              key={item.key}
              className={clsx(
                "shrink-0 rounded-full px-3 py-1 text-xs transition-colors",
                filter === item.key
                  ? "bg-[#005197] font-semibold text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-slate-800 dark:text-gray-300",
                item.key === "due" &&
                  item.count > 0 &&
                  filter !== "due" &&
                  "bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-300",
              )}
              type="button"
              onClick={() => setFilter(item.key)}
            >
              {item.label} {item.count}
            </button>
          ))}
        </div>
        <Input
          aria-label="새가족 검색"
          placeholder="이름 · 연락처 · 담당자 · 인도자로 찾기"
          startContent={
            <MagnifyingGlassIcon className="size-4 text-gray-400" />
          }
          value={keyword}
          onValueChange={setKeyword}
        />
        <Notice>{message}</Notice>
        <Notice tone="error">{actionError}</Notice>
      </div>

      <AdminListState
        emptyText={
          newcomers.length
            ? "조건에 맞는 새가족이 없어요."
            : "아직 등록한 새가족이 없어요. 오른쪽 위 '새가족 등록'으로 시작해요."
        }
        errorMessage={errorMessage}
        isEmpty={visibleList.length === 0}
        isLoading={isLoading}
      />

      <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
        {visibleList.map((row) => {
          const stage = getStageInfo(row.stage);
          const nextStage = getNextStage(row.stage);
          const caretaker = row.caretaker_id
            ? memberById.get(row.caretaker_id)
            : undefined;
          const department = row.department_id
            ? departmentById.get(row.department_id)
            : undefined;
          const due = isDue(row, today);
          const stageIndex = NEWCOMER_STAGE_LIST.findIndex(
            (item) => item.key === row.stage,
          );

          return (
            <Card key={row.id} className="w-full">
              <CardBody className="gap-2">
                <button
                  className="flex flex-col gap-2 text-left"
                  type="button"
                  onClick={() => openEdit(row)}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <p className="font-semibold text-gray-800 dark:text-gray-50">
                      {row.name}
                      <span className="pl-1 text-xs font-normal text-gray-400">
                        {[
                          row.gender ? GENDER_LABEL[row.gender] : "",
                          row.birth_year ? `${row.birth_year}년생` : "",
                          row.member_id ? "앱 가입" : "",
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </p>
                    <Chip color={stage.color} size="sm" variant="flat">
                      {stage.label}
                    </Chip>
                  </div>
                  <div
                    aria-label={`정착 단계 ${stageIndex + 1}/${NEWCOMER_STAGE_LIST.length}`}
                    className="flex w-full gap-1"
                  >
                    {NEWCOMER_STAGE_LIST.map((item, index) => (
                      <span
                        key={item.key}
                        className={clsx(
                          "h-1.5 flex-1 rounded-full",
                          index <= stageIndex
                            ? "bg-[#005197] dark:bg-blue-400"
                            : "bg-gray-200 dark:bg-slate-700",
                        )}
                      />
                    ))}
                  </div>
                  <dl className="grid w-full grid-cols-2 gap-x-3 gap-y-0.5 text-xs text-gray-500 dark:text-gray-400">
                    <dt className="sr-only">첫 방문</dt>
                    <dd className="col-span-2">
                      첫 방문 {formatDate(row.first_visit_date)} (
                      {daysBetween(row.first_visit_date, today)}일째)
                    </dd>
                    <dt className="sr-only">담당자</dt>
                    <dd>담당 {caretaker?.name ?? "미정"}</dd>
                    <dt className="sr-only">부서</dt>
                    <dd>부서 {department?.name ?? "-"}</dd>
                    <dt className="sr-only">다음 연락</dt>
                    <dd
                      className={clsx(
                        due && "font-semibold text-red-500 dark:text-red-300",
                      )}
                    >
                      {row.stage === "settled"
                        ? `정착 ${formatDate(row.settled_date)}`
                        : `다음 연락 ${row.next_contact_date ? formatDate(row.next_contact_date) : "-"}`}
                    </dd>
                  </dl>
                </button>
                {nextStage && (
                  <div className="flex justify-end">
                    <Button
                      radius="full"
                      size="sm"
                      variant="flat"
                      onPress={() => handleAdvance(row)}
                    >
                      다음 단계: {getStageInfo(nextStage).label} →
                    </Button>
                  </div>
                )}
              </CardBody>
            </Card>
          );
        })}
      </div>

      <Modal
        isOpen={editingId !== null}
        placement="center"
        scrollBehavior="inside"
        size="2xl"
        onClose={() => setEditingId(null)}
      >
        <ModalContent>
          <ModalHeader className="flex flex-col">
            {editingId ? `${editing?.name ?? form.name} 님` : "새가족 등록"}
            {editing && (
              <span className="text-xs font-normal text-gray-400">
                등록 {formatDate(editing.created_at)} · 마지막 수정{" "}
                {formatDate(editing.updated_at)}
              </span>
            )}
          </ModalHeader>
          <ModalBody className="gap-3">
            <form
              className="flex flex-col gap-3"
              id="newcomer-form"
              onSubmit={handleSubmit}
            >
              <div className="grid grid-cols-2 gap-3">
                <Input
                  isRequired
                  label="이름"
                  maxLength={30}
                  value={form.name}
                  onValueChange={(name) => setForm({ ...form, name })}
                />
                <Input
                  label="연락처"
                  maxLength={20}
                  type="tel"
                  value={form.phone ?? ""}
                  onValueChange={(phone) =>
                    setForm({ ...form, phone: textOrNull(phone) })
                  }
                />
                <Select
                  label="성별"
                  selectedKeys={[form.gender ?? "none"]}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      gender:
                        event.target.value === "male" ||
                        event.target.value === "female"
                          ? event.target.value
                          : null,
                    })
                  }
                >
                  <SelectItem key="none">선택 안 함</SelectItem>
                  <SelectItem key="male">남</SelectItem>
                  <SelectItem key="female">여</SelectItem>
                </Select>
                <Input
                  label="태어난 해"
                  max={2100}
                  min={1900}
                  placeholder="예: 1998"
                  type="number"
                  value={form.birth_year ? String(form.birth_year) : ""}
                  onValueChange={(value) =>
                    setForm({ ...form, birth_year: Number(value) || null })
                  }
                />
                <Input
                  isRequired
                  label="첫 방문일"
                  type="date"
                  value={form.first_visit_date}
                  onValueChange={(first_visit_date) =>
                    setForm({ ...form, first_visit_date })
                  }
                />
                <Input
                  label="인도한 사람"
                  maxLength={30}
                  placeholder="누구 소개로 왔나요?"
                  value={form.invited_by ?? ""}
                  onValueChange={(invitedBy) =>
                    setForm({ ...form, invited_by: textOrNull(invitedBy) })
                  }
                />
              </div>

              <div>
                <p className="pb-1 text-xs text-color_text_highlight">
                  정착 단계
                </p>
                <div className="flex flex-wrap gap-1">
                  {NEWCOMER_STAGE_LIST.map((stage) => (
                    <button
                      key={stage.key}
                      className={clsx(
                        "rounded-full px-3 py-1 text-xs transition-colors",
                        form.stage === stage.key
                          ? "bg-[#005197] font-semibold text-white"
                          : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-slate-800 dark:text-gray-300",
                      )}
                      title={stage.description}
                      type="button"
                      onClick={() => setForm(withStageDates(form, stage.key))}
                    >
                      {stage.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Select
                  description={
                    members.length
                      ? undefined
                      : "회원 목록을 불러오지 못했어요."
                  }
                  label="담당자"
                  selectedKeys={[form.caretaker_id ?? "none"]}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      caretaker_id:
                        !event.target.value || event.target.value === "none"
                          ? null
                          : event.target.value,
                    })
                  }
                >
                  {[
                    { id: "none", name: "미정" },
                    ...members.filter((member) => member.id !== form.member_id),
                  ].map((member) => (
                    <SelectItem key={member.id}>{member.name}</SelectItem>
                  ))}
                </Select>
                <Select
                  label="배치 부서"
                  selectedKeys={[form.department_id ?? "none"]}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      department_id:
                        !event.target.value || event.target.value === "none"
                          ? null
                          : event.target.value,
                    })
                  }
                >
                  {[{ id: "none", name: "아직 없음" }, ...departments].map(
                    (row) => (
                      <SelectItem key={row.id}>{row.name}</SelectItem>
                    ),
                  )}
                </Select>
                <Input
                  label="다음 연락일"
                  type="date"
                  value={form.next_contact_date ?? ""}
                  onValueChange={(value) =>
                    setForm({ ...form, next_contact_date: value || null })
                  }
                />
                <Input
                  label="교육 수료일"
                  type="date"
                  value={form.education_done_date ?? ""}
                  onValueChange={(value) =>
                    setForm({ ...form, education_done_date: value || null })
                  }
                />
              </div>
              <Textarea
                label="메모"
                maxLength={1000}
                minRows={2}
                placeholder="기도제목, 관심사, 챙길 점 등"
                value={form.memo ?? ""}
                onValueChange={(memo) =>
                  setForm({ ...form, memo: textOrNull(memo) })
                }
              />
              <Notice tone="error">{formError}</Notice>
            </form>

            {editing && <NoteSection newcomerId={editing.id} />}
          </ModalBody>
          <ModalFooter className="justify-between">
            {editing ? (
              <Button color="danger" variant="light" onPress={handleDelete}>
                삭제
              </Button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <Button variant="flat" onPress={() => setEditingId(null)}>
                닫기
              </Button>
              <Button
                color="primary"
                form="newcomer-form"
                isDisabled={!form.name.trim() || !form.first_visit_date}
                isLoading={isSaving}
                type="submit"
              >
                {editingId ? "저장" : "등록"}
              </Button>
            </div>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  );
}

/** 새가족 한 사람의 돌봄 기록 (연락 · 만남 · 교육 메모) */
function NoteSection({ newcomerId }: { newcomerId: string }) {
  const [noteList, setNoteList] = useState<NewcomerNoteRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [kind, setKind] = useState<NewcomerNoteKind>("call");
  const [content, setContent] = useState("");
  const [noteDate, setNoteDate] = useState(getTodayKey);
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let isActive = true;

    setIsLoading(true);
    fetchNewcomerNoteListApi(newcomerId)
      .then((list) => isActive && setNoteList(list))
      .catch((e: Error) => isActive && setError(e.message))
      .finally(() => isActive && setIsLoading(false));

    return () => {
      isActive = false;
    };
  }, [newcomerId]);

  const handleAdd = async () => {
    if (!content.trim()) return;
    setIsSaving(true);
    setError("");
    try {
      const saved = await createNewcomerNoteApi({
        newcomer_id: newcomerId,
        kind,
        content: content.trim(),
        note_date: noteDate,
      });

      setNoteList((list) =>
        [saved, ...list].sort((a, b) => b.note_date.localeCompare(a.note_date)),
      );
      setContent("");
    } catch (e) {
      setError((e as Error).message);
    }
    setIsSaving(false);
  };

  const handleDelete = async (note: NewcomerNoteRow) => {
    if (!confirmAction("이 기록을 지울까요?")) return;
    try {
      await deleteNewcomerNoteApi(note.id);
      setNoteList((list) => list.filter((item) => item.id !== note.id));
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <section className="flex flex-col gap-2 border-t border-gray-100 pt-3 dark:border-slate-800">
      <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">
        돌봄 기록 {noteList.length ? `${noteList.length}개` : ""}
      </p>
      <div className="flex flex-col gap-2 rounded-xl bg-gray-50 p-3 dark:bg-slate-800/60">
        <div className="flex flex-wrap items-center gap-1">
          {NEWCOMER_NOTE_KIND_LIST.map((item) => (
            <button
              key={item.key}
              className={clsx(
                "rounded-full px-2.5 py-1 text-xs",
                kind === item.key
                  ? "bg-[#005197] text-white"
                  : "bg-white text-gray-600 dark:bg-slate-700 dark:text-gray-300",
              )}
              type="button"
              onClick={() => setKind(item.key)}
            >
              {item.emoji} {item.label}
            </button>
          ))}
          <input
            aria-label="기록 날짜"
            className="ml-auto rounded-lg bg-white px-2 py-1 text-xs dark:bg-slate-700"
            type="date"
            value={noteDate}
            onChange={(event) => setNoteDate(event.target.value)}
          />
        </div>
        <Textarea
          aria-label="기록 내용"
          maxLength={1000}
          minRows={2}
          placeholder="예: 환영 문자 보냄, 다음 주 점심 약속"
          value={content}
          onValueChange={setContent}
        />
        <Button
          className="self-end"
          color="primary"
          isDisabled={!content.trim() || !noteDate}
          isLoading={isSaving}
          size="sm"
          onPress={handleAdd}
        >
          기록 추가
        </Button>
      </div>
      <Notice tone="error">{error}</Notice>
      {isLoading ? (
        <p className="py-2 text-center text-xs text-gray-400">
          불러오는 중이에요
        </p>
      ) : noteList.length === 0 ? (
        <p className="py-2 text-center text-xs text-gray-400">
          아직 기록이 없어요.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {noteList.map((note) => {
            const info =
              NEWCOMER_NOTE_KIND_LIST.find((item) => item.key === note.kind) ??
              NEWCOMER_NOTE_KIND_LIST[3];

            return (
              <li
                key={note.id}
                className="flex items-start justify-between gap-2 rounded-xl border border-gray-100 px-3 py-2 dark:border-slate-800"
              >
                <div>
                  <p className="text-[11px] text-gray-400">
                    {info.emoji} {info.label} · {formatDate(note.note_date)}
                  </p>
                  <p className="whitespace-pre-line text-sm text-gray-800 dark:text-gray-100">
                    {note.content}
                  </p>
                </div>
                <Button
                  color="danger"
                  size="sm"
                  variant="light"
                  onPress={() => handleDelete(note)}
                >
                  삭제
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
