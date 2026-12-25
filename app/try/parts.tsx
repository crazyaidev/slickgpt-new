"use client"

import type { ReactNode } from "react"

import { cn } from "@/lib/utils"

/** Asks our server. Every error it throws can be shown to the person who plays. */
export async function askServer<T>(body: object): Promise<T> {
  const response = await fetch("/api/try", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).catch(() => null)
  const answer = await response?.json().catch(() => null)

  if (!response?.ok || !answer) {
    throw new Error(answer?.error ?? "No connection. Check your internet, then try again.")
  }

  return answer as T
}

export function Screen({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <main className="board fixed inset-0 overflow-y-auto text-foreground">
      <div className={cn("mx-auto flex min-h-full w-full max-w-lg flex-col px-4 py-6", className)}>{children}</div>
    </main>
  )
}
