"use client";

import { FormEvent, useState } from "react";
import { Button, Card, CardBody, Chip, Input, Switch } from "@heroui/react";
import { ArrowDownIcon, ArrowUpIcon } from "@heroicons/react/24/outline";
import clsx from "clsx";

import {
  AdminMember,
  MemberGrade,
  adminDelete,
  adminInsert,
  adminUpdate,
  eq,
  fetchAdminDepartmentListApi,
  fetchAdminMemberListApi,
  fetchMemberGradeListApi,
} from "@/apis/adminApi";
import {
  DEPARTMENT_COLOR_CLASS,
  DEPARTMENT_COLOR_LIST,
  DepartmentColor,
  DepartmentRow,
  clearChannelListCache,
} from "@/apis/departmentApi";
import {
  AdminListState,
  AdminTitle,
  Notice,
  confirmAction,
  useAdminData,
} from "@/components/admin/AdminUi";

type DepartmentForm = {
  id: string;
  name: string;
  description: string;
  emoji: string;
  color: DepartmentColor;
};

const EMPTY_DEPARTMENT: DepartmentForm = {
  id: "",
  name: "",
  description: "",
  emoji: "👥",
  color: "sky",
};

const EMPTY_GRADE = { id: "", name: "", description: "" };

/** 순서를 바꾼 목록의 sort_order 를 1, 2, 3 ... 으로 다시 저장한다. */
const saveOrder = async (table: string, idList: string[]) => {
  await Promise.all(
    idList.map((id, index) =>
      adminUpdate(table, eq("id", id), { sort_order: index + 1 }),
    ),
  );
};

const move = <T,>(list: T[], index: number, delta: number) => {
  const next = [...list];
  const target = index + delta;

  if (target < 0 || target >= next.length) return list;
  [next[index], next[target]] = [next[target], next[index]];

  return next;
};

