"use client"

import { useState, type ReactNode } from "react"
import { Check, Plus, RefreshCw } from "lucide-react"

import { useSubmitWithToast } from "@/components/auth/use-submit"
import { Panel, PanelTitle } from "@/components/game/parts"
import { useFreshAfterBack } from "@/components/practice/use-fresh-after-back"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { addPhrase } from "@/lib/data/practice"
import { PlainError } from "@/lib/errors"
import { MAX_ACTIVE } from "@/lib/practice/rules"
import { cn } from "@/lib/utils"

interface PhraseBookProps {
  moves: Array<{ id: string; name: string; lines: string[] }>
  better: Array<{ instead: string; try: string; why: string; move: string }>
  understand: Array<{ say: string; means: string }>
  /** What is in "My lines" already. */
  kept: string[]
  /** How many of them are being practiced. */
  active: number
}

const same = (text: string) => text.toLowerCase()

export function PhraseBook({ moves, better, understand, kept, active }: PhraseBookProps) {
  const [added, setAdded] = useState<string[]>([])
  const [known, setKnown] = useState(() => new Set(kept.map(same)))
  const { busy, submit } = useSubmitWithToast()

  useFreshAfterBack()

  const keep = (text: string, move: string) =>
    submit(async () => {
      if (active + added.length >= MAX_ACTIVE) {
        throw new PlainError(`You're practicing ${MAX_ACTIVE} lines already. Put one aside on the page “My lines” first.`)
      }
      if (await addPhrase(text, move)) setAdded((all) => [...all, text])
      setKnown((all) => new Set([...all, same(text)]))
    })

  const keepButton = (text: string, move: string) => {
    const isKept = known.has(same(text))

    return (
      <Button
        variant={isKept ? "ghost" : "mint"}
        size="icon-sm"
        disabled={busy || isKept}
        aria-label={isKept ? "In your lines" : "Keep this line"}
        title={isKept ? "In your lines" : "Keep this line"}
        onClick={keep(text, move)}
      >
        {isKept ? <Check strokeWidth={3} /> : <Plus strokeWidth={3} />}
      </Button>
    )
  }

  return (
    <div className="space-y-5">
      <Tabs defaultValue="moves" className="gap-5">
        <TabsList>
          <TabsTrigger value="moves">By moment</TabsTrigger>
          <TabsTrigger value="better">Say it like this</TabsTrigger>
          <TabsTrigger value="understand">What they mean</TabsTrigger>
        </TabsList>

        <TabsContent value="moves">
          <div className="grid items-start gap-6 lg:grid-cols-2">
            {moves.map(({ id, name, lines }) => (
              <Panel key={id}>
                <PanelTitle>{name}</PanelTitle>
                <ul className="mt-4 space-y-2.5">
                  {lines.map((line) => (
                    <li key={line} className="flex items-center gap-3 rounded-2xl border-2 bg-field py-2 pl-4 pr-2">
                      <span className="min-w-0 flex-1 font-bold leading-6">{line}</span>
                      {keepButton(line, id)}
                    </li>
                  ))}
                </ul>
              </Panel>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="better">
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {better.map((card) => (
              <Card
                key={card.instead}
                front={
                  <>
                    <Small>Instead of</Small>
                    <span className="text-lg font-extrabold leading-7">{card.instead}</span>
                  </>
                }
                back={
                  <>
                    <Small>Try</Small>
                    <span className="text-lg font-extrabold leading-7">{card.try}</span>
                    <span className="text-sm font-semibold leading-6">{card.why}</span>
                  </>
                }
                action={keepButton(card.try, card.move)}
              />
            ))}
          </ul>
        </TabsContent>

        <TabsContent value="understand">
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {understand.map(({ say, means }) => (
              <Card
                key={say}
                front={
                  <>
                    <Small>A client writes</Small>
                    <span className="text-lg font-extrabold leading-7">{say}</span>
                  </>
                }
                back={
                  <>
                    <Small>It means</Small>
                    <span className="font-extrabold leading-6">{means}</span>
                  </>
                }
              />
            ))}
          </ul>
        </TabsContent>
      </Tabs>
    </div>
  )
}

const Small = ({ children }: { children: string }) => <span className="text-xs font-extrabold opacity-80">{children}</span>

interface CardProps {
  front: ReactNode
  back: ReactNode
  /** Only on the back. */
  action?: ReactNode
}

/** A card with something on both sides. */
function Card({ front, back, action }: CardProps) {
  const [turned, setTurned] = useState(false)

  return (
    <li className="relative">
      <button
        type="button"
        aria-expanded={turned}
        onClick={() => setTurned(!turned)}
        className={cn(
          "chunky pressable flex h-full min-h-40 w-full flex-col items-start gap-2 rounded-3xl p-5 pb-12 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring",
          turned ? "border-mint-edge bg-mint-soft text-mint-ink [--chunk:var(--mint-edge)]" : "bg-card",
        )}
      >
        <span key={String(turned)} className="flex animate-pop flex-col gap-2">
          {turned ? back : front}
        </span>
        <span className="absolute bottom-4 left-5 flex items-center gap-1.5 text-xs font-bold opacity-85">
          <RefreshCw className="size-3.5" strokeWidth={2.5} aria-hidden />
          Turn over
        </span>
      </button>
      {turned && action ? <span className="absolute bottom-3 right-3">{action}</span> : null}
    </li>
  )
}
