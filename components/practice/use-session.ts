"use client"

import { useCallback, useState, useTransition } from "react"
import { useRouter } from "next/navigation"

import { useFreshAfterBack } from "@/components/practice/use-fresh-after-back"
import { describe, PlainError, readError } from "@/lib/errors"
import type { Language } from "@/lib/practice/languages"
import type { SessionView } from "@/lib/practice/sessions"

/** This page is older than the chat: it went on in another tab. */
class Outdated extends PlainError {}

async function askServer<T>(body: object): Promise<T> {
  const response = await fetch("/api/practice", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })

  if (!response.ok) throw new (response.status === 409 ? Outdated : PlainError)(await readError(response))
  return (response.status === 204 ? undefined : await response.json()) as T
}

/** A step of the chat, or anything else that has to be asked on the way. */
export type Step = { action: string } & Record<string, unknown>

/** Everything the screens of one chat share. */
export interface Playing {
  view: SessionView
  /** Which step is on its way. */
  busy: string | null
  error: string
  /** Which step didn't work. The reason is in "error". */
  failed?: string
  /** Something has been played on this visit, so the screens may move. A saved screen just stands there. */
  isFresh: boolean
  /** Sends the next step. Returns false if it didn't work: then the reason is in "error". */
  play: (step: Step) => Promise<boolean>
  /** What the client's messages mean in plain English, as far as somebody has asked. */
  meanings: Record<string, string>
  explain: (text: string) => Promise<void>
  /** The learner's language, if they've chosen one. */
  language?: Language
  translate: (text: string) => Promise<string>
  /** "That's unfair", about one of the learner's messages. */
  report: (message: number, note: string) => Promise<void>
}

export function useSession(saved: SessionView | null, language: Language | undefined) {
  const [view, setView] = useState(saved)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState("")
  const [failed, setFailed] = useState<string>()
  const [isFresh, setIsFresh] = useState(false)
  const [meanings, setMeanings] = useState<Record<string, string>>({})
  const [isRefreshing, startRefresh] = useTransition()
  const router = useRouter()

  useFreshAfterBack()

  const play = useCallback(
    async (step: Step) => {
      setBusy(step.action)
      setError("")
      setFailed(undefined)
      try {
        const next = await askServer<SessionView>(step)
        setView(next)
        // Keeping a line changes nothing about the screen around it.
        if (step.action !== "keep") setIsFresh(true)
        // The other pages show who waits and what is finished.
        if (next.stage === "finished" || step.action === "start") startRefresh(() => router.refresh())
        return true
      } catch (problem) {
        let reason: unknown = problem
        if (problem instanceof Outdated && step.id) {
          // What the learner has typed stays in the text box.
          await askServer<SessionView>({ action: "load", id: step.id }).then(setView, (other: unknown) => {
            reason = other
          })
        }
        setFailed(step.action)
        setError(describe(reason))
        return false
      } finally {
        setBusy(null)
      }
    },
    [router],
  )

  const ask = async (text: string, translate: boolean) =>
    (await askServer<{ meaning: string }>({ action: "plain", text, translate })).meaning

  const explain = async (text: string) => {
    const meaning = await ask(text, false).catch(() => "")
    if (meaning) setMeanings((known) => ({ ...known, [text]: meaning }))
  }

  return {
    view,
    busy,
    error,
    failed,
    isFresh,
    /** The server is working out who waits next. */
    isRefreshing,
    play,
    meanings,
    explain,
    language,
    translate: (text: string) => ask(text, true),
    report: (message: number, note: string) => askServer<void>({ action: "report", id: view?.id, message, note }),
  }
}
