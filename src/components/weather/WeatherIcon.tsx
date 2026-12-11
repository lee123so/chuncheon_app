"use client";

import { useId } from "react";

import { WeatherKind } from "@/lib/weather";

/**
 * 날씨 아이콘 (이모지 대신 쓰는 깔끔한 그림).
 * 기기마다 다르게 보이는 이모지와 달리 어디서나 같은 모양으로 보인다.
 */
export default function WeatherIcon({
  kind,
  isDay = true,
  size = 64,
  className,
}: {
  kind: WeatherKind;
  isDay?: boolean;
  size?: number;
  className?: string;
}) {
  const id = useId().replace(/:/g, "");
  const ids = {
    sun: `sun-${id}`,
    moon: `moon-${id}`,
    cloud: `cloud-${id}`,
    dark: `dark-${id}`,
  };

  const defs = (
    <defs>
      <linearGradient id={ids.sun} x1="0" x2="1" y1="0" y2="1">
        <stop offset="0" stopColor="#FFD84D" />
        <stop offset="1" stopColor="#FFA928" />
      </linearGradient>
      <linearGradient id={ids.moon} x1="0" x2="1" y1="0" y2="1">
        <stop offset="0" stopColor="#FFF1B8" />
        <stop offset="1" stopColor="#F7C948" />
      </linearGradient>
      {/* 구름은 여러 도형을 겹쳐 그리므로 한 좌표계로 칠해야 이음새가 안 보인다 */}
      <linearGradient
        gradientUnits="userSpaceOnUse"
        id={ids.cloud}
        x1="0"
        x2="0"
        y1="15"
        y2="46"
      >
        <stop offset="0" stopColor="#FFFFFF" />
        <stop offset="1" stopColor="#DCE6F3" />
      </linearGradient>
      <linearGradient
        gradientUnits="userSpaceOnUse"
        id={ids.dark}
        x1="0"
        x2="0"
        y1="15"
        y2="46"
      >
        <stop offset="0" stopColor="#E4EAF2" />
        <stop offset="1" stopColor="#AEBBCB" />
      </linearGradient>
    </defs>
  );

  /** 구름 한 덩이 (x, y 만큼 옮기고 s 배로 키운다) */
  const cloud = (fill: string, x = 0, y = 0, s = 1) => (
    <g fill={`url(#${fill})`} transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx="20" cy="35" r="11" />
      <circle cx="32" cy="28" r="13" />
      <circle cx="45" cy="36" r="10" />
      <rect height="16" width="25" x="20" y="30" />
    </g>
  );

  const sun = (cx: number, cy: number, r: number, rays = true) => (
    <g>
      {rays && (
        <g
          stroke="#FFB627"
          strokeLinecap="round"
          strokeWidth={r * 0.28}
        >
          {Array.from({ length: 8 }).map((_, i) => {
            const angle = (i * Math.PI) / 4;
            const inner = r * 1.45;
            const outer = r * 1.9;

            return (
              <line
                key={i}
                x1={cx + Math.cos(angle) * inner}
                x2={cx + Math.cos(angle) * outer}
                y1={cy + Math.sin(angle) * inner}
                y2={cy + Math.sin(angle) * outer}
              />
            );
          })}
        </g>
      )}
      <circle cx={cx} cy={cy} fill={`url(#${ids.sun})`} r={r} />
    </g>
  );

  const moon = (cx: number, cy: number, r: number) => (
    <path
      d={`M${cx + r * 0.35} ${cy - r} A${r} ${r} 0 1 0 ${cx + r} ${cy + r * 0.35} A${r * 0.8} ${r * 0.8} 0 0 1 ${cx + r * 0.35} ${cy - r} Z`}
      fill={`url(#${ids.moon})`}
    />
  );

  const drops = (color: string, short = false) => (
    <g stroke={color} strokeLinecap="round" strokeWidth="3.2">
      {[22, 32, 42].map((x) => (
        <line
          key={x}
          x1={x + 1.5}
          x2={x - (short ? 0.5 : 1.5)}
          y1="47"
          y2={short ? 52 : 56}
        />
      ))}
    </g>
  );

  let body;

  switch (kind) {
    case "clear":
      body = isDay ? sun(32, 32, 12) : moon(32, 32, 16);
      break;
    case "partly":
      body = (
        <>
          {isDay ? sun(23, 22, 9) : moon(24, 22, 11)}
          {cloud(ids.cloud, 6, 8, 0.9)}
        </>
      );
      break;
    case "cloudy":
      body = (
        <>
          {cloud(ids.dark, 12, -4, 0.75)}
          {cloud(ids.cloud, 0, 4)}
        </>
      );
      break;
    case "fog":
      body = (
        <>
          {cloud(ids.cloud, 0, -4)}
          <g stroke="#C9D5E4" strokeLinecap="round" strokeWidth="3.2">
            <line x1="14" x2="42" y1="50" y2="50" />
            <line x1="22" x2="50" y1="57" y2="57" />
          </g>
        </>
      );
      break;
    case "drizzle":
      body = (
        <>
          {cloud(ids.cloud, 0, -6)}
          {drops("#8FD0FF", true)}
        </>
      );
      break;
    case "rain":
      body = (
        <>
          {cloud(ids.dark, 0, -6)}
          {drops("#5EB6FF")}
        </>
      );
      break;
    case "snow":
      body = (
        <>
          {cloud(ids.cloud, 0, -6)}
          <g fill="#FFFFFF">
            {[
              [22, 49],
              [32, 54],
              [42, 49],
              [27, 58],
              [37, 59],
            ].map(([x, y]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="2.4" />
            ))}
          </g>
        </>
      );
      break;
    case "thunder":
      body = (
        <>
          {cloud(ids.dark, 0, -6)}
          <path
            d="M34 40 L25 52 H32 L29 61 L40 47 H33 Z"
            fill={`url(#${ids.sun})`}
          />
        </>
      );
      break;
    default:
      body = cloud(ids.cloud, 0, 0);
  }

  return (
    <svg
      aria-hidden
      className={className}
      height={size}
      viewBox="0 0 64 64"
      width={size}
      xmlns="http://www.w3.org/2000/svg"
    >
      {defs}
      {body}
    </svg>
  );
}
