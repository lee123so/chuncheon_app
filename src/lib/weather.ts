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

/** WMO 날씨 코드 → 한글 설명과 이모지 */
export const describeWeather = (code: number, isDay = true) => {
  if (code === 0) return { label: "맑음", emoji: isDay ? "☀️" : "🌙" };
  if (code === 1) return { label: "대체로 맑음", emoji: isDay ? "🌤️" : "🌙" };
  if (code === 2) return { label: "구름 조금", emoji: "⛅" };
  if (code === 3) return { label: "흐림", emoji: "☁️" };
  if (code === 45 || code === 48) return { label: "안개", emoji: "🌫️" };
  if (code >= 51 && code <= 57) return { label: "이슬비", emoji: "🌦️" };
  if (code >= 61 && code <= 67) return { label: "비", emoji: "🌧️" };
  if (code >= 71 && code <= 77) return { label: "눈", emoji: "❄️" };
  if (code >= 80 && code <= 82) return { label: "소나기", emoji: "🌦️" };
  if (code === 85 || code === 86) return { label: "소낙눈", emoji: "🌨️" };
  if (code >= 95) return { label: "뇌우", emoji: "⛈️" };

  return { label: "알 수 없음", emoji: "🌡️" };
};

/** 풍속(m/s) → 기상청 표현에 가까운 한글 설명 */
export const describeWind = (speed: number) => {
  if (speed < 4) return "약함";
  if (speed < 9) return "약간 강함";
  if (speed < 14) return "강함";

  return "매우 강함";
};
