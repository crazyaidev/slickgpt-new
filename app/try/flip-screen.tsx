"use client"

import { useState } from "react"

import { Bubble, ClientLine } from "@/components/practice/bubble"
import { Face } from "@/components/practice/face"
import { useInvertedColors } from "@/components/practice/use-inverted-colors"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { effect } from "@/lib/practice/rules"
import { cn } from "@/lib/utils"
import { Screen } from "./parts"
import type { PlayedChat } from "./record"

interface FlipScreenProps {
  chat: PlayedChat
  onChange: (change: Partial<PlayedChat>) => void
  onExplain: (text: string) => Promise<void>
  onLeave: () => void
}

const LINE_MS = 800

export function FlipScreen({ chat, onChange, onExplain, onLeave }: FlipScreenProps) {
  useInvertedColors()
  const [picking, setPicking] = useState(false)
  const { opened, tries, guess, finishedAt } = chat
  const attempt = tries[tries.length - 1]
  const flip = attempt.flip

  if (!flip) return null

  const after = (lines: number) => ({ animationDelay: `${lines * LINE_MS}ms` })
  const appear = "animate-in fade-in fill-mode-both duration-500 motion-reduce:animate-none"
  const isQuote = (line: string) => line.startsWith("“")

  const goBackTo = (kept: number) =>
    onChange({
      draft: attempt.turns[kept].text,
      tries: [...tries, { kept, turns: attempt.turns.slice(0, kept), flip: null, flippedAt: null }],
    })

  return (
    <Screen className="gap-6">
      <header className={`text-center ${appear}`}>
        <Face who={opened.client} className="mx-auto size-16" />
        <p className="mt-3 text-sm font-extrabold text-muted-foreground">At the same time</p>
        <h1 className="font-display text-2xl leading-tight">
          {opened.client} is writing to {opened.friend}
        </h1>
      </header>

      <section className="flex flex-col gap-3">
        {flip.lines.map(([speaker, line], index) => (
          <div key={index} className={appear} style={after(index + 1)}>
            {speaker !== flip.lines[index - 1]?.[0] ? (
              <p
                className={cn("px-2 pb-1 pt-2 text-xs font-bold text-muted-foreground", speaker === opened.client && "text-right")}
              >
                {speaker}
              </p>
            ) : null}
            {isQuote(line) ? (
              <Bubble mine={speaker === opened.client}>
                <em>{line}</em>
              </Bubble>
            ) : (
              <ClientLine
                text={line}
                mine={speaker === opened.client}
                meaning={chat.plain[line]}
                onAsk={onExplain}
              />
            )}
          </div>
        ))}
      </section>

      <section className={`space-y-4 ${appear}`} style={after(flip.lines.length + 2)}>
        <dl className="chunky rounded-3xl bg-card p-5 space-y-2 text-sm">
          <Fact name="What you agreed on" value={flip.result.agreedOn} />
          <Fact name={`How ${opened.client} feels now`} value={flip.result.feelsNow} />
          {tries.length === 1 && guess !== null && flip.rightAnswer !== null ? (
            guess === flip.rightAnswer ? (
              <Fact name="You guessed right" value={opened.answers[guess]} />
            ) : (
              <Fact name={`You guessed “${opened.answers[guess]}”. It was`} value={opened.answers[flip.rightAnswer]} />
            )
          ) : null}
        </dl>

        {finishedAt ? (
          <Ending chat={chat} onChange={onChange} onLeave={onLeave} />
        ) : picking ? (
          <div className="space-y-2">
            <p className="font-display text-lg">Which message do you want to change?</p>
            {attempt.turns.map((turn, index) => (
              <button key={index} type="button" className="block w-full" onClick={() => goBackTo(index)}>
                <Bubble mine>{turn.text}</Bubble>
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            <Button size="lg" className="w-full" onClick={() => setPicking(true)}>
              Go back and change one message
            </Button>
            <Button
              variant="ghost"
              className="h-11 w-full"
              onClick={() => onChange({ finishedAt: Date.now() })}
            >
              Leave it as it is
            </Button>
          </div>
        )}
      </section>
    </Screen>
  )
}

const Fact = ({ name, value }: { name: string; value: string }) => (
  <div>
    <dt className="text-muted-foreground">{name}:</dt>
    <dd className="font-extrabold">{value}</dd>
  </div>
)

function Ending({ chat, onChange, onLeave }: Pick<FlipScreenProps, "chat" | "onChange" | "onLeave">) {
  const { client } = chat.opened
  const attempt = chat.tries[chat.tries.length - 1]
  const { flip, turns, kept } = attempt

  if (!flip) return null

  const { tip, slip, scene } = flip
  // Our version of the message that was changed. It's from the first flip, so the learner went first.
  const ourVersion = chat.tries[0].flip?.tip
  const compare = !tip && chat.tries.length > 1 && ourVersion?.message === kept + 1 ? ourVersion.better : null
  const allFine =
    scene !== "serious" &&
    flip.ending !== "cool" &&
    !flip.gaveAway &&
    turns.some((turn) => turn.labels.job) &&
    turns.every((turn) => effect(turn.labels) !== "cooler")

  return (
    <div className="space-y-4">
      {tip ? (
        <div className="chunky rounded-3xl bg-card p-5 space-y-2 text-sm leading-6">
          <p>
            {client} read “{turns[tip.message - 1].text}” as: {tip.readAs}
          </p>
          <p className="text-muted-foreground">We would write:</p>
          <p className="font-extrabold">{tip.better}</p>
        </div>
      ) : allFine ? (
        <div className="chunky rounded-3xl bg-card p-5 space-y-2 text-sm leading-6">
          {compare ? (
            <>
              <p className="text-muted-foreground">Our version of the message you changed:</p>
              <p>{compare}</p>
            </>
          ) : null}
          <p className="font-extrabold">Nothing to change. This is how people write.</p>
        </div>
      ) : null}

      {slip ? (
        <p className="px-2 text-sm text-muted-foreground">
          Small slip: {slip} {client} wouldn&apos;t care.
        </p>
      ) : null}

      <label className="block space-y-2 text-sm">
        <span className="block px-2">Was anything unfair, confusing or boring? (optional)</span>
        <Textarea
          value={chat.comment}
          maxLength={2000}
          onChange={(event) => onChange({ comment: event.target.value })}
        />
      </label>

      <Button size="lg" className="w-full" onClick={onLeave}>
        Back to the inbox
      </Button>
    </div>
  )
}
