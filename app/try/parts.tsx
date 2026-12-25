"use client"

import { useState, type ReactNode } from "react"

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
    <main className="fixed inset-0 overflow-y-auto bg-background text-foreground">
      <div className={cn("mx-auto flex min-h-full w-full max-w-lg flex-col px-4 py-6", className)}>{children}</div>
    </main>
  )
}

export function Bubble({ mine, children }: { mine?: boolean; children: ReactNode }) {
  return (
    <div
      className={cn(
        "w-fit max-w-[85%] whitespace-pre-wrap break-words rounded-3xl px-4 py-2.5 text-left text-[15px] leading-6",
        mine ? "ml-auto rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md bg-secondary",
      )}
    >
      {children}
    </div>
  )
}

interface ExplainedBubbleProps {
  text: string
  mine?: boolean
  /** What it means in plain English, once somebody has asked. */
  meaning?: string
  onAsk: (text: string) => Promise<void>
}

/** A message by Dan or Sam. A tap shows it in plain English. */
export function ExplainedBubble({ text, mine, meaning, onAsk }: ExplainedBubbleProps) {
  const [open, setOpen] = useState(false)
  const [asking, setAsking] = useState(false)

  const toggle = async () => {
    setOpen(!open)
    if (open || meaning || asking) return
    setAsking(true)
    await onAsk(text)
    setAsking(false)
  }

  return (
    <div>
      <button type="button" className="block w-full" aria-expanded={open} onClick={toggle}>
        <Bubble mine={mine}>{text}</Bubble>
      </button>
      {open ? (
        <p className={cn("mt-1 px-2 text-sm text-muted-foreground", mine && "text-right")}>
          {meaning ?? (asking ? "One moment…" : "That didn't work. Tap the message twice to try again.")}
        </p>
      ) : null}
    </div>
  )
}
