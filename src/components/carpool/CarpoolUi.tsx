"use client";

import clsx from "clsx";

import { CarIcon } from "@/config/icons";

/** 이름 첫 글자가 들어간 동그라미 */
export function NameAvatar({
  name,
  isHighlighted = false,
}: {
  name: string;
  isHighlighted?: boolean;
}) {
  return (
    <span
      aria-hidden
      className={clsx(
        "flex size-9 shrink-0 items-center justify-center rounded-full text-[13px] font-bold",
        isHighlighted
          ? "bg-primary text-primary-foreground"
          : "bg-default-100 text-default-700",
      )}
    >
      {name.length > 2 ? name.slice(-2) : name}
    </span>
  );
}

/** 차량 카드 머리: 운전자 이름 + 몇 명 탔는지 */
export function CarHeader({
  driverName,
  passengerCount,
  capacity,
  isMine = false,
  isDriverMe = false,
}: {
  driverName: string;
  passengerCount: number;
  capacity: number;
  isMine?: boolean;
  isDriverMe?: boolean;
}) {
  const leftSeats = capacity - passengerCount;
  const isOver = leftSeats < 0;

  return (
    <div className="flex items-center gap-3">
      <span
        aria-hidden
        className={clsx(
          "flex size-11 shrink-0 items-center justify-center rounded-2xl",
          isMine
            ? "bg-primary text-primary-foreground"
            : "bg-primary-50 text-primary dark:bg-white/10 dark:text-foreground",
        )}
      >
        <CarIcon />
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 text-[17px] font-bold text-foreground">
          <span className="truncate">{driverName}</span>
          <span className="shrink-0 text-[13px] font-medium text-default-500">
            운전
          </span>
          {isDriverMe && (
            <span className="shrink-0 rounded-full bg-primary px-2 py-0.5 text-[11px] font-bold text-primary-foreground">
              나
            </span>
          )}
        </p>
        <SeatMeter capacity={capacity} passengerCount={passengerCount} />
      </div>
      <span
        className={clsx(
          "shrink-0 rounded-full px-2.5 py-1 text-[13px] font-semibold",
          isOver
            ? "bg-danger-50 text-danger dark:bg-danger-100/20"
            : leftSeats === 0
              ? "bg-default-100 text-default-600"
              : "bg-success-50 text-success-700 dark:bg-success-100/20 dark:text-success",
        )}
      >
        {isOver
          ? `${-leftSeats}명 초과`
          : leftSeats === 0
            ? "자리 꽉 참"
            : `${leftSeats}자리 남음`}
      </span>
    </div>
  );
}

/** 좌석이 얼마나 찼는지 보여 주는 작은 막대 */
export function SeatMeter({
  passengerCount,
  capacity,
}: {
  passengerCount: number;
  capacity: number;
}) {
  const ratio = capacity ? Math.min(1, passengerCount / capacity) : 1;

  return (
    <div className="mt-1 flex items-center gap-2">
      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-default-200">
        <div
          className={clsx(
            "h-full rounded-full",
            passengerCount > capacity ? "bg-danger" : "bg-primary",
          )}
          style={{ width: `${ratio * 100}%` }}
        />
      </div>
      <span className="text-[13px] text-default-500">
        {passengerCount}/{capacity}명 탑승
      </span>
    </div>
  );
}
