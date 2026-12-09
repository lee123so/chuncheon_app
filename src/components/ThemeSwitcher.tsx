"use client";

import { Switch } from "@heroui/switch";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

import { MoonIcon, SunIcon } from "@/config/icons";

export function ThemeSwitcher() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // 서버 렌더링 때는 테마를 알 수 없어서, 마운트된 뒤에 실제 테마를 보여 줘요.
  useEffect(() => setMounted(true), []);

  return (
    <Switch
      aria-label="다크 모드"
      color="success"
      endContent={<MoonIcon />}
      isSelected={mounted ? resolvedTheme === "dark" : true}
      size="lg"
      startContent={<SunIcon />}
      onValueChange={(dark) => setTheme(dark ? "dark" : "light")}
    />
  );
}
