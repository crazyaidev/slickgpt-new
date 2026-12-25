"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowRight, Check, Heart, Quote, RotateCcw, Star, Zap } from "lucide-react"

import { FormError } from "@/components/auth/fields"
import { Panel, PanelTitle, Tag } from "@/components/game/parts"
import { Confetti } from "@/components/practice/confetti"
import { Face, MOOD_AFTER } from "@/components/practice/face"
import { Arrival, ReportUnfair, Thought, Translatable } from "@/components/practice/play-parts"
import type { Playing } from "@/components/practice/use-session"
import { Button } from "@/components/ui/button"
import type { Waiting } from "@/lib/practice/overview"
import type { SessionView } from "@/lib/practice/sessions"

/** What happened, in one or two sentences. Never about the learner's English. */
function sumUp({ outcome, kind, client, chat }: SessionView): [title: string, text?: string] {
  const { scene, jobDone, worked, workedNow } = outcome!
  const name = client!.name
  const isPing = kind === "ping"

  if (scene === "serious") return ["Some things matter more than work", `${name} understands, and there's nothing to practice here.`]
  if (workedNow && worked) return ["That worked!", isPing ? undefined : "This chapter has its star."]
  if (workedNow) return ["You turned it around!", `One message, and ${name} reacted in a very different way.`]
  if (scene === "gave") return ["Friendly, but it cost you", `${name} got more than you had to give.`]
  if (scene === "promised") return ["Careful with that promise", `${name} is counting on it now.`]
  if (scene === "rude") return ["Ouch", `That sounded harder than you probably meant it. ${name} noticed.`]
  if (scene === "cool") return [`${name} is still waiting`, `This was the job: ${chat!.job}`]
  if (!jobDone) return ["Nice chat!", `One thing was still missing: ${chat!.job}`]
  // Everything was right, so it was the hints.
  if (worked) return ["Good chat!"]
  return ["Good chat!", isPing ? "Next time, try it with fewer hints." : "You used all three hints. With fewer, you get the star."]
}

/** What comes out at the end of a story, a rescue or a quick message. */
export function Outcome({ game }: { game: Playing }) {
  const { view, isFresh, report } = game
  const outcome = view.outcome!
  const { id, name } = view.client!
  const [title, text] = sumUp(view)
  const { thought, feelsNow, tip, ours, teaches, compare, slip, nothingToChange, dareDone } = outcome

  return (
    <>
      {outcome.workedNow && isFresh ? <Confetti /> : null}
      <Panel className="text-center">
        <div className="relative mx-auto w-fit">
          <Face who={id} mood={MOOD_AFTER[outcome.scene]} className="size-24" />
          {outcome.worked && view.kind !== "ping" ? (
            <span className="absolute -bottom-1 -right-3 flex size-11 items-center justify-center rounded-full border-4 border-card bg-sun text-ink">
              <Star className="size-5 fill-current" aria-hidden />
            </span>
          ) : null}
        </div>
        <Arrival as="h2" active={isFresh} className="mt-4 font-display text-3xl leading-tight">
          {title}
        </Arrival>
        {text ? <p className="mx-auto mt-1 max-w-sm font-semibold leading-6 text-muted-foreground">{text}</p> : null}
        {outcome.worked && !outcome.workedNow && view.kind !== "ping" ? (
          <p className="mt-1 text-sm font-bold text-muted-foreground">Your star stays. The first try counts.</p>
        ) : null}
        {feelsNow ? (
          <p className="mt-3 flex items-center justify-center gap-2 text-sm font-extrabold">
            <Heart className="size-4 fill-coral text-coral-edge" strokeWidth={2.5} aria-hidden />
            {name} is {feelsNow}.
          </p>
        ) : null}
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {outcome.scene === "serious" ? null : (
            <Tag tone="mint">
              <Check strokeWidth={3} aria-hidden />
              Practiced: {view.skill}
            </Tag>
          )}
          {dareDone ? (
            <Tag tone="grape">
              <Zap strokeWidth={2.5} aria-hidden />
              Short and clear
            </Tag>
          ) : null}
        </div>
      </Panel>

      {thought ? (
        <div className="space-y-2">
          <p className="text-sm font-extrabold text-muted-foreground">What {name} was thinking</p>
          <Thought who={id}>{thought}</Thought>
        </div>
      ) : null}

      {tip ? (
        <Panel className="space-y-3 leading-6">
          <p className="font-semibold">
            {name} read <q className="font-extrabold">{tip.message}</q> as:
          </p>
          <Translatable text={tip.readAs} game={game} className="rounded-2xl bg-coral-soft px-4 py-3 font-bold text-coral-ink" />
          <p className="text-sm font-bold text-muted-foreground">We would write:</p>
          <p className="text-lg font-extrabold">{tip.better}</p>
        </Panel>
      ) : null}

      {compare ? (
        <Panel className="space-y-1">
          <p className="text-sm font-bold text-muted-foreground">Our version of the message you changed:</p>
          <p className="text-lg font-extrabold leading-7">{compare}</p>
        </Panel>
      ) : null}

      {ours ? (
        <Panel className="space-y-1">
          <p className="text-sm font-bold text-muted-foreground">{nothingToChange ? "Another way to say it:" : "We would write:"}</p>
          <p className="text-lg font-extrabold leading-7">{ours}</p>
        </Panel>
      ) : null}

      {teaches ? (
        <Translatable text={teaches} game={game} className="rounded-2xl bg-sky-soft px-4 py-3 font-bold leading-6 text-sky-ink" />
      ) : null}

      {nothingToChange && !ours ? (
        <p className="rounded-2xl bg-mint-soft px-4 py-3 text-center font-extrabold text-mint-ink">
          Nothing to change. This is how people write.
        </p>
      ) : null}

      {slip ? (
        <p className="px-2 text-sm font-semibold leading-6 text-muted-foreground">
          Small slip: {slip} {name} wouldn&apos;t care.
        </p>
      ) : null}

      {view.keep ? <Keep game={game} /> : null}

      <ReportUnfair name={name} messages={view.chat!.turns.map((turn) => turn.text)} onSend={report} />
    </>
  )
}

