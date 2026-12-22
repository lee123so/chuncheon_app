"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Spinner } from "@heroui/react";
import {
  CalendarDaysIcon,
  ChatBubbleLeftIcon,
  MapPinIcon,
} from "@heroicons/react/24/outline";
import clsx from "clsx";

import { CarHeader, NameAvatar } from "@/components/carpool/CarpoolUi";
import PageHeader from "@/components/common/PageHeader";
import Section from "@/components/ui/Section";
import {
  CarpoolPlan,
  fetchPublishedCarpoolPlanListApi,
  getPassengerCapacity,
} from "@/apis/carpoolApi";

const WEEKDAY_LIST = ["일", "월", "화", "수", "목", "금", "토"];
const SESSION_KEY = "chuncheon-session";

const getDateLabel = (date: string) => {
  const day = new Date(`${date}T00:00:00`);

  return `${day.getMonth() + 1}월 ${day.getDate()}일 (${WEEKDAY_LIST[day.getDay()]})`;
};

const getMyName = () => {
  try {
    const session = JSON.parse(localStorage.getItem(SESSION_KEY) ?? "null");

    return String(session?.name ?? "");
  } catch {
    return "";
  }
};

/** 다가오는 편성 중 가장 가까운 것, 없으면 가장 최근 것 */
const getDefaultPlanId = (planList: CarpoolPlan[]) => {
  const today = new Date().toLocaleDateString("sv-SE");
  const upcomingList = planList
    .filter((plan) => plan.serviceDate >= today)
    .sort((a, b) => a.serviceDate.localeCompare(b.serviceDate));

  return (upcomingList[0] ?? planList[0])?.id ?? "";
};

