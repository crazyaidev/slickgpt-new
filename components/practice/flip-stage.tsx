"use client"

import { useEffect, useState, type ReactNode } from "react"
import { Handshake, Heart, RotateCcw, Search, type LucideIcon } from "lucide-react"

import { FormError } from "@/components/auth/fields"
import { Panel, Tile, type Tone } from "@/components/game/parts"
import { Bubble, ClientLine } from "@/components/practice/bubble"
import { Face, MOOD_AFTER } from "@/components/practice/face"
import { Arrival, Column } from "@/components/practice/play-parts"
import { useInvertedColors } from "@/components/practice/use-inverted-colors"
import type { Playing } from "@/components/practice/use-session"
import { Button } from "@/components/ui/button"
import { capitalize, cn } from "@/lib/utils"

const LINE_MS = 800
const APPEAR = "animate-in fade-in slide-in-from-bottom-2 fill-mode-both duration-500"
/** When the line with this number appears. */
const startOf = (line: number) => 400 + line * LINE_MS

/** The client's side: what they were writing to a friend at the same time. "children" is the result, once it's finished. */
export function FlipStage({ game, children }: { game: Playing; children?: ReactNode }) {
  useInvertedColors()
  const { view, busy, error, play, meanings, explain, isFresh } = game
  const { lines, friend, agreedOn, feelsNow, scene, guess, canGoBack } = view.flip!
  const { id, name } = view.client!

  const [picking, setPicking] = useState(false)
  /** The lines come one by one. A tap or a key brings the rest at once. */
  const [isComplete, setComplete] = useState(!isFresh)
  const isQuote = (line: string) => line.startsWith("“")

  useEffect(() => {
    if (isComplete) return
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
    const timer = setTimeout(() => setComplete(true), calm ? 0 : startOf(lines.length + 1))
    return () => clearTimeout(timer)
  }, [isComplete, lines.length])

  return (
    <div
      className={cn("flex-1 overflow-y-auto", isFresh && "animate-turn")}
      onClick={() => setComplete(true)}
      onKeyDown={(event) => {
        // Not if somebody is still holding the key that brought them here.
        if (!event.repeat) setComplete(true)
      }}
    >
      <Column className="flex flex-col gap-6 py-6">
        <header className="text-center">
          <div className="flex items-center justify-center -space-x-3">
            <Face who={id} className="z-10 size-20" />
            <Face who={friend.split(",")[0]} className="size-16" />
          </div>
          <p className="mt-3 text-sm font-extrabold text-muted-foreground">At the same time</p>
          <Arrival as="h2" active={isFresh} className="font-display text-2xl leading-tight">
            {name} is writing to {friend}
          </Arrival>
        </header>

        <section className="flex flex-col gap-3">
          {lines.map(([speaker, line], index) => (
            <div
              key={index}
              className={APPEAR}
              style={isComplete ? { animationDuration: "0s" } : { animationDelay: `${startOf(index)}ms` }}
            >
              {speaker !== lines[index - 1]?.[0] ? (
                <p
                  className={cn(
                    "px-2 pb-1 pt-2 text-xs font-extrabold text-muted-foreground",
                    speaker === name && "text-right",
                  )}
                >
                  {speaker}
                </p>
              ) : null}
              {isQuote(line) ? (
                <Bubble mine={speaker === name}>
                  <em>{line}</em>
                </Bubble>
              ) : (
                <ClientLine text={line} mine={speaker === name} meaning={meanings[line]} onAsk={explain} />
              )}
            </div>
          ))}
        </section>

        {isComplete ? (
          <div className={cn("space-y-5", isFresh && APPEAR)}>
            <Panel>
              <dl className="space-y-4">
                <Fact icon={Handshake} tone="mint" name="What you agreed on">
                  {capitalize(agreedOn)}
                </Fact>
                <Fact icon={Heart} tone="coral" name={`How ${name} feels now`}>
                  <span className="flex items-center gap-2">
                    {capitalize(feelsNow)}
                    <Face who={id} mood={MOOD_AFTER[scene]} className="size-8" />
                  </span>
                </Fact>
                {guess ? (
                  <Fact icon={Search} tone="grape" name={guess.picked === guess.right ? "You guessed right" : `You guessed “${guess.picked}”. It was`}>
                    {guess.right}
                  </Fact>
                ) : null}
              </dl>
            </Panel>

            <FormError>{view.stage === "finished" ? "" : error}</FormError>

            {view.stage === "finished" ? (
              children
            ) : picking ? (
              <div className="space-y-3">
                <Arrival className="font-display text-xl">Which message do you want to change?</Arrival>
                {view.chat!.turns.map((turn, index) => (
                  <button
                    key={index}
                    type="button"
                    disabled={!!busy}
                    onClick={() => play({ action: "back", id: view.id, turn: index + 1 })}
                    className="block w-full rounded-3xl outline-none transition-transform hover:-translate-x-1 focus-visible:ring-[3px] focus-visible:ring-ring"
                  >
                    <Bubble mine>{turn.text}</Bubble>
                  </button>
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {canGoBack ? (
                  <Button size="xl" className="w-full" disabled={!!busy} onClick={() => setPicking(true)}>
                    <RotateCcw />
                    Go back and change one message
                  </Button>
                ) : null}
                <Button
                  variant="ghost"
                  size="lg"
                  className="w-full"
                  disabled={!!busy}
                  onClick={() => play({ action: "skip", id: view.id })}
                >
                  Leave it as it is
                </Button>
              </div>
            )}
          </div>
        ) : null}
      </Column>
    </div>
  )
}

interface FactProps {
  icon: LucideIcon
  tone: Tone
  name: string
  children: ReactNode
}

const Fact = ({ icon, tone, name, children }: FactProps) => (
  <div className="flex items-center gap-3">
    <Tile icon={icon} tone={tone} />
    <div className="min-w-0">
      <dt className="text-xs font-bold text-muted-foreground">{name}</dt>
      <dd className="font-extrabold leading-6">{children}</dd>
    </div>
  </div>
)
