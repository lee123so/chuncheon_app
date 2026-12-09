"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Card, CardBody, Chip, Spinner } from "@heroui/react";
import clsx from "clsx";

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

  return (
    <div>
      <PageHeader
        description="이번 모임에 어느 차를 타는지 확인해요."
        title="차량편성"
      />

      {isLoading && (
        <div className="flex justify-center py-10">
          <Spinner />
        </div>
      )}
      {errorMessage && (
        <p className="py-6 text-center text-sm text-danger">{errorMessage}</p>
      )}
      {!isLoading && !errorMessage && !plan && (
        <Card className="mt-4 w-full">
          <CardBody className="py-10 text-center">
            <p className="text-sm text-gray-800 dark:text-gray-50">
              아직 게시된 차량편성이 없어요.
            </p>
            <span className="pt-1 text-xs text-color_text_highlight">
              임원이 편성을 올리면 여기에서 볼 수 있어요.
            </span>
          </CardBody>
        </Card>
      )}

      {plan && (
        <>
          {planList.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pt-4">
              {planList.map((item) => (
                <Chip
                  key={item.id}
                  className="shrink-0 cursor-pointer"
                  color={item.id === selectedId ? "primary" : "default"}
                  variant={item.id === selectedId ? "solid" : "bordered"}
                  onClick={() => setSelectedId(item.id)}
                >
                  {item.serviceDate.slice(5).replace("-", "/")} {item.title}
                </Chip>
              ))}
            </div>
          )}

          <Section>
            <Card className="w-full bg-[#005197] text-white">
              <CardBody className="flex flex-col gap-1">
                <p className="text-xs opacity-80">
                  {getDateLabel(plan.serviceDate)}
                </p>
                <p className="text-lg font-bold">{plan.title}</p>
                {plan.meetingPlace && (
                  <p className="text-sm">📍 {plan.meetingPlace}</p>
                )}
                {plan.memo && <p className="text-xs opacity-80">{plan.memo}</p>}
                {myName && (
                  <p className="pt-2 text-sm font-semibold">
                    {myCar
                      ? myCar.driverName === myName
                        ? "🚗 이번에 운전을 맡았어요."
                        : `🙋 ${myCar.driverName}님 차를 타요.`
                      : "이번 편성에는 이름이 없어요."}
                  </p>
                )}
              </CardBody>
            </Card>
          </Section>

          <div className="flex flex-col gap-2">
            {plan.carList.map((car) => (
              <Card
                key={car.driverId}
                className={clsx(
                  "w-full",
                  myCar?.driverId === car.driverId && "ring-2 ring-[#005197]",
                )}
              >
                <CardBody className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-bold text-[#005197] dark:text-color_light">
                      🚗 {car.driverName}님 차
                    </p>
                    <span className="text-xs text-color_text_highlight">
                      {car.passengerList.length} / {getPassengerCapacity(car)}명
                    </span>
                  </div>
                  {car.passengerList.length ? (
                    <div className="flex flex-wrap gap-2">
                      {car.passengerList.map((passenger) => (
                        <Chip
                          key={passenger.id}
                          color={
                            passenger.name === myName ? "primary" : "default"
                          }
                          size="sm"
                          variant="flat"
                        >
                          {passenger.name}
                        </Chip>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-color_text_highlight">
                      탈 사람이 없어요.
                    </p>
                  )}
                </CardBody>
              </Card>
            ))}
          </div>
        </>
      )}

      <Link
        className="block py-6 text-center text-xs text-color_text_highlight underline"
        href="/admin/carpool"
      >
        임원이세요? 카풀 매칭하러 가기
      </Link>
    </div>
  );
}
