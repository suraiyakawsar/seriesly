"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

export default function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);
  if (!mounted) return <div className="w-16 h-8" />;

  const isDark = theme === "dark";

  return (
    <button
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className="relative w-16 h-8 rounded-full bg-[var(--card)] border border-[var(--border)]
                 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)] transition-colors"
    >
      <span
        className={`absolute top-1 left-1 w-6 h-6 rounded-full bg-[var(--accent)] shadow-glow transition-transform duration-300 ease-out
                    flex items-center justify-center text-[11px]
                    ${isDark ? "translate-x-8" : "translate-x-0"}`}
      >
        {isDark ? "🌙" : "☀︎"}
      </span>
    </button>
  );
}