export default function AdminOrganizationPage() {
  const departments = useAdminData<DepartmentRow[]>(
    fetchAdminDepartmentListApi,
    [],
  );
  const grades = useAdminData<MemberGrade[]>(fetchMemberGradeListApi, []);
  const members = useAdminData<AdminMember[]>(fetchAdminMemberListApi, []);
  const [departmentForm, setDepartmentForm] =
    useState<DepartmentForm>(EMPTY_DEPARTMENT);
  const [gradeForm, setGradeForm] = useState(EMPTY_GRADE);
  const [message, setMessage] = useState("");
  const [actionError, setActionError] = useState("");

  const countBy = (key: "department_id" | "grade_ids", id: string) =>
    members.data.filter((member) =>
      key === "grade_ids"
        ? member.grade_ids.includes(id)
        : member.department_id === id,
    ).length;

  const run = async (action: () => Promise<unknown>, done: string) => {
    setActionError("");
    setMessage("");
    try {
      await action();
      setMessage(done);
    } catch (error) {
      setActionError((error as Error).message);
    }
  };

  /* ── 부서 ── */

  const handleDepartmentSubmit = (event: FormEvent) => {
    event.preventDefault();
    const body = {
      name: departmentForm.name.trim(),
      description: departmentForm.description.trim() || null,
      emoji: departmentForm.emoji.trim() || "👥",
      color: departmentForm.color,
    };

    run(
      async () => {
        if (departmentForm.id) {
          await adminUpdate("departments", eq("id", departmentForm.id), body);
        } else {
          await adminInsert("departments", {
            ...body,
            sort_order: departments.data.length + 1,
          });
        }
        clearChannelListCache();
        setDepartmentForm(EMPTY_DEPARTMENT);
        await departments.reload();
      },
      departmentForm.id
        ? "부서를 고쳤어요."
        : "부서를 추가했어요. 부서 채널도 함께 생겨요.",
    );
  };

  const moveDepartment = (index: number, delta: number) => {
    const next = move(departments.data, index, delta);

    departments.setData(next);
    run(async () => {
      await saveOrder(
        "departments",
        next.map((row) => row.id),
      );
      clearChannelListCache();
    }, "순서를 바꿨어요.");
  };

  const toggleDepartment = (row: DepartmentRow) =>
    run(
      async () => {
        await adminUpdate("departments", eq("id", row.id), {
          is_active: !row.is_active,
        });
        clearChannelListCache();
        await departments.reload();
      },
      row.is_active
        ? `${row.name}을(를) 숨겼어요. 채널 목록에서 빠지고 글은 남아 있어요.`
        : `${row.name}을(를) 다시 보이게 했어요.`,
    );

  const deleteDepartment = (row: DepartmentRow) => {
    if (
      !confirmAction(
        `${row.name}을(를) 지울까요? 이 부서 회원은 '부서 없음'이 되고, 부서 채널 글은 볼 수 없게 돼요. 이름만 바뀌는 거라면 지우지 말고 '수정'을 써 주세요.`,
      )
    ) {
      return;
    }
    run(async () => {
      await adminDelete("departments", eq("id", row.id));
      clearChannelListCache();
      await Promise.all([departments.reload(), members.reload()]);
    }, "부서를 지웠어요.");
  };

  /* ── 등급 ── */

  const handleGradeSubmit = (event: FormEvent) => {
    event.preventDefault();
    const body = {
      name: gradeForm.name.trim(),
      description: gradeForm.description.trim() || null,
    };

    run(
      async () => {
        if (gradeForm.id) {
          await adminUpdate("member_grades", eq("id", gradeForm.id), body);
        } else {
          await adminInsert("member_grades", {
            ...body,
            sort_order: grades.data.length + 1,
          });
        }
        setGradeForm(EMPTY_GRADE);
        await grades.reload();
      },
      gradeForm.id ? "등급을 고쳤어요." : "등급을 추가했어요.",
    );
  };

  const moveGrade = (index: number, delta: number) => {
    const next = move(grades.data, index, delta);

    grades.setData(next);
    run(
      () =>
        saveOrder(
          "member_grades",
          next.map((row) => row.id),
        ),
      "순서를 바꿨어요.",
    );
  };

  const deleteGrade = (row: MemberGrade) => {
    if (
      !confirmAction(
        `'${row.name}' 등급을 지울까요? 이 등급 회원은 '등급 없음'이 돼요.`,
      )
    ) {
      return;
    }
    run(async () => {
      await adminDelete("member_grades", eq("id", row.id));
      await Promise.all([grades.reload(), members.reload()]);
    }, "등급을 지웠어요.");
  };

  return (
    <div className="pb-8">
      <div className="flex flex-col gap-2 pb-3">
        <Notice>{message}</Notice>
        <Notice tone="error">{actionError}</Notice>
      </div>

      <div className="lg:grid lg:grid-cols-2 lg:gap-8">
        {/* 부서 */}
        <section>
          <AdminTitle
            description="해마다 바뀌는 부서 이름을 여기서 고쳐요. 부서마다 부서 채널이 하나씩 있어요."
            title="부서"
          />
          <Card className="w-full">
            <CardBody>
              <form
                className="flex flex-col gap-3"
                onSubmit={handleDepartmentSubmit}
              >
                <div className="grid grid-cols-[72px_1fr] gap-2">
                  <Input
                    label="아이콘"
                    maxLength={4}
                    value={departmentForm.emoji}
                    onValueChange={(emoji) =>
                      setDepartmentForm({ ...departmentForm, emoji })
                    }
                  />
                  <Input
                    isRequired
                    label="부서 이름"
                    maxLength={20}
                    placeholder="예: 사랑부"
                    value={departmentForm.name}
                    onValueChange={(name) =>
                      setDepartmentForm({ ...departmentForm, name })
                    }
                  />
                </div>
                <Input
                  label="한 줄 소개 (채널 설명)"
                  maxLength={100}
                  value={departmentForm.description}
                  onValueChange={(description) =>
                    setDepartmentForm({ ...departmentForm, description })
                  }
                />
                <div className="flex flex-wrap gap-1.5">
                  {DEPARTMENT_COLOR_LIST.map((color) => (
                    <button
                      key={color}
                      aria-label={`${color} 색`}
                      className={clsx(
                        "size-7 rounded-full border-2",
                        DEPARTMENT_COLOR_CLASS[color],
                        departmentForm.color === color
                          ? "border-gray-700 dark:border-white"
                          : "border-transparent",
                      )}
                      type="button"
                      onClick={() =>
                        setDepartmentForm({ ...departmentForm, color })
                      }
                    />
                  ))}
                </div>
                <div className="flex gap-2">
                  {departmentForm.id && (
                    <Button
                      className="flex-1"
                      variant="flat"
                      onPress={() => setDepartmentForm(EMPTY_DEPARTMENT)}
                    >
                      취소
                    </Button>
                  )}
                  <Button
                    className="flex-1"
                    color="primary"
                    isDisabled={!departmentForm.name.trim()}
                    type="submit"
                  >
                    {departmentForm.id ? "고친 내용 저장" : "부서 추가"}
                  </Button>
                </div>
              </form>
            </CardBody>
          </Card>

          <div className="flex flex-col gap-2 pt-3">
            <AdminListState
              emptyText="부서가 없어요."
              errorMessage={departments.errorMessage}
              isEmpty={departments.data.length === 0}
              isLoading={departments.isLoading}
            />
            {departments.data.map((row, index) => (
              <Card
                key={row.id}
                className={clsx("w-full", !row.is_active && "opacity-60")}
              >
                <CardBody className="flex flex-row items-center gap-2">
                  <div className="flex flex-col">
                    <button
                      aria-label="위로"
                      className="text-gray-400 disabled:opacity-30"
                      disabled={index === 0}
                      type="button"
                      onClick={() => moveDepartment(index, -1)}
                    >
                      <ArrowUpIcon className="size-4" />
                    </button>
                    <button
                      aria-label="아래로"
                      className="text-gray-400 disabled:opacity-30"
                      disabled={index === departments.data.length - 1}
                      type="button"
                      onClick={() => moveDepartment(index, 1)}
                    >
                      <ArrowDownIcon className="size-4" />
                    </button>
                  </div>
                  <span
                    className={clsx(
                      "flex size-10 shrink-0 items-center justify-center rounded-xl text-xl",
                      DEPARTMENT_COLOR_CLASS[row.color],
                    )}
                  >
                    {row.emoji}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate font-semibold text-gray-800 dark:text-gray-50">
                        {row.name}
                      </p>
                      <span className="text-xs text-gray-400">
                        {countBy("department_id", row.id)}명
                      </span>
                      {!row.is_active && (
                        <Chip size="sm" variant="flat">
                          숨김
                        </Chip>
                      )}
                    </div>
                    <p className="truncate text-xs text-gray-400">
                      {row.description}
                    </p>
                  </div>
                  <Switch
                    aria-label="채널 보이기"
                    isSelected={row.is_active}
                    size="sm"
                    onValueChange={() => toggleDepartment(row)}
                  />
                  <Button
                    size="sm"
                    variant="light"
                    onPress={() =>
                      setDepartmentForm({
                        id: row.id,
                        name: row.name,
                        description: row.description ?? "",
                        emoji: row.emoji,
                        color: row.color,
                      })
                    }
                  >
                    수정
                  </Button>
                  <Button
                    isIconOnly
                    color="danger"
                    size="sm"
                    variant="light"
                    onPress={() => deleteDepartment(row)}
                  >
                    ✕
                  </Button>
                </CardBody>
              </Card>
            ))}
          </div>
        </section>

        {/* 등급 */}
        <section className="pt-8 lg:pt-0">
          <AdminTitle
            description="회원 등급 이름을 정해요. (예: 새가족, 정회원, 임원) 나중에 등급마다 관리자 메뉴 권한을 다르게 줄 수 있게 준비해 뒀어요."
            title="회원 등급"
          />
          <Card className="w-full">
            <CardBody>
              <form
                className="flex flex-col gap-3"
                onSubmit={handleGradeSubmit}
              >
                <Input
                  isRequired
                  label="등급 이름"
                  maxLength={20}
                  placeholder="예: 정회원"
                  value={gradeForm.name}
                  onValueChange={(name) => setGradeForm({ ...gradeForm, name })}
                />
                <Input
                  label="설명 (선택)"
                  maxLength={100}
                  value={gradeForm.description}
                  onValueChange={(description) =>
                    setGradeForm({ ...gradeForm, description })
                  }
                />
                <div className="flex gap-2">
                  {gradeForm.id && (
                    <Button
                      className="flex-1"
                      variant="flat"
                      onPress={() => setGradeForm(EMPTY_GRADE)}
                    >
                      취소
                    </Button>
                  )}
                  <Button
                    className="flex-1"
                    color="primary"
                    isDisabled={!gradeForm.name.trim()}
                    type="submit"
                  >
                    {gradeForm.id ? "고친 내용 저장" : "등급 추가"}
                  </Button>
                </div>
              </form>
            </CardBody>
          </Card>

          <div className="flex flex-col gap-2 pt-3">
            <AdminListState
              emptyText="아직 등급이 없어요. 위에서 추가하면 회원 화면에서 등급을 정할 수 있어요."
              errorMessage={grades.errorMessage}
              isEmpty={grades.data.length === 0}
              isLoading={grades.isLoading}
            />
            {grades.data.map((row, index) => (
              <Card key={row.id} className="w-full">
                <CardBody className="flex flex-row items-center gap-2">
                  <div className="flex flex-col">
                    <button
                      aria-label="위로"
                      className="text-gray-400 disabled:opacity-30"
                      disabled={index === 0}
                      type="button"
                      onClick={() => moveGrade(index, -1)}
                    >
                      <ArrowUpIcon className="size-4" />
                    </button>
                    <button
                      aria-label="아래로"
                      className="text-gray-400 disabled:opacity-30"
                      disabled={index === grades.data.length - 1}
                      type="button"
                      onClick={() => moveGrade(index, 1)}
                    >
                      <ArrowDownIcon className="size-4" />
                    </button>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate font-semibold text-gray-800 dark:text-gray-50">
                        {row.name}
                      </p>
                      <span className="text-xs text-gray-400">
                        {countBy("grade_ids", row.id)}명
                      </span>
                    </div>
                    {row.description && (
                      <p className="truncate text-xs text-gray-400">
                        {row.description}
                      </p>
                    )}
                  </div>
                  <Button
                    size="sm"
                    variant="light"
                    onPress={() =>
                      setGradeForm({
                        id: row.id,
                        name: row.name,
                        description: row.description ?? "",
                      })
                    }
                  >
                    수정
                  </Button>
                  <Button
                    isIconOnly
                    color="danger"
                    size="sm"
                    variant="light"
                    onPress={() => deleteGrade(row)}
                  >
                    ✕
                  </Button>
                </CardBody>
              </Card>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
