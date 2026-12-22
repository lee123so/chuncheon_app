"use client";

import Link from "next/link";
import { ReactNode, useEffect, useMemo, useState } from "react";
import { Button, Input } from "@heroui/react";
import {
  CheckIcon,
  ExclamationTriangleIcon,
  SparklesIcon,
} from "@heroicons/react/24/outline";
import clsx from "clsx";

import { CarHeader, NameAvatar } from "@/components/carpool/CarpoolUi";
import PageHeader from "@/components/common/PageHeader";
import Section from "@/components/ui/Section";
import {
  CarpoolCar,
  CarpoolMember,
  CarpoolPlan,
  CarpoolSession,
  deleteCarpoolPlanApi,
  fetchCarpoolSessionListApi,
  fetchCarpoolMemberListApi,
  fetchCarpoolPlanListApi,
  getAutoAssignedCarList,
  getPassengerCapacity,
  isCarpoolConnected,
  saveCarpoolPlanApi,
} from "@/apis/carpoolApi";

const DEFAULT_SEATS = 5;
const SUNDAY = 7;
const UNASSIGNED = "";

/** 다가오는 주일 날짜 (오늘이 주일이면 오늘) */
const getNextSunday = () => {
  const date = new Date();

  date.setDate(date.getDate() + ((SUNDAY - date.getDay()) % SUNDAY));

  return date.toLocaleDateString("sv-SE");
};

const getEmptyForm = () => ({
  id: undefined as string | undefined,
  title: "주일 말씀",
  serviceDate: getNextSunday(),
  meetingPlace: "",
  memo: "",
  isPublished: false,
});

