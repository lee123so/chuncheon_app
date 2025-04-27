// app/components/ThemeSwitcher.tsx
"use client";

import { Switch } from "@heroui/switch";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

import { MoonIcon, SunIcon } from "@/config/icons";

export function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();
  const [isSelected, setIsSelected] = useState(true);

  const onChange = (e: boolean) => {
    setIsSelected(e);
    if (e) {
      setTheme("dark");
    } else {
      setTheme("light");
    }
  };

  useEffect(() => {
    console.log(theme);
  }, []);

  return (
    <Switch
      defaultSelected
      color="success"
      endContent={<MoonIcon />}
      isSelected={isSelected}
      size="lg"
      startContent={<SunIcon />}
      onValueChange={(e) => onChange(e)}
    />
  );
}
