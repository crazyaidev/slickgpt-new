"use client"

import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react"
import Link from "next/link"
import { Flag, Languages, X } from "lucide-react"

import { FormError } from "@/components/auth/fields"
import { useSubmit } from "@/components/auth/use-submit"
import { Tag } from "@/components/game/parts"
import { Face } from "@/components/practice/face"
import { KINDS } from "@/components/practice/kinds"
import type { Playing } from "@/components/practice/use-session"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { describe } from "@/lib/errors"
import type { SessionView } from "@/lib/practice/sessions"
import { cn } from "@/lib/utils"

interface FrameProps {
  kind: SessionView["kind"]
  /** Whose face stands at the top. */
  who?: string
  title: string
  status?: string
  /** Only for screen readers: something new that doesn't get the focus. */
  news?: string
  children: ReactNode
}

/** The whole screen belongs to one chat. In a very low window everything scrolls together, so that nothing is cut off. */
export const Frame = ({ kind, who, title, status, news, children }: FrameProps) => (
  <main className="board fixed inset-0 flex h-dvh flex-col text-foreground low:block low:overflow-y-auto">
    <header className="flex min-h-16 shrink-0 items-center gap-2 border-b-2 bg-card px-2 py-1.5 md:gap-3 md:px-4">
      <Button variant="ghost" size="icon" asChild>
        <Link href="/practice" aria-label="Back to the practice page">
          <X className="size-5" strokeWidth={2.5} />
        </Link>
      </Button>
      {who ? <Face who={who} /> : null}
      <div className="min-w-0 flex-1">
        <h1 className="truncate font-display text-lg leading-tight">{title}</h1>
        {status ? <p className="text-xs font-bold text-muted-foreground">{status}</p> : null}
      </div>
      {title === KINDS[kind].name ? null : <Tag tone={KINDS[kind].tone}>{KINDS[kind].name}</Tag>}
    </header>
    <p role="status" className="sr-only">
      {news}
    </p>
    {children}
  </main>
)

/** The middle of the screen, as wide as a chat. Long links are broken, so that nothing sticks out on a phone. */
export const Column = ({ className, children }: { className?: string; children: ReactNode }) => (
  <div className={cn("mx-auto w-full max-w-xl px-4 wrap-anywhere", className)}>{children}</div>
)

/**
 * Something new that takes the focus if the button that was pressed is gone. Otherwise the keyboard would start again at
 * the top of the page, and a screen reader would say nothing.
 */
export function Arrival({
  as: Tag = "p",
  active = true,
  className,
  ...props
}: ComponentProps<"p"> & { as?: "p" | "h2"; active?: boolean }) {
  const ref = useRef<HTMLParagraphElement & HTMLHeadingElement>(null)

  useEffect(() => {
    if (active && document.activeElement === document.body) ref.current?.focus({ preventScroll: true })
    // Once, when it appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return <Tag ref={ref} tabIndex={-1} className={cn("outline-none", className)} {...props} />
}

/** What somebody thinks, but would never write. */
export const Thought = ({ who, children }: { who: string; children: string }) => (
  <div className="flex items-end gap-3">
    <Face who={who} />
    <p className="rounded-3xl rounded-bl-lg border-2 border-dashed border-grape-edge bg-grape-soft px-4 py-2.5 text-[15px] font-bold italic leading-6 text-grape-ink">
      “{children}”
    </p>
  </div>
)

/** A hint or a tip, with a button that shows it in the learner's own language. */
export function Translatable({ text, game, className }: { text: string; game: Playing; className?: string }) {
  const [translation, setTranslation] = useState("")
  const { busy, error, submit } = useSubmit()

  return (
    <div className={className}>
      <p className="whitespace-pre-line">{text}</p>
      {translation ? (
        // Arabic and a few others are written from right to left.
        <Arrival lang={game.language?.code} dir="auto" className="mt-2 whitespace-pre-line border-t-2 border-current/20 pt-2">
          {translation}
        </Arrival>
      ) : null}
      {game.language && !translation ? (
        <button
          type="button"
          onClick={submit(async () => setTranslation(await game.translate(text)))}
          disabled={busy}
          className="inline-flex items-center gap-1.5 pb-1 pt-2.5 text-xs font-extrabold underline underline-offset-4"
        >
          <Languages className="size-3.5" aria-hidden />
          {busy ? "One moment…" : game.language.ownName}
        </button>
      ) : null}
      {error ? <p role="alert">{error}</p> : null}
    </div>
  )
}

interface ReportProps {
  name: string
  messages: string[]
  onSend: (message: number, note: string) => Promise<void>
}

/** "That's unfair": the owner of the app reads this one message, nothing else. */
export function ReportUnfair({ name, messages, onSend }: ReportProps) {
  const [step, setStep] = useState<"closed" | "open" | "sending" | "sent">("closed")
  const [message, setMessage] = useState(messages.length - 1)
  const [note, setNote] = useState("")
  const [error, setError] = useState("")

  if (step === "sent") {
    return (
      <Arrival className="text-center text-sm font-bold text-muted-foreground">
        Sent. Thank you, that helps to make {name} fairer.
      </Arrival>
    )
  }

  if (step === "closed") {
    return (
      <Button variant="ghost" size="sm" className="mx-auto flex text-muted-foreground" onClick={() => setStep("open")}>
        <Flag />
        That&apos;s unfair
      </Button>
    )
  }

  return (
    <form
      className="space-y-3 rounded-3xl border-2 border-dashed p-5 text-sm leading-6"
      onSubmit={async (event) => {
        event.preventDefault()
        setStep("sending")
        setError("")
        try {
          await onSend(message, note)
          setStep("sent")
        } catch (problem) {
          setError(describe(problem))
          setStep("open")
        }
      }}
    >
      <Arrival className="font-extrabold">Did {name} get you wrong?</Arrival>
      <p className="text-muted-foreground">
        The person who runs this app will read this one message, and what {name} said about it. Nothing else.
      </p>
      {messages.length > 1 ? (
        <fieldset className="space-y-2">
          <legend className="sr-only">Which message?</legend>
          {messages.map((text, index) => (
            <label key={index} className="flex cursor-pointer items-start gap-2 rounded-2xl border-2 bg-card px-3 py-2">
              <input
                type="radio"
                name="message"
                className="mt-1 size-4 shrink-0 accent-sky-edge"
                checked={message === index}
                onChange={() => setMessage(index)}
              />
              <span className="min-w-0 break-words">{text}</span>
            </label>
          ))}
        </fieldset>
      ) : null}
      <Textarea
        value={note}
        maxLength={500}
        onChange={(event) => setNote(event.target.value)}
        placeholder="What did you mean? (optional)"
        aria-label="What did you mean?"
      />
      <FormError>{error}</FormError>
      <div className="flex gap-3">
        <Button type="submit" variant="coral" disabled={step === "sending"}>
          Send
        </Button>
        <Button type="button" variant="ghost" disabled={step === "sending"} onClick={() => setStep("closed")}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
