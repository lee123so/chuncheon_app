/** 홈 화면 날씨 카드에서 쓰는 날씨 정보 */
export type Weather = {
  temperature: number;
  apparentTemperature: number;
  humidity: number;
  windSpeed: number; // m/s
  weatherCode: number;
  isDay: boolean;
  tempMax: number;
  tempMin: number;
  precipitationProbability: number; // %
  updatedAt: string;
};

/** 날씨 아이콘 종류 (WeatherIcon 에서 그림으로 바꾼다) */
export type WeatherKind =
  | "clear"
  | "partly"
  | "cloudy"
  | "fog"
  | "drizzle"
  | "rain"
  | "snow"
  | "thunder"
  | "unknown";

/** WMO 날씨 코드 → 한글 설명과 아이콘 종류 */
export const describeWeather = (
  code: number,
  isDay = true,
): { label: string; kind: WeatherKind; isDay: boolean } => {
  const pick = (label: string, kind: WeatherKind) => ({ label, kind, isDay });

  if (code === 0) return pick("맑음", "clear");
  if (code === 1) return pick("대체로 맑음", "partly");
  if (code === 2) return pick("구름 조금", "partly");
  if (code === 3) return pick("흐림", "cloudy");
  if (code === 45 || code === 48) return pick("안개", "fog");
  if (code >= 51 && code <= 57) return pick("이슬비", "drizzle");
  if (code >= 61 && code <= 67) return pick("비", "rain");
  if (code >= 71 && code <= 77) return pick("눈", "snow");
  if (code >= 80 && code <= 82) return pick("소나기", "rain");
  if (code === 85 || code === 86) return pick("소낙눈", "snow");
  if (code >= 95) return pick("뇌우", "thunder");

  return pick("알 수 없음", "unknown");
};

/** 풍속(m/s) → 기상청 표현에 가까운 한글 설명 */
export const describeWind = (speed: number) => {
  if (speed < 4) return "약함";
  if (speed < 9) return "약간 강함";
  if (speed < 14) return "강함";

  return "매우 강함";
};
