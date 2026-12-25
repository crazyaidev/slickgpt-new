"use client"

import { FormError } from "@/components/auth/fields"
import { Bubble } from "@/components/practice/bubble"
import { Column } from "@/components/practice/play-parts"
import type { Playing } from "@/components/practice/use-session"
import { Button } from "@/components/ui/button"
import type { KillerView } from "@/lib/practice/sessions"

export const describeVerdict = ({ picked, right }: NonNullable<KillerView["answer"]>) => {
  if (right === null) return picked === null ? "You're right: nobody killed this chat." : "This time nobody killed the chat."
  return picked === right ? "You found it!" : "It was this one."
}

/** A chat that went silent. Which message did it? */
export function KillerStage({ game }: { game: Playing }) {
  const { view, busy, error, play } = game
  const { intro, question, messages } = view.killer!
  const name = (message: number | null) => () => play({ action: "killer", id: view.id, message })

  return (
    <>
      <div className="flex-1 overflow-y-auto">
        <Column className="flex flex-col gap-3 py-6">
          <p className="rounded-2xl bg-coral-soft px-4 py-3 text-sm font-bold leading-6 text-coral-ink">{intro}</p>
          {messages.map(({ mine, text }, index) =>
            mine ? (
              <button
                key={index}
                type="button"
                disabled={!!busy}
                onClick={name(index)}
                className="group block w-full rounded-3xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
              >
                <Bubble mine className="grayscale transition group-hover:-rotate-1 group-hover:grayscale-0 group-focus-visible:grayscale-0">
                  {text}
                </Bubble>
              </button>
            ) : (
              <Bubble key={index} className="opacity-70">
                {text}
              </Bubble>
            ),
          )}
          <p className="pt-2 text-center text-sm font-bold text-muted-foreground">Then it went quiet.</p>
        </Column>
      </div>
      <footer className="shrink-0 border-t-2 bg-card">
        <Column className="space-y-3 py-4">
          <FormError>{error}</FormError>
          <div>
            <p className="font-display text-xl">{question}</p>
            <p className="text-sm font-semibold text-muted-foreground">Tap the message.</p>
          </div>
          <Button variant="outline" size="lg" className="w-full" disabled={!!busy} onClick={name(null)}>
            Nobody did. {view.client!.name} is just busy
          </Button>
        </Column>
      </footer>
    </>
  )
}
