import type { CSSProperties } from "react"
import Link from "next/link"
import { ArrowLeftRight, Check, Clock, LifeBuoy, Lock, MessageCircle, Star, type LucideIcon } from "lucide-react"

import type { Step } from "@/lib/practice/progress"
import { cn } from "@/lib/utils"

/** What stands on a stone that can be played, but hasn't been. */
const PICTURES: Record<Step["kind"], LucideIcon> = { story: MessageCircle, rescue: LifeBuoy, swap: ArrowLeftRight }

const STONES: Record<Step["state"], { look: string; icon?: LucideIcon; says: string }> = {
  won: { look: "bg-sun text-ink [--chunk:var(--sun-edge)]", icon: Star, says: "finished with a star" },
  done: { look: "bg-sky text-ink [--chunk:var(--sky-edge)]", icon: Check, says: "finished" },
  open: { look: "bg-mint text-ink [--chunk:var(--mint-edge)]", says: "started" },
  next: { look: "bg-mint text-ink [--chunk:var(--mint-edge)]", says: "ready" },
  tomorrow: { look: "bg-muted text-muted-foreground [--chunk:var(--edge)]", icon: Clock, says: "opens tomorrow" },
  locked: { look: "bg-muted text-muted-foreground [--chunk:var(--edge)]", icon: Lock, says: "not open yet" },
}

/** The path runs like a snake: every second row goes from right to left. */
function place(index: number, columns: number) {
  const row = Math.floor(index / columns)
  const inRow = index % columns
  const goesBack = row % 2 === 1

  return {
    order: row * columns + (goesBack ? columns - 1 - inRow : inRow),
    /** Where the next stone lies. */
    way: inRow === columns - 1 ? "down" : goesBack ? "left" : "right",
  } as const
}

const PATHS = {
  right: "left-1/2 top-8 h-0 w-full border-t-4",
  left: "right-1/2 top-8 h-0 w-full border-t-4",
  down: "left-1/2 top-8 h-full w-0 border-l-4",
}

const COLUMNS = { phone: 3, desktop: 5 }

interface QuestMapProps {
  steps: Step[]
  /** An admin may step on every stone. */
  isAdmin: boolean
}

/** All chapters as stones on a path. */
export const QuestMap = ({ steps, isAdmin }: QuestMapProps) => (
  <ol className="grid grid-cols-3 gap-y-7 md:grid-cols-5">
    {steps.map((step, index) => {
      const phone = place(index, COLUMNS.phone)
      const desktop = place(index, COLUMNS.desktop)
      const isLast = index === steps.length - 1
      const { look, icon, says } = STONES[step.state]
      const Icon = icon ?? PICTURES[step.kind]
      const isUp = step.state === "open" || step.state === "next"
      const canPlay = isAdmin || !(step.state === "tomorrow" || step.state === "locked")
      const path = cn("absolute border-dashed border-edge", step.state === "won" || step.state === "done" ? "border-sun-edge" : null)

      const stone = (
        <>
          <span
            className={cn(
              "relative flex size-16 items-center justify-center rounded-full border-4 border-card shadow-[0_5px_0_0_var(--chunk)]",
              look,
              isUp && "ring-4 ring-mint-edge/40 motion-safe:animate-bob",
            )}
          >
            <Icon className={cn("size-7", step.state === "won" && "fill-current")} strokeWidth={2.5} aria-hidden />
          </span>
          <span className="mt-3 line-clamp-2 max-w-28 bg-card px-1 text-center text-xs font-extrabold leading-4">
            <span className="sr-only">Chapter {index + 1}: </span>
            {step.title}
            <span className="sr-only">, {says}</span>
          </span>
          {isUp ? (
            <span className="mt-1 rounded-full bg-mint-soft px-2.5 py-0.5 text-xs font-extrabold text-mint-ink" aria-hidden>
              {step.state === "open" ? "Go on" : "Play"}
            </span>
          ) : step.state === "tomorrow" ? (
            <span className="mt-1 bg-card px-1 text-xs font-bold text-muted-foreground" aria-hidden>
              Tomorrow
            </span>
          ) : null}
        </>
      )

      return (
        <li
          key={step.id}
          style={{ "--phone": phone.order, "--desktop": desktop.order } as CSSProperties}
          className="relative order-[var(--phone)] flex justify-center md:order-[var(--desktop)]"
        >
          {isLast ? null : (
            <>
              <span className={cn(path, PATHS[phone.way], "md:hidden")} aria-hidden />
              <span className={cn(path, PATHS[desktop.way], "hidden md:block")} aria-hidden />
            </>
          )}
          {canPlay ? (
            <Link
              href={`/practice/${step.id}`}
              className="group relative z-10 flex flex-col items-center rounded-3xl px-1 outline-none transition-transform hover:-translate-y-1 focus-visible:ring-[3px] focus-visible:ring-ring"
            >
              {stone}
            </Link>
          ) : (
            <span className="relative z-10 flex flex-col items-center px-1 text-muted-foreground">{stone}</span>
          )}
        </li>
      )
    })}
  </ol>
)
