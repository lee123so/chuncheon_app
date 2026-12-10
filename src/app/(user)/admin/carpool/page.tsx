"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Button, Card, CardBody, Chip, Input } from "@heroui/react";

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
  title: "주일예배",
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
          ? "게시했어요. 차량편성 탭에서 모두가 볼 수 있어요."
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

  return (
    <>
      <PageHeader
        description="차량이 있는 회원에게 탈 사람을 배정해요."
        title="카풀 매칭"
      />

      {(isSample || !isCarpoolConnected) && (
        <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-700 dark:bg-amber-900/30 dark:text-amber-200">
          {isSample ? "아직 가입한 회원이 없어서 샘플 명단을 보여줘요. " : ""}
          {!isCarpoolConnected &&
            "체험 모드라 이 기기에만 저장돼요. Supabase 를 연결하면 모두에게 보여요."}
        </p>
      )}

      {isCarpoolConnected && (
        <Section className="pb-0">
          <p className="pb-2 text-sm font-semibold text-color_text_sub dark:text-color_light">
            어느 모임의 카풀인가요?
          </p>
          {sessionList.length ? (
            <div className="flex flex-wrap gap-2">
              {sessionList.map((session) => (
                <Chip
                  key={session.id}
                  className="cursor-pointer"
                  color={session.id === sessionId ? "primary" : "default"}
                  variant={session.id === sessionId ? "solid" : "bordered"}
                  onClick={() => selectSession(session)}
                >
                  {session.sessionDate.slice(5).replace("-", "/")}{" "}
                  {session.title} · {session.attendeeIdList.length}명
                </Chip>
              ))}
            </div>
          ) : (
            <p className="rounded-xl bg-gray-100 px-4 py-3 text-sm text-gray-500 dark:bg-slate-800 dark:text-gray-400">
              출석 받은 모임이 없어요.{" "}
              <Link className="text-primary underline" href="/admin/attendance">
                출석 메뉴
              </Link>
              에서 모임을 열고 출석을 받은 뒤에 카풀을 짜 주세요.
            </p>
          )}
          <p className="pt-2 text-xs text-color_text_highlight">
            카풀은 고른 모임에 출석한 사람으로만 짜요. 빠진 사람이 있으면 출석
            메뉴에서 출석을 체크해 주세요.
          </p>
        </Section>
      )}

      <Section>
        <Card className="w-full">
          <CardBody className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-gray-800 dark:text-gray-50">
                {form.id ? "편성 고치기" : "새 편성"}
              </p>
              {form.id && (
                <Chip
                  color={form.isPublished ? "success" : "default"}
                  size="sm"
                  variant="flat"
                >
                  {form.isPublished ? "게시 중" : "초안"}
                </Chip>
              )}
            </div>
            <div className="flex gap-2">
              <Input
                label="모임 이름"
                size="sm"
                value={form.title}
                onValueChange={(title) => setForm({ ...form, title })}
              />
              <Input
                label="날짜"
                size="sm"
                type="date"
                value={form.serviceDate}
                onValueChange={(serviceDate) =>
                  setForm({ ...form, serviceDate })
                }
              />
            </div>
            <Input
              label="모이는 곳 (선택)"
              placeholder="예: 춘천역 2번 출구 9시 40분"
              size="sm"
              value={form.meetingPlace}
              onValueChange={(meetingPlace) =>
                setForm({ ...form, meetingPlace })
              }
            />
            <Input
              label="메모 (선택)"
              size="sm"
              value={form.memo}
              onValueChange={(memo) => setForm({ ...form, memo })}
            />
          </CardBody>
        </Card>
      </Section>

      <Section>
        <p className="pb-2 text-sm font-semibold text-color_text_sub dark:text-color_light">
          이번에 운전할 사람
        </p>
        {driverCandidateList.length ? (
          <div className="flex flex-wrap gap-2">
            {driverCandidateList.map((member) => (
              <Chip
                key={member.id}
                className="cursor-pointer"
                color={driverIdList.includes(member.id) ? "primary" : "default"}
                variant={
                  driverIdList.includes(member.id) ? "solid" : "bordered"
                }
                onClick={() => handleToggleDriver(member.id)}
              >
                {member.name} · {member.carSeats ?? DEFAULT_SEATS}인승
              </Chip>
            ))}
          </div>
        ) : (
          <p className="text-xs text-color_text_highlight">
            {isCarpoolConnected
              ? "출석한 사람 중에 차가 있는 회원이 없어요."
              : "차가 있다고 가입한 회원이 아직 없어요."}
          </p>
        )}

        <p className="pb-2 pt-4 text-sm font-semibold text-color_text_sub dark:text-color_light">
          탈 사람 ({riderIdList.length}명 / 빈자리 {totalCapacity}석)
        </p>
        <div className="flex flex-wrap gap-2">
          {memberList
            .filter((member) => !driverIdList.includes(member.id))
            .map((member) => (
              <Chip
                key={member.id}
                className="cursor-pointer"
                color={
                  riderIdList.includes(member.id) ? "secondary" : "default"
                }
                variant={riderIdList.includes(member.id) ? "solid" : "bordered"}
                onClick={() => handleToggleRider(member.id)}
              >
                {member.name}
              </Chip>
            ))}
        </div>

        <Button
          className="mt-4 w-full"
          color="primary"
          isDisabled={!driverIdList.length || !riderIdList.length}
          variant="flat"
          onPress={handleAutoAssign}
        >
          자동으로 배정하기
        </Button>
      </Section>

      <Section>
        <p className="pb-2 text-sm font-semibold text-color_text_sub dark:text-color_light">
          차량별 배정
        </p>
        <div className="flex flex-col gap-2">
          {carList.map((car) => {
            const capacity = getPassengerCapacity(car);
            const isOver = car.passengerList.length > capacity;

            return (
              <Card key={car.driverId} className="w-full">
                <CardBody className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-bold text-[#005197] dark:text-color_light">
                      🚗 {car.driverName}님 차
                    </p>
                    <span
                      className={
                        isOver
                          ? "text-xs font-semibold text-danger"
                          : "text-xs text-color_text_highlight"
                      }
                    >
                      {car.passengerList.length} / {capacity}명
                    </span>
                  </div>
                  {car.passengerList.length ? (
                    car.passengerList.map((passenger) => (
                      <div
                        key={passenger.id}
                        className="flex items-center justify-between gap-2"
                      >
                        <span className="text-sm text-gray-800 dark:text-gray-50">
                          {passenger.name}
                        </span>
                        <select
                          aria-label={`${passenger.name} 차량 바꾸기`}
                          className="rounded-lg border bg-transparent px-2 py-1 text-xs dark:border-slate-600"
                          value={car.driverId}
                          onChange={(event) =>
                            setAssignment({
                              ...assignment,
                              [passenger.id]: event.target.value,
                            })
                          }
                        >
                          {carList.map((option) => (
                            <option
                              key={option.driverId}
                              value={option.driverId}
                            >
                              {option.driverName}님 차
                            </option>
                          ))}
                          <option value={UNASSIGNED}>배정 빼기</option>
                        </select>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-color_text_highlight">
                      아직 탈 사람이 없어요.
                    </p>
                  )}
                </CardBody>
              </Card>
            );
          })}

          {Boolean(unassignedIdList.length) && (
            <Card className="w-full border border-dashed border-warning shadow-none">
              <CardBody className="flex flex-col gap-2">
                <p className="text-sm font-semibold text-warning">
                  아직 배정 안 됨 ({unassignedIdList.length}명)
                </p>
                {unassignedIdList.map((riderId) => (
                  <div
                    key={riderId}
                    className="flex items-center justify-between gap-2"
                  >
                    <span className="text-sm text-gray-800 dark:text-gray-50">
                      {memberById.get(riderId)?.name}
                    </span>
                    <select
                      aria-label={`${memberById.get(riderId)?.name} 차량 고르기`}
                      className="rounded-lg border bg-transparent px-2 py-1 text-xs dark:border-slate-600"
                      value={UNASSIGNED}
                      onChange={(event) =>
                        setAssignment({
                          ...assignment,
                          [riderId]: event.target.value,
                        })
                      }
                    >
                      <option value={UNASSIGNED}>차 고르기</option>
                      {carList.map((option) => (
                        <option key={option.driverId} value={option.driverId}>
                          {option.driverName}님 차
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </CardBody>
            </Card>
          )}
        </div>

        {message && <p className="pt-3 text-xs text-success">{message}</p>}
        {errorMessage && (
          <p className="pt-3 text-xs text-danger">{errorMessage}</p>
        )}

        <div className="flex gap-2 pt-3">
          <Button
            className="flex-1"
            isDisabled={isSaving}
            variant="bordered"
            onPress={() => handleSave(false)}
          >
            {form.isPublished ? "게시 내리기" : "초안 저장"}
          </Button>
          <Button
            className="flex-1"
            color="primary"
            isLoading={isSaving}
            onPress={() => handleSave(true)}
          >
            {form.isPublished ? "다시 게시" : "게시하기"}
          </Button>
        </div>
        {form.id && (
          <Button
            className="mt-2 w-full"
            size="sm"
            variant="light"
            onPress={resetPlan}
          >
            새 편성 만들기
          </Button>
        )}
      </Section>

      <Section>
        <p className="pb-2 text-sm font-semibold text-color_text_sub dark:text-color_light">
          저장한 편성
        </p>
        {planList.length ? (
          <div className="flex flex-col gap-2">
            {planList.map((plan) => (
              <Card key={plan.id} className="w-full">
                <CardBody className="flex flex-row items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-gray-800 dark:text-gray-50">
                      {plan.serviceDate.replaceAll("-", ".")} {plan.title}
                    </p>
                    <span className="text-xs text-color_text_highlight">
                      차량 {plan.carList.length}대 ·{" "}
                      {plan.isPublished ? "게시 중" : "초안"}
                    </span>
                  </div>
                  <div className="flex gap-1">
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
                </CardBody>
              </Card>
            ))}
          </div>
        ) : (
          <p className="text-xs text-color_text_highlight">
            아직 저장한 편성이 없어요.
          </p>
        )}
        <Link
          className="block pt-4 text-center text-xs text-color_text_highlight underline"
          href="/carpool"
        >
          회원에게 보이는 차량편성 화면 보기
        </Link>
      </Section>
    </>
  );
}
