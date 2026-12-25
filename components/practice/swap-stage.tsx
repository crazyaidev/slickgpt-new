"use client"

import { Check } from "lucide-react"

import { FormError } from "@/components/auth/fields"
import { Column } from "@/components/practice/play-parts"
import type { Playing } from "@/components/practice/use-session"
import { cn } from "@/lib/utils"

/** For once, the learner is the client. */
export function SwapStage({ game, children }: { game: Playing; children?: React.ReactNode }) {
  const { view, busy, error, play } = game
  const { you, question, messages, picked, afterMine } = view.swap!
  const isDone = picked !== undefined

  return (
    <div className="flex-1 overflow-y-auto">
      <Column className="space-y-5 py-6">
        <p className="rounded-2xl bg-grape-soft px-4 py-3 text-sm font-bold leading-6 text-grape-ink">{you}</p>
        <h2 className="font-display text-2xl leading-tight">{question}</h2>
        <FormError>{isDone ? "" : error}</FormError>

        <ul className="space-y-4">
          {messages.map(({ text, comment }, index) => (
            <li key={index}>
              <button
                type="button"
                disabled={isDone || !!busy}
                aria-pressed={isDone ? picked === index : undefined}
                onClick={() => play({ action: "pick", id: view.id, message: index })}
                className={cn(
                  "chunky pressable block w-full rounded-3xl bg-card p-5 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring enabled:hover:bg-accent",
                  picked === index && "border-mint-edge bg-mint-soft [--chunk:var(--mint-edge)]",
                  isDone && picked !== index && "opacity-85",
                )}
              >
                <span className="flex items-center justify-between gap-2 text-xs font-extrabold text-muted-foreground">
                  Freelancer {index + 1}
                  {picked === index ? (
                    <span className="flex items-center gap-1 text-mint-ink">
                      <Check className="size-4" strokeWidth={3} aria-hidden />
                      Your choice
                    </span>
                  ) : null}
                </span>
                <span className="mt-1.5 block text-[15px] font-semibold leading-6">{text}</span>
              </button>
              {comment ? <p className="mt-2 px-5 text-sm font-bold text-muted-foreground">{comment}</p> : null}
            </li>
          ))}
        </ul>

        {afterMine ? (
          <p className="animate-pop rounded-3xl bg-sun px-5 py-4 text-center font-display text-xl text-ink">{afterMine}</p>
        ) : null}
        {children}
      </Column>
    </div>
  )
}