export default function AdminCarpoolPage() {
  /** 가입한 전체 회원. 실제 배정 대상은 고른 출석 모임에 출석한 사람만이다. */
  const [allMemberList, setAllMemberList] = useState<CarpoolMember[]>([]);
  const [sessionList, setSessionList] = useState<CarpoolSession[]>([]);
  const [sessionId, setSessionId] = useState("");
  const [isSample, setIsSample] = useState(false);
  const [planList, setPlanList] = useState<CarpoolPlan[]>([]);
  const [form, setForm] = useState(getEmptyForm);
  const [driverIdList, setDriverIdList] = useState<string[]>([]);
  const [riderIdList, setRiderIdList] = useState<string[]>([]);
  /** 탈 사람 id → 운전자 id ("" 이면 미배정) */
  const [assignment, setAssignment] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const selectedSession = sessionList.find((item) => item.id === sessionId);
  // Supabase 가 연결되어 있으면 고른 모임에 출석한 사람만 카풀 대상이다.
  // (체험 모드에는 출석 기록이 없어서 전체 명단을 쓴다)
  const memberList = useMemo(
    () =>
      isCarpoolConnected
        ? allMemberList.filter((member) =>
            selectedSession?.attendeeIdList.includes(member.id),
          )
        : allMemberList,
    [allMemberList, selectedSession],
  );

  const memberById = useMemo(
    () => new Map(memberList.map((member) => [member.id, member])),
    [memberList],
  );

  const setNewPlan = (nextMemberList: CarpoolMember[]) => {
    setForm(getEmptyForm());
    setDriverIdList(
      nextMemberList
        .filter((member) => member.hasCar)
        .map((member) => member.id),
    );
    setRiderIdList(
      nextMemberList
        .filter((member) => !member.hasCar)
        .map((member) => member.id),
    );
    setAssignment({});
    setMessage("");
    setErrorMessage("");
  };

  /** 출석 모임을 고르면 그 모임 출석자로 새 편성을 시작한다. */
  const selectSession = (
    session: CarpoolSession | undefined,
    members: CarpoolMember[] = allMemberList,
  ) => {
    setSessionId(session?.id ?? "");
    setNewPlan(
      session
        ? members.filter((member) => session.attendeeIdList.includes(member.id))
        : [],
    );
    if (session) {
      setForm((prev) => ({
        ...prev,
        title: session.title,
        serviceDate: session.sessionDate,
      }));
    }
  };

  const resetPlan = () =>
    isCarpoolConnected
      ? selectSession(selectedSession)
      : setNewPlan(memberList);

  useEffect(() => {
    const handleLoad = async () => {
      try {
        const [memberResult, nextPlanList, nextSessionList] = await Promise.all(
          [
            fetchCarpoolMemberListApi(),
            fetchCarpoolPlanListApi(),
            fetchCarpoolSessionListApi(),
          ],
        );

        setAllMemberList(memberResult.memberList);
        setIsSample(memberResult.isSample);
        setPlanList(nextPlanList);
        setSessionList(nextSessionList);
        if (isCarpoolConnected) {
          selectSession(nextSessionList[0], memberResult.memberList);
        } else {
          setNewPlan(memberResult.memberList);
        }
      } catch (error) {
        setErrorMessage((error as Error).message);
      }
    };

    handleLoad();
  }, []);

  const carList: CarpoolCar[] = driverIdList.map((driverId) => {
    const driver = memberById.get(driverId);

    return {
      driverId,
      driverName: driver?.name ?? "",
      seats: driver?.carSeats ?? DEFAULT_SEATS,
      passengerList: riderIdList
        .filter((riderId) => assignment[riderId] === driverId)
        .map((riderId) => ({
          id: riderId,
          name: memberById.get(riderId)?.name ?? "",
        })),
    };
  });
  const unassignedIdList = riderIdList.filter(
    (riderId) => !driverIdList.includes(assignment[riderId] ?? UNASSIGNED),
  );
  const totalCapacity = carList.reduce(
    (sum, car) => sum + getPassengerCapacity(car),
    0,
  );

  const handleToggleDriver = (id: string) => {
    setDriverIdList((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
    setRiderIdList((prev) => prev.filter((item) => item !== id));
  };

  const handleToggleRider = (id: string) => {
    setRiderIdList((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
    setDriverIdList((prev) => prev.filter((item) => item !== id));
  };

  const handleAutoAssign = () => {
    const { carList: nextCarList, leftoverList } = getAutoAssignedCarList(
      carList,
      riderIdList.map((id) => ({ id, name: memberById.get(id)?.name ?? "" })),
    );
    const nextAssignment: Record<string, string> = {};

    nextCarList.forEach((car) =>
      car.passengerList.forEach((passenger) => {
        nextAssignment[passenger.id] = car.driverId;
      }),
    );
    setAssignment(nextAssignment);
    setMessage(
      leftoverList.length
        ? `자리가 모자라 ${leftoverList.length}명은 배정하지 못했어요.`
        : "모두 배정했어요. 필요하면 아래에서 바꿔 주세요.",
    );
  };

  const handleEditPlan = (plan: CarpoolPlan) => {
    // 편성은 그 모임 출석자로만 짠다. 명단에 없는 사람(결석·탈퇴)은 빼고 불러온다.
    const planSession = sessionList.find(
      (item) => item.id === plan.attendanceSessionId,
    );
    const attendeeIdList = isCarpoolConnected
      ? (planSession?.attendeeIdList ?? [])
      : allMemberList.map((member) => member.id);

    if (isCarpoolConnected) setSessionId(planSession?.id ?? "");

    const nextAssignment: Record<string, string> = {};

    plan.carList
      .filter((car) => attendeeIdList.includes(car.driverId))
      .forEach((car) =>
        car.passengerList
          .filter((passenger) => attendeeIdList.includes(passenger.id))
          .forEach((passenger) => {
            nextAssignment[passenger.id] = car.driverId;
          }),
      );
    setForm({
      id: plan.id,
      title: plan.title,
      serviceDate: plan.serviceDate,
      meetingPlace: plan.meetingPlace,
      memo: plan.memo,
      isPublished: plan.isPublished,
    });
    setDriverIdList(
      plan.carList
        .map((car) => car.driverId)
        .filter((id) => attendeeIdList.includes(id)),
    );
    setRiderIdList(Object.keys(nextAssignment));
    setAssignment(nextAssignment);
    setMessage("");
    setErrorMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSave = async (isPublished: boolean) => {
    if (!form.title.trim() || !form.serviceDate) {
      setErrorMessage("모임 이름과 날짜를 적어 주세요.");

      return;
    }
    const overCar = carList.find(
      (car) => car.passengerList.length > getPassengerCapacity(car),
    );

    if (overCar) {
      setErrorMessage(`${overCar.driverName}님 차에 자리가 모자라요.`);

      return;
    }

    setIsSaving(true);
    setErrorMessage("");
    try {
      const saved = await saveCarpoolPlanApi({
        ...form,
        title: form.title.trim(),
        carList,
        isPublished,
        attendanceSessionId: sessionId || null,
      });

      setForm((prev) => ({ ...prev, id: saved.id, isPublished }));
      setPlanList(await fetchCarpoolPlanListApi());
      setMessage(
        isPublished
          ? "게시했어요. 차량편성 화면에서 모두가 볼 수 있어요."
          : "초안으로 저장했어요. 회원에게는 아직 안 보여요.",
      );
    } catch (error) {
      setErrorMessage((error as Error).message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (plan: CarpoolPlan) => {
    try {
      await deleteCarpoolPlanApi(plan.id);
      setPlanList(await fetchCarpoolPlanListApi());
      if (form.id === plan.id) resetPlan();
    } catch (error) {
      setErrorMessage((error as Error).message);
    }
  };

  const driverCandidateList = memberList.filter((member) => member.hasCar);
  const riderCandidateList = memberList.filter(
    (member) => !driverIdList.includes(member.id),
  );
  const assignedCount = riderIdList.length - unassignedIdList.length;
  const lackSeats = riderIdList.length - totalCapacity;

  return (
    <>
      <PageHeader
        description="차량이 있는 회원에게 탈 사람을 배정해요."
        title="카풀 매칭"
      />

      {isSample && (
        <p className="mt-3 rounded-2xl bg-amber-50 px-4 py-3 text-[14px] text-amber-800 dark:bg-amber-900/30 dark:text-amber-200">
          아직 가입한 회원이 없어서 샘플 명단을 보여줘요.
        </p>
      )}

      {isCarpoolConnected && (
        <StepCard
          description="카풀은 고른 모임에 출석한 사람으로만 짜요. 빠진 사람이 있으면 출석 메뉴에서 체크해 주세요."
          step={0}
          title="어느 모임의 카풀인가요?"
        >
          {sessionList.length ? (
            <div className="flex flex-wrap gap-2">
              {sessionList.map((session) => (
                <ToggleButton
                  key={session.id}
                  isSelected={session.id === sessionId}
                  onPress={() => selectSession(session)}
                >
                  {session.sessionDate.slice(5).replace("-", "/")}{" "}
                  {session.title} · {session.attendeeIdList.length}명
                </ToggleButton>
              ))}
            </div>
          ) : (
            <p className="text-[15px] text-default-600">
              출석 받은 모임이 없어요.{" "}
              <Link className="text-primary underline" href="/admin/attendance">
                출석 메뉴
              </Link>
              에서 모임을 열고 출석을 받은 뒤에 카풀을 짜 주세요.
            </p>
          )}
        </StepCard>
      )}

      <StepCard
        action={
          form.id && (
            <span
              className={clsx(
                "rounded-full px-2.5 py-1 text-[13px] font-semibold",
                form.isPublished
                  ? "bg-success-50 text-success-700 dark:bg-success-100/20 dark:text-success"
                  : "bg-default-100 text-default-600",
              )}
            >
              {form.isPublished ? "게시 중" : "초안"}
            </span>
          )
        }
        step={1}
        title={form.id ? "편성 고치기" : "모임 정보"}
      >
        <div className="flex flex-col gap-3">
          <div className="flex gap-2">
            <Input
              label="모임 이름"
              value={form.title}
              onValueChange={(title) => setForm({ ...form, title })}
            />
            <Input
              label="날짜"
              type="date"
              value={form.serviceDate}
              onValueChange={(serviceDate) => setForm({ ...form, serviceDate })}
            />
          </div>
          <Input
            label="모이는 곳 (선택)"
            placeholder="예: 춘천역 2번 출구 9시 40분"
            value={form.meetingPlace}
            onValueChange={(meetingPlace) => setForm({ ...form, meetingPlace })}
          />
          <Input
            label="메모 (선택)"
            value={form.memo}
            onValueChange={(memo) => setForm({ ...form, memo })}
          />
        </div>
      </StepCard>

      <StepCard
        description="차가 있는 회원이에요. 이번에 운전할 사람만 골라 주세요."
        step={2}
        title={`운전할 사람 ${driverIdList.length}명`}
      >
        {driverCandidateList.length ? (
          <div className="flex flex-wrap gap-2">
            {driverCandidateList.map((member) => (
              <ToggleButton
                key={member.id}
                isSelected={driverIdList.includes(member.id)}
                onPress={() => handleToggleDriver(member.id)}
              >
                {member.name}
                <span className="font-normal opacity-70">
                  {member.carSeats ?? DEFAULT_SEATS}인승
                </span>
              </ToggleButton>
            ))}
          </div>
        ) : (
          <p className="text-[15px] text-default-600">
            {isCarpoolConnected
              ? "출석한 사람 중에 차가 있는 회원이 없어요."
              : "차가 있다고 가입한 회원이 아직 없어요."}
          </p>
        )}
      </StepCard>

      <StepCard
        description="카풀이 필요한 사람을 골라 주세요. 누르면 빠지고, 다시 누르면 들어가요."
        step={3}
        title={`탈 사람 ${riderIdList.length}명`}
      >
        <div className="mb-3 grid grid-cols-2 gap-2">
          <SummaryBox label="빈자리" value={`${totalCapacity}석`} />
          <SummaryBox
            isWarning={lackSeats > 0}
            label={lackSeats > 0 ? "자리 부족" : "남는 자리"}
            value={`${Math.abs(lackSeats)}석`}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {riderCandidateList.map((member) => (
            <ToggleButton
              key={member.id}
              isSelected={riderIdList.includes(member.id)}
              onPress={() => handleToggleRider(member.id)}
            >
              {member.name}
            </ToggleButton>
          ))}
        </div>
        <Button
          className="mt-4 w-full text-[16px] font-semibold"
          color="primary"
          isDisabled={!driverIdList.length || !riderIdList.length}
          size="lg"
          startContent={<SparklesIcon className="size-5" />}
          onPress={handleAutoAssign}
        >
          자동으로 배정하기
        </Button>
      </StepCard>

      <Section>
        <div className="flex items-end justify-between pb-2">
          <p className="app-group-label">차량별 배정</p>
          <span className="text-[14px] text-default-600">
            {assignedCount}/{riderIdList.length}명 배정
          </span>
        </div>

        {message && (
          <p className="mb-3 rounded-2xl bg-success-50 px-4 py-3 text-[14px] font-medium text-success-700 dark:bg-success-100/20 dark:text-success">
            {message}
          </p>
        )}

        <div className="flex flex-col gap-3">
          {Boolean(unassignedIdList.length) && (
            <div className="app-card border-2 border-warning p-4">
              <p className="flex items-center gap-1.5 text-[17px] font-bold text-warning-700 dark:text-warning">
                <ExclamationTriangleIcon className="size-5" />
                아직 차가 없는 사람 {unassignedIdList.length}명
              </p>
              <ul className="mt-2 divide-y divide-default-100">
                {unassignedIdList.map((riderId) => {
                  const name = memberById.get(riderId)?.name ?? "";

                  return (
                    <li key={riderId} className="flex items-center gap-3 py-2">
                      <NameAvatar name={name} />
                      <span className="flex-1 text-[16px] text-foreground">
                        {name}
                      </span>
                      <CarSelect
                        aria-label={`${name} 차량 고르기`}
                        value={UNASSIGNED}
                        onChange={(value) =>
                          setAssignment({ ...assignment, [riderId]: value })
                        }
                      >
                        <option value={UNASSIGNED}>차 고르기</option>
                        {carList.map((option) => (
                          <option key={option.driverId} value={option.driverId}>
                            {option.driverName}님 차
                          </option>
                        ))}
                      </CarSelect>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {carList.map((car) => (
            <div key={car.driverId} className="app-card p-4">
              <CarHeader
                capacity={getPassengerCapacity(car)}
                driverName={car.driverName}
                passengerCount={car.passengerList.length}
              />
              {car.passengerList.length ? (
                <ul className="mt-3 divide-y divide-default-100 border-t border-default-100">
                  {car.passengerList.map((passenger) => (
                    <li
                      key={passenger.id}
                      className="flex items-center gap-3 py-2"
                    >
                      <NameAvatar name={passenger.name} />
                      <span className="flex-1 text-[16px] text-foreground">
                        {passenger.name}
                      </span>
                      <CarSelect
                        aria-label={`${passenger.name} 차량 바꾸기`}
                        value={car.driverId}
                        onChange={(value) =>
                          setAssignment({
                            ...assignment,
                            [passenger.id]: value,
                          })
                        }
                      >
                        {carList.map((option) => (
                          <option key={option.driverId} value={option.driverId}>
                            {option.driverId === car.driverId
                              ? "다른 차로 옮기기"
                              : `${option.driverName}님 차`}
                          </option>
                        ))}
                        <option value={UNASSIGNED}>배정 빼기</option>
                      </CarSelect>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 border-t border-default-100 pt-3 text-[14px] text-default-500">
                  아직 탈 사람이 없어요.
                </p>
              )}
            </div>
          ))}
          {!carList.length && (
            <p className="app-empty">운전할 사람을 먼저 골라 주세요.</p>
          )}
        </div>

        {errorMessage && (
          <p className="mt-3 rounded-2xl bg-danger-50 px-4 py-3 text-[14px] font-medium text-danger dark:bg-danger-100/20">
            {errorMessage}
          </p>
        )}

        <div className="flex gap-2 pt-4">
          <Button
            className="flex-1 bg-content1 text-[16px] font-semibold"
            isDisabled={isSaving}
            size="lg"
            variant="bordered"
            onPress={() => handleSave(false)}
          >
            {form.isPublished ? "게시 내리기" : "초안 저장"}
          </Button>
          <Button
            className="flex-1 text-[16px] font-semibold"
            color="primary"
            isLoading={isSaving}
            size="lg"
            onPress={() => handleSave(true)}
          >
            {form.isPublished ? "다시 게시" : "게시하기"}
          </Button>
        </div>
        {form.id && (
          <Button
            className="mt-2 w-full text-[15px]"
            variant="light"
            onPress={resetPlan}
          >
            새 편성 만들기
          </Button>
        )}
      </Section>

      <Section>
        <p className="app-group-label pb-2">저장한 편성</p>
        {planList.length ? (
          <div className="flex flex-col gap-2">
            {planList.map((plan) => (
              <div
                key={plan.id}
                className="app-card flex items-center justify-between gap-2 p-4"
              >
                <div className="min-w-0">
                  <p className="truncate text-[16px] font-semibold text-foreground">
                    {plan.title}
                  </p>
                  <p className="pt-0.5 text-[14px] text-default-600">
                    {plan.serviceDate.replaceAll("-", ".")} · 차량{" "}
                    {plan.carList.length}대 ·{" "}
                    <span
                      className={
                        plan.isPublished
                          ? "font-semibold text-success-700 dark:text-success"
                          : ""
                      }
                    >
                      {plan.isPublished ? "게시 중" : "초안"}
                    </span>
                  </p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button
                    size="sm"
                    variant="flat"
                    onPress={() => handleEditPlan(plan)}
                  >
                    고치기
                  </Button>
                  <Button
                    color="danger"
                    size="sm"
                    variant="light"
                    onPress={() => handleDelete(plan)}
                  >
                    삭제
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="app-empty">아직 저장한 편성이 없어요.</p>
        )}
        <Link
          className="block pt-4 text-center text-[14px] text-default-500 underline"
          href="/carpool"
        >
          회원에게 보이는 차량편성 화면 보기
        </Link>
      </Section>
    </>
  );
}

/** 번호가 붙은 단계 카드 */
function StepCard({
  step,
  title,
  description,
  action,
  children,
}: {
  step: number;
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Section className="pb-0">
      <div className="app-card p-4">
        <div className="flex items-start justify-between gap-2 pb-3">
          <div className="flex items-start gap-2.5">
            {step > 0 && (
              <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-[13px] font-bold text-primary-foreground">
                {step}
              </span>
            )}
            <div>
              <p className="text-[17px] font-bold text-foreground">{title}</p>
              {description && (
                <p className="pt-0.5 text-[14px] text-default-600">
                  {description}
                </p>
              )}
            </div>
          </div>
          {action}
        </div>
        {children}
      </div>
    </Section>
  );
}

/** 눌러서 고르는 버튼 (골랐으면 진한 파랑 + 체크) */
function ToggleButton({
  isSelected,
  onPress,
  children,
}: {
  isSelected: boolean;
  onPress: () => void;
  children: ReactNode;
}) {
  return (
    <button
      aria-pressed={isSelected}
      className={clsx(
        "app-pressable flex min-h-10 items-center gap-1.5 rounded-full border-2 px-3.5 text-[15px] font-semibold",
        isSelected
          ? "border-primary bg-primary text-primary-foreground"
          : "border-default-200 bg-content1 text-default-500",
      )}
      type="button"
      onClick={onPress}
    >
      {isSelected && <CheckIcon className="size-4 stroke-2" />}
      {children}
    </button>
  );
}

function SummaryBox({
  label,
  value,
  isWarning = false,
}: {
  label: string;
  value: string;
  isWarning?: boolean;
}) {
  return (
    <div
      className={clsx(
        "rounded-2xl px-3 py-2",
        isWarning
          ? "bg-danger-50 text-danger dark:bg-danger-100/20"
          : "bg-default-100 text-foreground",
      )}
    >
      <p className="text-[13px] opacity-80">{label}</p>
      <p className="text-[20px] font-bold">{value}</p>
    </div>
  );
}

/** 탈 사람을 다른 차로 옮기는 선택 상자 */
function CarSelect({
  value,
  onChange,
  children,
  ...rest
}: {
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
  "aria-label": string;
}) {
  return (
    <select
      className="h-10 max-w-[48%] rounded-xl bg-default-100 px-3 text-[14px] font-medium text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      {...rest}
    >
      {children}
    </select>
  );
}
