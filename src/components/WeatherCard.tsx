"use client";

import { useEffect, useState } from "react";
import { Skeleton } from "@heroui/react";
import clsx from "clsx";

import WeatherIcon from "@/components/weather/WeatherIcon";
import { Weather, describeWeather, describeWind } from "@/lib/weather";

export default function WeatherCard() {
  const [weather, setWeather] = useState<Weather | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;

    fetch("/api/weather")
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((data: Weather) => alive && setWeather(data))
      .catch(() => alive && setFailed(true));

    return () => {
      alive = false;
    };
  }, []);

  const now = new Date();
  const condition = weather
    ? describeWeather(weather.weatherCode, weather.isDay)
    : null;
  const isNight = weather ? !weather.isDay : false;
  const dateText = now.toLocaleString("ko-KR", {
    month: "long",
    day: "numeric",
    weekday: "short",
  });

  const stats = weather
    ? [
        { label: "강수확률", value: `${weather.precipitationProbability}%` },
        {
          label: "바람",
          value: `${describeWind(weather.windSpeed)} ${weather.windSpeed.toFixed(1)}m/s`,
        },
        { label: "체감", value: `${Math.round(weather.apparentTemperature)}°` },
      ]
    : [];

  return (
    <section
      className={clsx(
        "relative overflow-hidden rounded-[24px] p-5 text-white",
        isNight
          ? "bg-gradient-to-br from-[#1B2A4E] via-[#111C38] to-[#0A1024]"
          : "bg-gradient-to-br from-[#2B6CD4] via-[#14509F] to-[#002E62]",
      )}
    >
      {/* 은은한 빛 번짐 */}
      <div
        aria-hidden
        className="pointer-events-none absolute -right-10 -top-12 size-48 rounded-full bg-white/10 blur-2xl"
      />

      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-white/75">
            강원도 춘천 · {dateText}
          </p>
          {weather ? (
            <>
              <p className="mt-1 text-[52px] font-bold leading-none tracking-[-0.04em]">
                {Math.round(weather.temperature)}
                <span className="align-top text-[28px] font-semibold">°</span>
              </p>
              <p className="mt-2 text-[15px] font-semibold">
                {condition?.label}
                <span className="ml-2 font-medium text-white/70">
                  {Math.round(weather.tempMax)}° / {Math.round(weather.tempMin)}
                  °
                </span>
              </p>
            </>
          ) : failed ? (
            <p className="mt-3 text-[15px] font-medium text-white/80">
              날씨 정보를 불러오지 못했어요.
            </p>
          ) : (
            <div className="mt-2 flex flex-col gap-2">
              <Skeleton className="h-12 w-24 rounded-xl bg-white/20 before:via-white/20" />
              <Skeleton className="h-4 w-32 rounded-md bg-white/20 before:via-white/20" />
            </div>
          )}
        </div>
        <WeatherIcon
          className="-mr-1 -mt-1 shrink-0 drop-shadow-[0_6px_12px_rgba(0,0,0,0.25)]"
          isDay={condition?.isDay ?? true}
          kind={condition?.kind ?? (failed ? "unknown" : "partly")}
          size={84}
        />
      </div>

      {stats.length > 0 && (
        <dl className="relative mt-4 grid grid-cols-3 gap-2">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl bg-white/10 px-3 py-2 backdrop-blur-sm"
            >
              <dt className="text-[11px] text-white/65">{stat.label}</dt>
              <dd className="truncate text-[13px] font-semibold">
                {stat.value}
              </dd>
            </div>
          ))}
        </dl>
      )}

      <div className="relative mt-3 rounded-2xl bg-black/20 px-4 py-3">
        <p className="text-[11px] font-medium text-white/60">
          청년회 푯대 말씀
        </p>
        <p className="mt-1 text-[14px] font-medium leading-relaxed text-white">
          여호와께서 너를 축복하시고 지키시기 원하노라.
          <span className="ml-1 text-white/60">민수기 6:24</span>
        </p>
      </div>
    </section>
  );
}
