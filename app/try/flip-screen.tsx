"use client"

import { useEffect, useState } from "react"

import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { effect } from "@/lib/practice/rules"
import { cn } from "@/lib/utils"
import { Bubble, ExplainedBubble, Screen } from "./parts"
import type { PlayedChat } from "./record"

interface FlipScreenProps {
  chat: PlayedChat
  onChange: (change: Partial<PlayedChat>) => void
  onExplain: (text: string) => Promise<void>
  onLeave: () => void
}

const LINE_MS = 800

/** Black turns white, or the other way round, for as long as this screen is open. */
const useInvertedColors = () =>
  useEffect(() => {
    const { classList } = document.documentElement
    classList.toggle("dark")
    return () => {
      classList.toggle("dark")
    }
  }, [])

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
        <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">At the same time</p>
        <h1 className="mt-1 text-lg font-semibold">
          {opened.client} is writing to {opened.friend}
        </h1>
      </header>

      <section className="flex flex-col gap-2">
        {flip.lines.map(([speaker, line], index) => (
          <div key={index} className={appear} style={after(index + 1)}>
            {speaker !== flip.lines[index - 1]?.[0] ? (
              <p
                className={cn("px-2 pb-1 pt-2 text-xs text-muted-foreground", speaker === opened.client && "text-right")}
              >
                {speaker}
              </p>
            ) : null}
            {isQuote(line) ? (
              <Bubble mine={speaker === opened.client}>
                <em>{line}</em>
              </Bubble>
            ) : (
              <ExplainedBubble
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
        <dl className="space-y-2 rounded-3xl border border-border bg-card p-5 text-sm">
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
            <p className="font-medium">Which message do you want to change?</p>
            {attempt.turns.map((turn, index) => (
              <button key={index} type="button" className="block w-full" onClick={() => goBackTo(index)}>
                <Bubble mine>{turn.text}</Bubble>
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            <Button className="h-12 w-full rounded-2xl text-base" onClick={() => setPicking(true)}>
              Go back and change one message
            </Button>
            <Button
              variant="ghost"
              className="h-11 w-full rounded-2xl"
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
    <dd className="font-medium">{value}</dd>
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
    turns.every((turn) => effect(turn.labels) !== "cooler")

  return (
    <div className="space-y-4">
      {tip ? (
        <div className="space-y-2 rounded-3xl border border-border bg-card p-5 text-sm leading-6">
          <p>
            {client} read “{turns[tip.message - 1].text}” as: {tip.readAs}
          </p>
          <p className="text-muted-foreground">We would write:</p>
          <p className="font-medium">{tip.better}</p>
        </div>
      ) : allFine ? (
        <div className="space-y-2 rounded-3xl border border-border bg-card p-5 text-sm leading-6">
          {compare ? (
            <>
              <p className="text-muted-foreground">Our version of the message you changed:</p>
              <p>{compare}</p>
            </>
          ) : null}
          <p className="font-medium">Nothing to change. This is how people write.</p>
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
          className="rounded-2xl"
        />
      </label>

      <Button className="h-12 w-full rounded-2xl text-base" onClick={onLeave}>
        Back to the inbox
      </Button>
    </div>
  )
}
