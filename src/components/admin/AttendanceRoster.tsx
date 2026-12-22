"use client";

import { useMemo, useState } from "react";
import { Card, CardBody, Checkbox, Input } from "@heroui/react";
import { MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import clsx from "clsx";

import { AdminMember } from "@/apis/adminApi";
import { DepartmentRow } from "@/apis/departmentApi";

type AttendanceMethod = "self" | "admin" | "qr";

const NO_DEPARTMENT_ID = "none";

const METHOD_LABEL: Record<AttendanceMethod, string> = {
  qr: "QR",
  self: "본인 체크",
  admin: "임원 체크",
};

/** 모임 하나의 출석 명단. 이름으로 찾고 부서별로 나눠 본다. */
export default function AttendanceRoster({
  memberList,
  departmentList,
  methodByMember,
  onToggle,
}: {
  memberList: AdminMember[];
  departmentList: DepartmentRow[];
  /** 출석한 회원 id → 출석한 방법 */
  methodByMember: Map<string, AttendanceMethod>;
  onToggle: (memberId: string, isChecked: boolean) => void;
}) {
  const [keyword, setKeyword] = useState("");
  /** "" 이면 모든 부서 */
  const [departmentId, setDepartmentId] = useState("");

  const groupList = useMemo(() => {
    const knownIdSet = new Set(departmentList.map((row) => row.id));

    return [
      ...departmentList.map((row) => ({
        id: row.id,
        name: row.name,
        memberList: memberList.filter((m) => m.department_id === row.id),
      })),
      {
        id: NO_DEPARTMENT_ID,
        name: departmentList.length ? "부서 없음" : "회원",
        memberList: memberList.filter(
          (m) => !m.department_id || !knownIdSet.has(m.department_id),
        ),
      },
    ].filter((group) => group.memberList.length > 0);
  }, [memberList, departmentList]);

  const word = keyword.trim().toLowerCase();
  const visibleGroupList = groupList
    .filter((group) => !departmentId || group.id === departmentId)
    .map((group) => ({
      ...group,
      visibleList: group.memberList.filter((member) =>
        member.name.toLowerCase().includes(word),
      ),
    }))
    .filter((group) => group.visibleList.length > 0);

  const getCountText = (list: AdminMember[]) =>
    `${list.filter((member) => methodByMember.has(member.id)).length}/${list.length}`;

  if (memberList.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-default-600">
        가입한 회원이 없어요.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <Input
        isClearable
        aria-label="출석 명단에서 이름 찾기"
        placeholder="이름으로 찾기"
        startContent={<MagnifyingGlassIcon className="size-4 text-gray-400" />}
        value={keyword}
        onValueChange={setKeyword}
      />
      {groupList.length > 1 && (
        <div aria-label="부서" className="flex flex-wrap gap-1.5" role="group">
          {[{ id: "", name: "전체", memberList }, ...groupList].map((group) => (
            <button
              key={group.id}
              aria-pressed={departmentId === group.id}
              className={clsx(
                "rounded-full px-3 py-1.5 text-[13px] transition-colors",
                departmentId === group.id
                  ? "bg-primary font-semibold text-white"
                  : "bg-content1 text-default-600 shadow-small hover:bg-content2",
              )}
              type="button"
              onClick={() => setDepartmentId(group.id)}
            >
              {group.name} {getCountText(group.memberList)}
            </button>
          ))}
        </div>
      )}

      {visibleGroupList.length === 0 && (
        <p className="py-6 text-center text-sm text-default-600">
          조건에 맞는 회원이 없어요.
        </p>
      )}
      {visibleGroupList.map((group) => (
        <Card key={group.id} className="w-full">
          <CardBody>
            <h3 className="pb-1 text-[13px] font-semibold text-default-600">
              {group.name}
              <span className="pl-1.5 font-normal">
                {getCountText(group.memberList)}명 출석
              </span>
            </h3>
            <ul className="grid gap-1 sm:grid-cols-2">
              {group.visibleList.map((member) => {
                const method = methodByMember.get(member.id);

                return (
                  <li key={member.id} className="py-1">
                    <Checkbox
                      isSelected={Boolean(method)}
                      onValueChange={(isChecked) =>
                        onToggle(member.id, isChecked)
                      }
                    >
                      <span className="text-[15px]">{member.name}</span>
                      {method && (
                        <span className="ml-1.5 text-xs text-default-500">
                          {METHOD_LABEL[method]}
                        </span>
                      )}
                    </Checkbox>
                  </li>
                );
              })}
            </ul>
          </CardBody>
        </Card>
      ))}
    </div>
  );
}
