"use client";

import { ThemeSwitcher } from "@/components/ThemeSwitcher";

export default function PageHeader({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <header className="flex items-center justify-between gap-1 text-[#005197]">
      <div className="flex flex-col">
        <h1 className="text-lg font-bold">{title}</h1>
        {description && (
          <p className="text-xs font-light text-color_text_highlight">
            {description}
          </p>
        )}
      </div>
      <ThemeSwitcher />
    </header>
  );
}
