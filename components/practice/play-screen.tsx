"use client"

import { useEffect, useRef } from "react"
import Link from "next/link"

import { FormError } from "@/components/auth/fields"
import { ChatStage } from "@/components/practice/chat-stage"
import { Typing } from "@/components/practice/bubble"
import { FlipStage } from "@/components/practice/flip-stage"
import { describeVerdict, KillerStage } from "@/components/practice/killer-stage"
import { Outcome, WayOn } from "@/components/practice/outcome"
import { Column, Frame } from "@/components/practice/play-parts"
import { SwapStage } from "@/components/practice/swap-stage"
import { useSession } from "@/components/practice/use-session"
import { Button } from "@/components/ui/button"
import type { Language } from "@/lib/practice/languages"
import type { Waiting } from "@/lib/practice/overview"
import type { SessionView } from "@/lib/practice/sessions"
import { cn } from "@/lib/utils"

interface PlayScreenProps {
  about: Waiting
  /** The unfinished chat, or the last finished one. */
  saved: SessionView | null
  /** Who waits after this one. */
  next?: Waiting
  /** One more quick message, if nobody waits any more. */
  more?: Waiting
  /** The learner's own language, if hints can be shown in it. */
  language?: Language
}

/** For screen readers: what a tap has brought, if nothing new takes the focus. */
function describeNews({ killer, chat, swap }: SessionView) {
  if (killer?.answer && chat?.turns.length === 0) return `${describeVerdict(killer.answer)} ${killer.answer.thought}`
  if (swap?.picked !== undefined) return `You chose freelancer ${swap.picked + 1}. ${swap.messages[swap.picked].comment}`
}

/** One chat of the English practice, from the first line to the result. */
export function PlayScreen({ about, saved, next, more, language }: PlayScreenProps) {
  const { view, isRefreshing, ...session } = useSession(saved, language)
  const { play, busy, error, failed, isFresh } = session
  const hasStarted = useRef(false)

  const { episode, kind, title, client } = about
  const start = () => play({ action: "start", episode })

  useEffect(() => {
    if (view || hasStarted.current) return
    hasStarted.current = true
    void start()
    // Once, when the page opens. Not while it's being loaded, because links load pages in advance.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!view) {
    return (
      <Frame kind={kind} who={client?.id} title={client?.name ?? title}>
        <Column className="space-y-4 py-6">
          {error ? (
            <>
              <FormError>{error}</FormError>
              <div className="flex gap-3">
                <Button asChild>
                  <Link href="/practice">Back to the map</Link>
                </Button>
                <Button variant="outline" onClick={start} disabled={!!busy}>
                  Try again
                </Button>
              </div>
            </>
          ) : (
            <Typing />
          )}
        </Column>
      </Frame>
    )
  }

  const game = { ...session, view }
  const { stage } = view
  const isTurned = kind === "story" && (stage === "flipped" || stage === "finished")
  const place = `${view.id}-${view.take}`

  const result =
    stage === "finished" ? (
      <div className={cn("space-y-5", isFresh && !isTurned && "animate-in fade-in fill-mode-both delay-1000 duration-500")}>
        {view.outcome ? <Outcome key={place} game={game} /> : null}
        <WayOn
          next={next}
          more={more}
          busy={!!busy}
          error={failed === "start" ? error : ""}
          isRefreshing={isRefreshing}
          onReplay={kind === "ping" ? undefined : start}
        />
      </div>
    ) : null

  return (
    <Frame
      kind={kind}
      who={client?.id}
      title={client?.name ?? title}
      status={isTurned ? `${client?.name}'s side of it` : kind === "ping" || !client ? undefined : title}
      news={isFresh ? describeNews(view) : undefined}
    >
      {stage === "killer" ? (
        <KillerStage game={game} />
      ) : kind === "swap" ? (
        <SwapStage key={place} game={game}>
          {result}
        </SwapStage>
      ) : isTurned ? (
        <FlipStage key={`${place}-flip`} game={game}>
          {result}
        </FlipStage>
      ) : (
        <ChatStage key={place} game={game}>
          {result ? <div className="pt-4">{result}</div> : null}
        </ChatStage>
      )}
    </Frame>
  )
}
