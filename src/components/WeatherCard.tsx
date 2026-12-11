"use client";

import { useEffect, useState } from "react";
import { Skeleton } from "@heroui/react";

import WeatherIcon from "@/components/weather/WeatherIcon";
import { Weather, describeWeather } from "@/lib/weather";

/** 홈의 작은 날씨 바: 아이콘 · 기온 · 날씨 · 최고/최저 · 강수확률 한 줄 */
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

  const condition = weather
    ? describeWeather(weather.weatherCode, weather.isDay)
    : null;
  const isNight = weather ? !weather.isDay : false;

  return (
    <section className="app-card flex items-center gap-3 px-4 py-3">
      <div
        className={
          isNight
            ? "flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1B2A4E] to-[#0A1024]"
            : "flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#4A8BEA] to-[#14509F]"
        }
      >
        <WeatherIcon
          isDay={condition?.isDay ?? true}
          kind={condition?.kind ?? (failed ? "unknown" : "partly")}
          size={34}
        />
      </div>

      {weather ? (
        <div className="min-w-0 flex-1">
          <p className="flex items-baseline gap-1.5 text-foreground">
            <span className="text-[19px] font-bold tracking-[-0.02em]">
              {Math.round(weather.temperature)}°
            </span>
            <span className="truncate text-[14px] font-semibold">
              {condition?.label}
            </span>
          </p>
          <p className="truncate text-[12px] text-default-500">
            최고 {Math.round(weather.tempMax)}° · 최저{" "}
            {Math.round(weather.tempMin)}° · 강수{" "}
            {weather.precipitationProbability}%
          </p>
        </div>
      ) : failed ? (
        <p className="min-w-0 flex-1 text-[14px] text-default-500">
          날씨 정보를 불러오지 못했어요.
        </p>
      ) : (
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <Skeleton className="h-4 w-24 rounded-md" />
          <Skeleton className="h-3 w-36 rounded-md" />
        </div>
      )}

      <span className="shrink-0 text-[12px] font-medium text-default-500">
        춘천
      </span>
    </section>
  );
}
