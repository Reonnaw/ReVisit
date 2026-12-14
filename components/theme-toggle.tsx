"use client";

import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

function toggleTheme() {
  const dark = document.documentElement.classList.toggle("dark");
  localStorage.setItem("theme", dark ? "dark" : "light");
}

/** Ikon dan label diatur CSS lewat kelas .dark, jadi render server tidak perlu tahu temanya. */
export function ThemeToggle() {
  return (
    <Button type="button" variant="ghost" className="px-3 text-muted-foreground" onClick={toggleTheme}>
      <Moon aria-hidden className="dark:hidden" />
      <Sun aria-hidden className="hidden dark:block" />
      <span className="sr-only dark:hidden">Mode gelap</span>
      <span className="sr-only hidden dark:inline">Mode terang</span>
    </Button>
  );
}
