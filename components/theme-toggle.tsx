"use client"

import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import { useEffect, useState } from "react"

import { cn } from "@/lib/utils"

/** Day or night. */
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const [isReady, setReady] = useState(false)

  useEffect(() => setReady(true), [])

  // The server doesn't know what was chosen, so the button starts with night, like the app.
  const isNight = !isReady || resolvedTheme !== "light"
  const Icon = isNight ? Moon : Sun

  return (
    <button
      type="button"
      onClick={() => setTheme(isNight ? "light" : "dark")}
      className="flex h-9 w-16 shrink-0 items-center rounded-full border-2 border-input bg-field p-0.5 outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <span
        className={cn(
          "flex size-7 items-center justify-center rounded-full text-ink transition-transform",
          isNight ? "translate-x-7 bg-grape" : "bg-sun",
        )}
      >
        <Icon className="size-4" strokeWidth={2.5} aria-hidden />
      </span>
      <span className="sr-only">Toggle theme</span>
    </button>
  )
}