/** One line from this chat goes into the learner's own collection. */
function Keep({ game: { view, play, busy, error, failed } }: { game: Playing }) {
  const { options, kept } = view.keep!
  const [open, setOpen] = useState(false)
  const [picked, setPicked] = useState<string>()

  if (kept) {
    return (
      <Panel className="border-mint-edge bg-mint-soft text-mint-ink [--chunk:var(--mint-edge)]">
        <Arrival active={!!picked} className="flex items-center gap-2 text-sm font-extrabold">
          <Check className="size-4" strokeWidth={3} aria-hidden />
          Now it&apos;s in{" "}
          <Link href="/practice/lines" className="underline underline-offset-4">
            My lines
          </Link>
        </Arrival>
        <p className="mt-1 text-lg font-extrabold leading-7">{kept.text}</p>
        <p className="mt-1 text-sm font-bold">
          {kept.fits === "friendly" ? "Best with clients you already know." : "You can write this to anyone."}
        </p>
      </Panel>
    )
  }

  if (options.length === 0) return null

  return (
    <Panel className="space-y-4">
      <div>
        <PanelTitle>Keep one line for real life?</PanelTitle>
        <p className="mt-1 text-sm font-semibold leading-6 text-muted-foreground">
          You&apos;ll meet moments where it fits, in later chats.
        </p>
      </div>
      <FormError>{failed === "keep" ? error : ""}</FormError>
      {open ? (
        <ul className="space-y-2.5">
          {options.map(({ text, mine }, index) => (
            <li key={index}>
              <button
                type="button"
                autoFocus={index === 0}
                disabled={!!busy}
                onClick={() => {
                  setPicked(text)
                  void play({ action: "keep", id: view.id, text })
                }}
                className="block w-full rounded-2xl border-2 bg-field px-4 py-3 text-left outline-none transition-colors hover:border-mint-edge hover:bg-mint-soft focus-visible:ring-[3px] focus-visible:ring-ring disabled:opacity-60"
              >
                <span className="block text-xs font-extrabold text-muted-foreground">
                  {busy === "keep" && picked === text ? "Saving…" : mine ? "Yours" : "Ours"}
                </span>
                <span className="font-bold leading-6">{text}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <Button variant="mint" size="lg" className="w-full" onClick={() => setOpen(true)}>
          <Quote />
          Choose a line
        </Button>
      )}
    </Panel>
  )
}

const describeNext = ({ kind, title, client, youStart }: Waiting) =>
  !client ? title : kind === "rescue" ? `Rescue a chat with ${client.name}` : youStart ? `Write to ${client.name}` : `${client.name} wrote to you`

interface WayOnProps {
  next?: Waiting
  /** If nobody waits any more: one more quick message. */
  more?: Waiting
  /** Only chapters can be played again right away. */
  onReplay?: () => void
  busy: boolean
  error: string
  /** Somebody else could be next in a moment. */
  isRefreshing: boolean
}

/** Where to go from here. */
export const WayOn = ({ next, more, onReplay, busy, error, isRefreshing }: WayOnProps) => (
  <nav className="space-y-3 pb-4" aria-label="What's next" inert={isRefreshing}>
    <FormError>{error}</FormError>
    {next ? (
      <Button size="xl" className="w-full" asChild>
        <Link href={`/practice/${next.episode}`}>
          {describeNext(next)}
          <ArrowRight />
        </Link>
      </Button>
    ) : (
      <p className="text-center font-display text-xl">That&apos;s everyone for today.</p>
    )}
    <div className="flex flex-wrap justify-center gap-3">
      <Button variant="outline" asChild>
        <Link href="/practice">Back to the map</Link>
      </Button>
      {!next && more ? (
        <Button variant="ghost" asChild>
          <Link href={`/practice/${more.episode}`}>One more quick message</Link>
        </Button>
      ) : null}
      {onReplay ? (
        <Button variant="ghost" onClick={onReplay} disabled={busy}>
          <RotateCcw />
          Play it again
        </Button>
      ) : null}
    </div>
  </nav>
)
