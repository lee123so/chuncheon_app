import { NextResponse } from "next/server";

import { Weather } from "@/lib/weather";

// 춘천시청 부근 좌표
const CHUNCHEON = { latitude: 37.8813, longitude: 127.7298 };

// 요청 때마다 실행하되, Open-Meteo 응답은 10분 동안 캐시한다.
// (Open-Meteo 는 키가 필요 없는 무료 API)
export const dynamic = "force-dynamic";
const CACHE_SECONDS = 600;

export async function GET() {
  const params = new URLSearchParams({
    latitude: String(CHUNCHEON.latitude),
    longitude: String(CHUNCHEON.longitude),
    current:
      "temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day",
    daily:
      "temperature_2m_max,temperature_2m_min,precipitation_probability_max",
    timezone: "Asia/Seoul",
    forecast_days: "1",
    wind_speed_unit: "ms",
  });

  try {
    const res = await fetch(
      `https://api.open-meteo.com/v1/forecast?${params}`,
      {
        next: { revalidate: CACHE_SECONDS },
      },
    );

    if (!res.ok) throw new Error(`Open-Meteo ${res.status}`);
    const data = await res.json();
    const c = data.current;
    const d = data.daily;

    const weather: Weather = {
      temperature: c.temperature_2m,
      apparentTemperature: c.apparent_temperature,
      humidity: c.relative_humidity_2m,
      windSpeed: c.wind_speed_10m,
      weatherCode: c.weather_code,
      isDay: c.is_day === 1,
      tempMax: d.temperature_2m_max?.[0],
      tempMin: d.temperature_2m_min?.[0],
      precipitationProbability: d.precipitation_probability_max?.[0] ?? 0,
      updatedAt: c.time,
    };

    return NextResponse.json(weather, {
      headers: {
        "Cache-Control": `public, s-maxage=${CACHE_SECONDS}, stale-while-revalidate=60`,
      },
    });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error("[weather]", error);

    return NextResponse.json(
      { error: "날씨 정보를 불러오지 못했어요." },
      { status: 502 },
    );
  }
}