export default function CarpoolPage() {
  const [planList, setPlanList] = useState<CarpoolPlan[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [myName, setMyName] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const handleLoad = async () => {
      setMyName(getMyName());
      try {
        const nextPlanList = await fetchPublishedCarpoolPlanListApi();

        setPlanList(nextPlanList);
        setSelectedId(getDefaultPlanId(nextPlanList));
      } catch (error) {
        setErrorMessage((error as Error).message);
      } finally {
        setIsLoading(false);
      }
    };

    handleLoad();
  }, []);

  const plan = planList.find((item) => item.id === selectedId);
  const myCar = plan?.carList.find(
    (car) =>
      car.driverName === myName ||
      car.passengerList.some((passenger) => passenger.name === myName),
  );

  const isDriverMe = Boolean(myCar && myCar.driverName === myName);
  const myCompanionList = myCar
    ? [
        ...(isDriverMe ? [] : [myCar.driverName]),
        ...myCar.passengerList
          .map((passenger) => passenger.name)
          .filter((name) => name !== myName),
      ]
    : [];
  // 내가 탄 차를 맨 위로
  const sortedCarList = plan
    ? [...plan.carList].sort(
        (a, b) =>
          Number(b.driverId === myCar?.driverId) -
          Number(a.driverId === myCar?.driverId),
      )
    : [];
  const totalRiderCount = plan
    ? plan.carList.reduce((sum, car) => sum + car.passengerList.length, 0)
    : 0;

  return (
    <div>
      <PageHeader
        backHref="/home"
        description="이번 모임에 어느 차를 타는지 확인해요."
        title="차량편성"
      />

      {isLoading && (
        <div className="flex justify-center py-10">
          <Spinner />
        </div>
      )}
      {errorMessage && (
        <p className="py-6 text-center text-[15px] text-danger">
          {errorMessage}
        </p>
      )}
      {!isLoading && !errorMessage && !plan && (
        <div className="app-empty mt-4">
          <p className="text-[16px] font-semibold text-foreground">
            아직 게시된 차량편성이 없어요.
          </p>
          <p className="pt-1 text-[14px]">
            임원이 편성을 올리면 여기에서 볼 수 있어요.
          </p>
        </div>
      )}

      {plan && (
        <>
          {planList.length > 1 && (
            <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pt-4">
              {planList.map((item) => (
                <button
                  key={item.id}
                  className={clsx(
                    "app-pressable shrink-0 rounded-full px-4 py-2 text-[15px] font-semibold",
                    item.id === selectedId
                      ? "bg-foreground text-background"
                      : "bg-content1 text-default-600 shadow-small",
                  )}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                >
                  {item.serviceDate.slice(5).replace("-", "/")} {item.title}
                </button>
              ))}
            </div>
          )}

          {/* 모임 정보 + 내 차 */}
          <Section>
            <div className="app-card overflow-hidden">
              <div className="flex flex-col gap-2 p-5">
                <p className="flex items-center gap-1.5 text-[14px] font-medium text-default-600">
                  <CalendarDaysIcon className="size-[18px]" />
                  {getDateLabel(plan.serviceDate)}
                </p>
                <p className="text-[22px] font-bold leading-tight text-foreground">
                  {plan.title}
                </p>
                {plan.meetingPlace && (
                  <p className="flex items-start gap-1.5 text-[15px] text-foreground">
                    <MapPinIcon className="mt-0.5 size-[18px] shrink-0 text-danger" />
                    <span>{plan.meetingPlace}</span>
                  </p>
                )}
                {plan.memo && (
                  <p className="flex items-start gap-1.5 text-[15px] text-default-600">
                    <ChatBubbleLeftIcon className="mt-0.5 size-[18px] shrink-0" />
                    <span>{plan.memo}</span>
                  </p>
                )}
                <p className="text-[13px] text-default-500">
                  차량 {plan.carList.length}대 · 함께 타는 사람{" "}
                  {totalRiderCount}명
                </p>
              </div>

              {myName && (
                <div
                  className={clsx(
                    "px-5 py-4",
                    myCar
                      ? "bg-primary text-primary-foreground"
                      : "bg-default-100 text-default-600",
                  )}
                >
                  <p className="text-[13px] font-medium opacity-80">
                    {myName}님은
                  </p>
                  <p className="text-[20px] font-bold leading-snug">
                    {myCar
                      ? isDriverMe
                        ? "이번에 운전을 맡았어요"
                        : `${myCar.driverName}님 차를 타요`
                      : "이번 편성에 이름이 없어요"}
                  </p>
                  {myCar && myCompanionList.length > 0 && (
                    <p className="pt-1 text-[14px] opacity-90">
                      같이 타는 사람 · {myCompanionList.join(", ")}
                    </p>
                  )}
                </div>
              )}
            </div>
          </Section>

          <p className="app-group-label pb-2">차량별 명단</p>
          <div className="flex flex-col gap-3">
            {sortedCarList.map((car) => {
              const isMine = myCar?.driverId === car.driverId;

              return (
                <div
                  key={car.driverId}
                  className={clsx(
                    "app-card p-4",
                    isMine && "ring-2 ring-primary",
                  )}
                >
                  <CarHeader
                    capacity={getPassengerCapacity(car)}
                    driverName={car.driverName}
                    isDriverMe={car.driverName === myName}
                    isMine={isMine}
                    passengerCount={car.passengerList.length}
                  />
                  {car.passengerList.length ? (
                    <ul className="mt-3 divide-y divide-default-100 border-t border-default-100">
                      {car.passengerList.map((passenger) => {
                        const isMe = passenger.name === myName;

                        return (
                          <li
                            key={passenger.id}
                            className="flex items-center gap-3 py-2.5"
                          >
                            <NameAvatar
                              isHighlighted={isMe}
                              name={passenger.name}
                            />
                            <span
                              className={clsx(
                                "text-[16px] text-foreground",
                                isMe && "font-bold",
                              )}
                            >
                              {passenger.name}
                            </span>
                            {isMe && (
                              <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-bold text-primary-foreground">
                                나
                              </span>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="mt-3 border-t border-default-100 pt-3 text-[14px] text-default-500">
                      이번에는 혼자 가요.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      <Link
        className="block py-6 text-center text-[13px] text-default-500 underline"
        href="/admin/carpool"
      >
        임원이세요? 카풀 매칭하러 가기
      </Link>
    </div>
  );
}
