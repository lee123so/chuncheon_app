"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

const options = [
  { value: "system", label: "휴대폰 설정대로" },
  { value: "light", label: "라이트" },
  { value: "dark", label: "다크" },
];

export function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // 서버 렌더링 때는 고른 값을 알 수 없어서, 마운트된 뒤에 표시해요.
  useEffect(() => setMounted(true), []);

  return (
    <div
      aria-label="화면 모드"
      className="flex w-full gap-1 rounded-xl bg-default-100 p-1"
      role="radiogroup"
    >
      {options.map(({ value, label }) => (
        <label
          key={value}
          className="flex min-h-10 flex-1 cursor-pointer items-center justify-center whitespace-nowrap rounded-lg px-2 text-sm text-default-500 has-[:checked]:bg-white has-[:checked]:font-semibold has-[:checked]:text-gray-800 has-[:checked]:shadow-sm has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary dark:has-[:checked]:bg-default-300 dark:has-[:checked]:text-gray-50"
        >
          <input
            checked={mounted && theme === value}
            className="sr-only"
            name="theme"
            type="radio"
            value={value}
            onChange={() => setTheme(value)}
          />
          {label}
        </label>
      ))}
    </div>
  );
}
