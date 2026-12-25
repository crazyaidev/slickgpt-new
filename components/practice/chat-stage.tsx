"use client"

import { useEffect, useRef, useState } from "react"
import { ArrowUp, Lightbulb, Target, Zap } from "lucide-react"

import { FormError } from "@/components/auth/fields"
import { Bubble, ClientLine, Typing } from "@/components/practice/bubble"
import { describeVerdict } from "@/components/practice/killer-stage"
import { Arrival, Column, Thought, Translatable } from "@/components/practice/play-parts"
import type { Playing } from "@/components/practice/use-session"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { saveDraft } from "@/lib/data/practice"
import { cn } from "@/lib/utils"

const HINTS = 3
const DARE_WORDS = 15
const SAVE_AFTER_MS = 800

const countWords = (text: string) => text.trim().split(/\s+/).filter(Boolean).length

/** The answers to "What's going on?" have a color each, like in a quiz. */
const ANSWERS = ["mint", "sky", "coral", "grape"] as const

/** On a phone this would open the keyboard, and nobody could read the messages first. */
const focus = (box: HTMLElement | null) => {
  if (matchMedia("(pointer: fine)").matches) box?.focus()
}

/** The chat itself, from the first line to the last. "children" stands below it once it's over. */
export function ChatStage({ game, children }: { game: Playing; children?: React.ReactNode }) {
  const { view, busy, error, play, meanings, explain } = game
  const { client, stage, killer } = view
  const chat = view.chat!
  const name = client!.name

  const [draft, setDraft] = useState(chat.draft)
  const [hintShown, setHintShown] = useState(false)
  const [guess, setGuess] = useState<number>()
  /** Messages from before this visit don't pop up again. */
  const [seen] = useState(chat.turns.length)
  const saved = useRef(chat.draft)
  const unsaved = useRef<string>(undefined)
  const end = useRef<HTMLDivElement>(null)
  const lastTurn = useRef<HTMLDivElement>(null)
  const help = useRef<HTMLDivElement>(null)
  const box = useRef<HTMLTextAreaElement>(null)

  const sending = busy === "message"
  const text = draft.trim()
  const words = countWords(draft)
  const mostWords = chat.maxWords ?? (chat.dare ? DARE_WORDS : undefined)
  const tooLong = !!chat.maxWords && words > chat.maxWords
  const guessing = stage === "hunch" && guess === undefined
  const hints = chat.hints
  const nobody = chat.opening.length === 0 && chat.before.length === 0 && chat.turns.length === 0
  const isFinished = stage === "finished"

  useEffect(() => {
    // The last answer stays in sight, with the result below it.
    if (isFinished) lastTurn.current?.scrollIntoView({ block: "start" })
  }, [isFinished])

  useEffect(() => {
    if (!isFinished) end.current?.scrollIntoView({ block: "end" })
  }, [isFinished, chat.turns.length, sending, guessing, hintShown, error])

  useEffect(() => {
    help.current?.scrollTo({ top: help.current.scrollHeight })
  }, [hintShown, hints.length])

  useEffect(() => {
    if (!sending) focus(box.current)
  }, [stage, guessing, sending])

  useEffect(() => {
    unsaved.current = draft === saved.current || sending ? undefined : draft
    if (unsaved.current === undefined) return

    const timer = setTimeout(() => {
      saved.current = draft
      unsaved.current = undefined
      void saveDraft(view.id, draft)
    }, SAVE_AFTER_MS)
    return () => clearTimeout(timer)
  }, [draft, sending, view.id])

  // Leaving the chat right after typing.
  useEffect(
    () => () => {
      if (unsaved.current !== undefined) void saveDraft(view.id, unsaved.current)
    },
    [view.id],
  )

  const send = async () => {
    if (!text || busy || tooLong) return
    const sent = await play({
      action: "message",
      id: view.id,
      take: view.take,
      turn: chat.turns.length + 1,
      text,
      hunch: guess,
    })
    if (!sent) return
    saved.current = ""
    setDraft("")
    setGuess(undefined)
    setHintShown(false)
  }

  const showHint = async () => {
    if (busy) return
    // The first tap brings back the hint they've already had, unless the client has just asked something simpler.
    if ((hintShown || hints.length === 0 || chat.needsHelp) && hints.length < HINTS) {
      await play({ action: "hint", id: view.id, step: hints.length + 1 })
    }
    setHintShown(true)
    focus(box.current)
  }

  return (
    <>
      <div className="flex-1 overflow-y-auto">
        <Column className="flex flex-col gap-3 py-5">
          <div className="flex flex-col gap-3" aria-live="polite">
            {chat.before.map((line, index) => (
              <Bubble key={index} mine={line.mine} className="opacity-75 grayscale">
                {line.text}
              </Bubble>
            ))}

            {killer?.answer ? (
              <div className="space-y-3 py-1">
                {killer.answer.right !== null ? (
                  <Bubble mine className="line-through opacity-75 grayscale">
                    {killer.messages[killer.answer.right].text}
                  </Bubble>
                ) : null}
                <p className="text-center font-display text-lg">{describeVerdict(killer.answer)}</p>
                <p className="text-center text-sm font-bold text-muted-foreground">
                  {killer.answer.right === null ? `Where ${name} was:` : `What ${name} thought:`}
                </p>
                <div className="flex justify-center">
                  <Thought who={client!.id}>{killer.answer.thought}</Thought>
                </div>
              </div>
            ) : (
              <p className="text-center text-xs font-bold text-muted-foreground">
                {nobody ? `${name} hasn't written today. You go first.` : `Tap a message from ${name} to read it in plain English.`}
              </p>
            )}

            {chat.opening.map((line, index) => (
              <ClientLine key={index} text={line} meaning={meanings[line]} onAsk={explain} />
            ))}

            {chat.turns.map((turn, index) => (
              <div
                key={index}
                ref={index === chat.turns.length - 1 ? lastTurn : undefined}
                className="flex scroll-mt-4 flex-col gap-3"
              >
                <Bubble mine>{turn.text}</Bubble>
                {turn.reply.map((line, number) => (
                  <div
                    key={number}
                    className={cn("origin-bottom-left", index >= seen && "animate-pop")}
                    style={{ animationDelay: `${number * 600}ms` }}
                  >
                    <ClientLine text={line} meaning={meanings[line]} onAsk={explain} />
                  </div>
                ))}
              </div>
            ))}

            {sending && text ? (
              // It comes again with the answer. Then a screen reader says it.
              <div aria-hidden>
                <Bubble mine>{text}</Bubble>
              </div>
            ) : null}
            {sending ? (
              <div>
                <p className="sr-only">{name} is typing…</p>
                <Typing />
              </div>
            ) : null}

            {chat.kept !== undefined && chat.turns.length === chat.kept && !sending ? (
              <p className="text-center text-sm font-bold text-muted-foreground">
                You&apos;re back at this moment. Change your message, then send it.
              </p>
            ) : null}
            {stage === "over" ? (
              <Arrival active={game.isFresh} className="pt-2 text-center text-sm font-bold text-muted-foreground">
                {name} had to go.
              </Arrival>
            ) : null}
          </div>
          {children}
          <div ref={end} />
        </Column>
      </div>

      {isFinished ? null : (
        <footer className="shrink-0 border-t-2 bg-card">
          <Column className="flex flex-col gap-3 py-3">
            {/* On a phone with an open keyboard or large letters there is little room. The text box always stays. */}
            <div
              ref={help}
              className={cn("-mx-4 -my-1.5 space-y-3 overflow-y-auto px-4 py-1.5", guessing ? "max-h-[70dvh]" : "max-h-[40dvh]")}
            >
              <FormError>{error}</FormError>

              {stage === "over" ? (
                <Button
                  size="xl"
                  className="w-full"
                  disabled={!!busy}
                  onClick={() => play({ action: "flip", id: view.id })}
                >
                  {busy ? `${name} is writing to a friend…` : `See what ${name} really thought`}
                </Button>
              ) : guessing ? (
                <div className="space-y-2.5">
                  <Arrival active={game.isFresh} className="font-display text-xl">
                    {view.hunch!.question}
                  </Arrival>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {view.hunch!.answers.map((answer, index) => (
                      <Button
                        key={answer}
                        variant={ANSWERS[index]}
                        className="h-auto min-h-12 justify-start whitespace-normal px-4 py-2.5 text-left"
                        onClick={() => setGuess(index)}
                      >
                        {answer}
                      </Button>
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <div className="max-h-[27dvh] min-w-0 space-y-1 overflow-y-auto">
                      <p className="flex items-start gap-2 text-sm font-extrabold leading-5">
                        <Target className="mt-0.5 size-4 shrink-0 text-coral-ink" strokeWidth={2.5} aria-hidden />
                        {chat.job}
                      </p>
                      <ul className="list-disc space-y-0.5 pl-6 text-xs font-semibold leading-5 text-muted-foreground">
                        {[...chat.facts, ...(chat.because ? [chat.because] : [])].map((fact) => (
                          <li key={fact}>{fact}</li>
                        ))}
                      </ul>
                    </div>
                    <Button
                      variant={chat.needsHelp ? "default" : "outline"}
                      size="sm"
                      className={cn(chat.needsHelp && !hintShown && "animate-wiggle")}
                      onClick={showHint}
                      aria-disabled={!!busy}
                      disabled={hintShown && hints.length >= HINTS}
                    >
                      <Lightbulb />
                      {hintShown ? "More" : "Stuck?"}
                    </Button>
                  </div>

                  <div role="status" className="empty:hidden">
                    {hintShown && hints.length > 0 ? (
                      <Translatable
                        key={hints.length}
                        text={hints[hints.length - 1]}
                        game={game}
                        className="rounded-2xl bg-sky-soft px-4 py-2.5 text-sm font-bold text-sky-ink"
                      />
                    ) : null}
                  </div>

                  {chat.dare && chat.turns.length === 0 ? (
                    <p className="flex items-center gap-2 text-sm font-extrabold text-grape-ink">
                      <Zap className="size-4 shrink-0" strokeWidth={2.5} aria-hidden />
                      Want it harder? Do it in {DARE_WORDS} words or fewer each time.
                    </p>
                  ) : null}

                  {chat.lastNext ? <p className="text-sm font-extrabold">One last message to {name}:</p> : null}
                </>
              )}
            </div>

            {stage === "over" || guessing ? null : (
              <form
                className="flex items-end gap-2"
                onSubmit={(event) => {
                  event.preventDefault()
                  void send()
                }}
              >
                <div className="relative min-w-0 flex-1">
                  <Textarea
                    ref={box}
                    aria-label={`Your message to ${name}`}
                    placeholder={sending ? "" : "Your message"}
                    value={sending ? "" : draft}
                    onChange={(event) => setDraft(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                        event.preventDefault()
                        void send()
                      }
                    }}
                    enterKeyHint="send"
                    maxLength={600}
                    rows={1}
                    readOnly={sending}
                    className={cn("max-h-36 min-h-12 resize-none font-semibold md:text-[15px]", mostWords && "pr-16")}
                  />
                  {mostWords && !sending ? (
                    <span
                      className={cn(
                        "absolute bottom-3.5 right-3 text-xs font-extrabold",
                        words > mostWords ? "text-coral-ink" : "text-muted-foreground",
                      )}
                    >
                      {words}/{mostWords}
                    </span>
                  ) : null}
                </div>
                <Button type="submit" size="icon-lg" disabled={!!busy || !text || tooLong} aria-label="Send">
                  <ArrowUp className="size-5" strokeWidth={3} />
                </Button>
              </form>
            )}
          </Column>
        </footer>
      )}
    </>
  )
}
