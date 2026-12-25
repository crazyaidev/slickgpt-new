"use client"

import { useEffect, useRef, useState } from "react"
import { ArrowLeft, ArrowUp, Lightbulb } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import type { FlipResult, LastTime, MessageResult } from "@/lib/practice/play"
import { askServer, Bubble, ExplainedBubble } from "./parts"
import type { ChatId, PlayedChat, Try } from "./record"

interface ChatScreenProps {
  code: string
  id: ChatId
  chat: PlayedChat
  last?: LastTime
  onChange: (change: Partial<PlayedChat>) => void
  onExplain: (text: string) => Promise<void>
  onLeave: () => void
}

const HINTS = 3

export function ChatScreen({ code, id, chat, last, onChange, onExplain, onLeave }: ChatScreenProps) {
  const { opened, tries, draft, hints } = chat
  const attempt = tries[tries.length - 1]
  const { turns, kept } = attempt
  const latest = turns[turns.length - 1]
  const wentBack = tries.length > 1

  const [busy, setBusy] = useState<"message" | "flip" | "hint" | null>(null)
  const [error, setError] = useState("")
  const [hintShown, setHintShown] = useState(false)
  const readyAt = useRef(Date.now())
  const end = useRef<HTMLDivElement>(null)

  const over = !!latest?.over
  const guessing = !!latest?.hunchNext && !wentBack && chat.guess === null
  const needsHelp = !!latest?.needsHelp

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" })
  }, [turns.length, busy, guessing, hintShown, error])

  const changeAttempt = (change: Partial<Try>) => [...tries.slice(0, -1), { ...attempt, ...change }]
  const soFar = {
    code,
    chat: id,
    opening: opened.opening,
    turns: turns.map(({ text, labels, reply }) => ({ text, labels, reply })),
  }

  const run = async (what: NonNullable<typeof busy>, action: () => Promise<void>) => {
    if (busy) return
    setBusy(what)
    setError("")
    try {
      await action()
    } catch (problem) {
      setError((problem as Error).message)
    }
    setBusy(null)
  }

  const sending = busy === "message"
  const text = draft.trim()

  const send = () =>
    run("message", async () => {
      if (!text) return
      const seconds = Math.round((Date.now() - readyAt.current) / 1000)
      const result = await askServer<MessageResult>({ ...soFar, action: "message", text, last })

      onChange({ draft: "", tries: changeAttempt({ turns: [...turns, { ...result, text, seconds }] }) })
      setHintShown(false)
      readyAt.current = Date.now()
    })

  const turnTheScreen = () =>
    run("flip", async () => {
      const flip = await askServer<FlipResult>({ ...soFar, action: "flip", hints: hints.length })
      const now = Date.now()

      onChange({
        tries: changeAttempt({ flip, flippedAt: now }),
        // After painful news there is nothing to change.
        finishedAt: wentBack || flip.scene === "serious" ? now : null,
      })
    })

  const showHint = () =>
    run("hint", async () => {
      if (!hintShown && hints.length > 0 && !needsHelp) return setHintShown(true)
      if (hints.length < HINTS) {
        const { hint } = await askServer<{ hint: string }>({ code, chat: id, action: "hint", step: hints.length })
        onChange({ hints: [...hints, hint] })
      }
      setHintShown(true)
    })

  return (
    <main className="fixed inset-0 flex h-dvh flex-col bg-background text-foreground">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border px-2">
        <Button variant="ghost" size="icon" className="rounded-full" onClick={onLeave} aria-label="Back to the inbox">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-sm font-semibold">{opened.client}</h1>
          <p className="text-xs text-muted-foreground">{over ? "offline" : sending ? "typing…" : "online"}</p>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-lg flex-col gap-2 px-4 py-4" aria-live="polite">
          <p className="pb-2 text-center text-xs text-muted-foreground">
            Tap a message from {opened.client} to read it in plain English.
          </p>

          {opened.opening.map((line, index) => (
            <ExplainedBubble key={index} text={line} meaning={chat.plain[line]} onAsk={onExplain} />
          ))}

          {turns.map((turn, index) => (
            <div key={index} className="flex flex-col gap-2">
              <Bubble mine>{turn.text}</Bubble>
              {turn.reply.map((line, number) => (
                <ExplainedBubble key={number} text={line} meaning={chat.plain[line]} onAsk={onExplain} />
              ))}
            </div>
          ))}

          {sending && text ? <Bubble mine>{text}</Bubble> : null}

          {wentBack && turns.length === kept && !sending ? (
            <p className="pt-2 text-center text-sm text-muted-foreground">
              You&apos;re back at this moment. Change your message, then send it.
            </p>
          ) : null}
          {over ? <p className="pt-3 text-center text-sm text-muted-foreground">{opened.client} had to go.</p> : null}
          <div ref={end} />
        </div>
      </div>

      <footer className="shrink-0 border-t border-border bg-card">
        <div className="mx-auto w-full max-w-lg space-y-3 px-4 py-3">
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}

          {over ? (
            <Button className="h-12 w-full rounded-2xl text-base" onClick={turnTheScreen} disabled={!!busy}>
              {busy ? `${opened.client} is writing to a friend…` : `See what ${opened.client} really thought`}
            </Button>
          ) : guessing ? (
            <div className="space-y-2">
              <p className="font-medium">{opened.question}</p>
              {opened.answers.map((answer, index) => (
                <Button
                  key={answer}
                  variant="outline"
                  className="h-auto w-full justify-start whitespace-normal rounded-2xl px-4 py-2.5 text-left"
                  onClick={() => {
                    onChange({ guess: index })
                    readyAt.current = Date.now()
                  }}
                >
                  {answer}
                </Button>
              ))}
            </div>
          ) : (
            <>
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1 text-xs leading-5 text-muted-foreground">
                  <p className="font-medium text-foreground">{opened.job}</p>
                  <ul className="list-disc pl-4">
                    {[...opened.facts, opened.because].map((fact) => (
                      <li key={fact}>{fact}</li>
                    ))}
                  </ul>
                </div>
                <Button
                  variant={needsHelp ? "default" : "outline"}
                  size="sm"
                  className="rounded-full"
                  onClick={showHint}
                  disabled={!!busy || (hintShown && hints.length >= HINTS)}
                >
                  <Lightbulb className="h-4 w-4" />
                  {hintShown ? "More" : "Stuck?"}
                </Button>
              </div>

              {latest?.hunchNext ? <p className="text-sm">One last message to {opened.client}:</p> : null}

              {hintShown && hints.length > 0 ? (
                <p className="whitespace-pre-line rounded-2xl bg-secondary px-4 py-2.5 text-sm">
                  {hints[hints.length - 1]}
                </p>
              ) : null}

              <form
                className="flex items-end gap-2"
                onSubmit={(event) => {
                  event.preventDefault()
                  void send()
                }}
              >
                <Textarea
                  aria-label={`Your message to ${opened.client}`}
                  placeholder={sending ? "" : "Your message"}
                  value={sending ? "" : draft}
                  onChange={(event) => onChange({ draft: event.target.value })}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault()
                      void send()
                    }
                  }}
                  enterKeyHint="send"
                  maxLength={600}
                  rows={1}
                  disabled={sending}
                  className="max-h-36 min-h-11 flex-1 resize-none rounded-2xl"
                />
                <Button
                  type="submit"
                  size="icon"
                  className="size-11 rounded-full"
                  disabled={!!busy || !text}
                  aria-label="Send"
                >
                  <ArrowUp className="h-4 w-4" />
                </Button>
              </form>
            </>
          )}
        </div>
      </footer>
    </main>
  )
}
