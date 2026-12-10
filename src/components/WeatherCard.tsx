"use client";

import { useEffect, useState } from "react";
import { Card, CardBody, CardHeader, Skeleton } from "@heroui/react";

import { CloudIcon } from "@/config/icons";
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

  return (
    <Card
      className="py-4 px-4  bg-color_primary dark:bg-[#18181b]"
      classNames={{ body: "light:bg-color_primary" }}
    >
      <CardHeader className="pb-4 py-2 flex-row justify-between gap-1 items-center">
        <div className="flex flex-col items-center gap-1">
          {condition ? (
            <span aria-hidden className="text-6xl leading-none">
              {condition.emoji}
            </span>
          ) : (
            <CloudIcon />
          )}
          {condition && (
            <span className="text-white text-sm font-medium">
              {condition.label}
            </span>
          )}
        </div>
        <div className=" flex flex-col justify-end gap-3 items-end text-large">
          <div className="flex-col items-end flex">
            <div className="flex pb-2 gap-1">
              <span className="text-white text-sm font-light">
                {now.toLocaleString("ko-KR", { year: "numeric" })}
              </span>
              <span className="text-white text-sm font-light">
                {now.toLocaleString("ko-KR", {
                  month: "long",
                  day: "numeric",
                })}
              </span>
              <span className="text-white text-sm font-light">
                {now.toLocaleString("ko-KR", { weekday: "long" })}
              </span>
            </div>
            {weather ? (
              <>
                <p className="text-color_text_highlight text-sm font-light">
                  비올 확률: {weather.precipitationProbability}%
                </p>
                <p className="text-color_text_highlight text-sm font-light">
                  바람: {describeWind(weather.windSpeed)} (
                  {weather.windSpeed.toFixed(1)}m/s)
                </p>
                <p className="text-color_text_highlight text-sm font-light">
                  최고 {Math.round(weather.tempMax)}° / 최저{" "}
                  {Math.round(weather.tempMin)}°
                </p>
              </>
            ) : failed ? (
              <p className="text-color_text_highlight text-sm font-light">
                날씨 정보를 불러오지 못했어요.
              </p>
            ) : (
              <div className="flex flex-col items-end gap-1">
                <Skeleton className="h-4 w-24 rounded-md" />
                <Skeleton className="h-4 w-20 rounded-md" />
              </div>
            )}
          </div>
          <div className=" text-white flex gap-2 items-end ">
            <p className="text-sm text-color_text_highlight font-light">
              강원도 춘천
            </p>
            <strong className="text-4xl font-bold ">
              {weather ? weather.temperature.toFixed(1) : "--"}{" "}
              <span className=" font-light text-medium text-color_text_highlight">
                ℃
              </span>
            </strong>
          </div>
        </div>
      </CardHeader>
      <CardBody className=" bg-black/30 rounded-lg flex-col gap-2 w-full i ">
        <small className="text-color_text_sub_ight ">청년회 푯대 말씀</small>
        <p className="text-small text-color_light font-medium">
          여호와께서 너를 축복하시고 지키시기 원하노라. 민수기 6:24{" "}
        </p>
      </CardBody>
    </Card>
  );
}
