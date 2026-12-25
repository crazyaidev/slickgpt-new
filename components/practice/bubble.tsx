"use client"

import { useState, type ReactNode } from "react"

import { cn } from "@/lib/utils"

interface BubbleProps {
  mine?: boolean
  className?: string
  children: ReactNode
}

/** One message in a practice chat. The learner's own ones are yellow. */
export const Bubble = ({ mine, className, children }: BubbleProps) => (
  <div
    className={cn(
      "w-fit max-w-[85%] whitespace-pre-wrap break-words rounded-3xl px-4 py-2.5 text-left text-[15px] font-semibold leading-6",
      mine
        ? "on-color ml-auto rounded-br-lg bg-sun shadow-[0_3px_0_0_var(--sun-edge)]"
        : "rounded-bl-lg border-2 bg-card text-card-foreground shadow-[0_3px_0_0_var(--edge)]",
      className,
    )}
  >
    {children}
  </div>
)

const PHOTO = "📷 "

/** The one photo in the game so far: Josie's burned candles. */
const Photo = ({ caption }: { caption: string }) => (
  <figure className="w-56 max-w-[85%] overflow-hidden rounded-3xl rounded-bl-lg border-2 bg-card shadow-[0_3px_0_0_var(--edge)]">
    <svg viewBox="0 0 200 120" aria-hidden className="block w-full">
      <rect width="200" height="120" fill="var(--sky)" />
      <g stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M58 44c-7-8 7-12 0-22M100 38c-7-8 7-12 0-22M142 44c-7-8 7-12 0-22" fill="none" strokeOpacity=".45" />
        <path d="M44 92c-3-22 2-40 12-38 14-6 16 14 18 38z" fill="#4b4457" />
        <path d="M86 92c-4-26 2-46 15-43 14-4 14 20 16 43z" fill="#3a3445" />
        <path d="M128 92c-2-20 0-36 14-38 13 0 15 18 14 38z" fill="#4b4457" />
        <path d="M58 54v-6M101 49v-6M142 54v-6" />
        <path d="M22 92h156l-8 16H30z" fill="var(--coral)" />
      </g>
    </svg>
    <figcaption className="px-4 py-2 text-xs font-bold text-muted-foreground">{caption}</figcaption>
  </figure>
)

interface ClientLineProps {
  text: string
  mine?: boolean
  /** What it means in plain English, once somebody has asked. */
  meaning?: string
  onAsk: (text: string) => Promise<void>
}

/** A message from a client or a friend of theirs. A tap shows it in plain English. */
export function ClientLine({ text, mine, meaning, onAsk }: ClientLineProps) {
  const [open, setOpen] = useState(false)
  const [asking, setAsking] = useState(false)

  if (text.startsWith(PHOTO)) return <Photo caption={text.slice(PHOTO.length)} />

  const toggle = async () => {
    setOpen(!open)
    if (open || meaning || asking) return
    setAsking(true)
    await onAsk(text)
    setAsking(false)
  }

  return (
    <div>
      <button
        type="button"
        className="block w-full rounded-3xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
        aria-expanded={open}
        onClick={toggle}
      >
        <Bubble mine={mine}>{text}</Bubble>
      </button>
      {open ? (
        <p className={cn("mt-2 px-2 text-sm font-semibold text-muted-foreground", mine && "text-right")}>
          {meaning ?? (asking ? "One moment…" : "That didn't work. Tap the message twice to try again.")}
        </p>
      ) : null}
    </div>
  )
}

/** Three dots while the client is writing. */
export const Typing = () => (
  <Bubble className="flex items-center gap-1.5 py-4">
    {[0, 1, 2].map((dot) => (
      <span
        key={dot}
        className="size-2 rounded-full bg-muted-foreground motion-safe:animate-bounce"
        style={{ animationDelay: `${dot * 150}ms` }}
      />
    ))}
  </Bubble>
)
