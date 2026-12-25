"use client"

import { useEffect, useState } from "react"
import { Check, Copy, Lock } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import type { OpenedChat, Use } from "@/lib/practice/play"
import { ChatScreen } from "./chat-screen"
import { FlipScreen } from "./flip-screen"
import { askServer, Screen } from "./parts"
import { CHATS, describe, isTomorrow, lastTime, type ChatId, type PlayedChat, type Saved } from "./record"

const STORAGE_KEY = "flip-side-test"

const load = (): Saved | null => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null")
  } catch {
    return null
  }
}

export function TryGame({ code, owner }: { code: string; owner: boolean }) {
  // undefined until the browser's storage has been read.
  const [saved, setSaved] = useState<Saved | null>()
  const [openId, setOpenId] = useState<ChatId | null>(null)
  const [error, setError] = useState("")

  useEffect(() => setSaved(load()), [])

  useEffect(() => {
    if (saved) localStorage.setItem(STORAGE_KEY, JSON.stringify(saved))
  }, [saved])

  const changeChat = (id: ChatId, change: (chat: PlayedChat) => Partial<PlayedChat>) =>
    setSaved((current) => {
      const chat = current?.chats[id]
      return current && chat ? { ...current, chats: { ...current.chats, [id]: { ...chat, ...change(chat) } } } : current
    })

  const open = async (id: ChatId, current: Saved) => {
    setError("")
    if (current.chats[id]) return setOpenId(id)

    try {
      const last = id === "dan-3" ? lastTime(current.chats["dan-2"]) : undefined
      const opened = await askServer<OpenedChat>({ code, action: "open", chat: id, last })
      const chat: PlayedChat = {
        opened,
        startedAt: Date.now(),
        tries: [{ kept: 0, turns: [], flip: null, flippedAt: null }],
        guess: null,
        hints: [],
        draft: "",
        finishedAt: null,
        comment: "",
        plain: {},
        plainUses: [],
      }
      setSaved({ ...current, chats: { ...current.chats, [id]: chat } })
      setOpenId(id)
    } catch (problem) {
      setError((problem as Error).message)
    }
  }

  if (saved === undefined) return null

  if (!saved) {
    return (
      <Welcome error={error} onStart={() => open("dan-2", { agreedAt: Date.now(), chats: {} })} />
    )
  }

  const chat = openId ? saved.chats[openId] : undefined

  if (openId && chat) {
    const screen = {
      chat,
      onChange: (change: Partial<PlayedChat>) => changeChat(openId, () => change),
      onExplain: async (text: string) => {
        const { meaning, uses } = await askServer<{ meaning: string; uses: Use[] }>({ code, action: "plain", text }).catch(
          () => ({ meaning: "", uses: [] }),
        )
        if (!meaning) return
        changeChat(openId, ({ plain, plainUses }) => ({
          plain: { ...plain, [text]: meaning },
          plainUses: [...plainUses, ...uses],
        }))
      },
      onLeave: () => setOpenId(null),
    }

    return chat.tries[chat.tries.length - 1].flip ? (
      <FlipScreen {...screen} />
    ) : (
      <ChatScreen
        {...screen}
        code={code}
        id={openId}
        last={openId === "dan-3" ? lastTime(saved.chats["dan-2"]) : undefined}
      />
    )
  }

  const first = saved.chats["dan-2"]
  const hasFlipped = !!first?.tries[0].flip
  const secondIsOpen = !!saved.chats["dan-3"] || isTomorrow(first, Date.now()) || (owner && hasFlipped)

  return (
    <Screen className="gap-4">
      <h1 className="text-2xl font-semibold">Your inbox</h1>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      <ul className="space-y-3">
        {CHATS.map((id) => {
          const chat = saved.chats[id]
          const locked = id === "dan-3" && !secondIsOpen
          if (locked && !hasFlipped) return null

          return (
            <li key={id}>
              <button
                type="button"
                disabled={locked}
                onClick={() => open(id, saved)}
                className="flex w-full items-center gap-3 rounded-3xl border border-border bg-card p-4 text-left transition-colors enabled:hover:bg-accent/50 disabled:text-muted-foreground"
              >
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground">
                  D
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">Dan</span>
                  <span className="block truncate text-sm text-muted-foreground">
                    {locked ? "Will write again tomorrow" : chat ? previewOf(chat) : "New message"}
                  </span>
                </span>
                {locked ? (
                  <Lock className="h-4 w-4" aria-hidden />
                ) : (
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {chat?.finishedAt ? "Finished" : chat ? "Not finished" : "New"}
                  </span>
                )}
              </button>
            </li>
          )
        })}
      </ul>

      {hasFlipped ? <CopyChats saved={saved} /> : null}

      {owner ? (
        <Button
          variant="ghost"
          className="mt-auto rounded-2xl"
          onClick={() => {
            if (!confirm("Delete both chats in this browser and start again?")) return
            localStorage.removeItem(STORAGE_KEY)
            setSaved(null)
          }}
        >
          Start again (only you see this)
        </Button>
      ) : null}
    </Screen>
  )
}

const previewOf = ({ opened, tries }: PlayedChat) => {
  const turns = tries[tries.length - 1].turns
  return turns[turns.length - 1]?.reply.at(-1) ?? opened.opening.at(-1)
}

function Welcome({ error, onStart }: { error: string; onStart: () => Promise<void> }) {
  const [starting, setStarting] = useState(false)

  return (
    <Screen className="justify-center gap-5 text-[15px] leading-7">
      <h1 className="text-2xl font-semibold">Two short chats with Dan</h1>
      <p>
        Dan has a small fitness app, and you&apos;re building a sign-up page for him. Dan isn&apos;t real, but he reacts
        like a real client.
      </p>
      <p>
        Write to him the way you would write to a client. Nobody grades your English. After the chat, you&apos;ll see
        what Dan was really thinking.
      </p>
      <p>Dan writes to you today and tomorrow. Please use the same device and the same browser for both chats.</p>

      <div className="space-y-2 rounded-3xl border border-border bg-card p-5 text-sm leading-6">
        <p className="font-medium">Before you start</p>
        <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
          <li>An AI from OpenAI plays Dan, so your messages go to OpenAI. Please don&apos;t write anything private.</li>
          <li>Your chats stay in this browser until you copy them and send them to us.</li>
          <li>
            We may show some of your messages to real clients, without your name, to check if Dan reacts like they
            would.
          </li>
        </ul>
      </div>

      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <Button
        className="h-12 rounded-2xl text-base"
        disabled={starting}
        onClick={async () => {
          setStarting(true)
          await onStart()
          setStarting(false)
        }}
      >
        I agree. Let&apos;s start
      </Button>
    </Screen>
  )
}

function CopyChats({ saved }: { saved: Saved }) {
  const [copied, setCopied] = useState(false)
  const [byHand, setByHand] = useState("")

  const copy = async () => {
    const text = describe(saved)
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
    } catch {
      setByHand(text)
    }
  }

  return (
    <section className="space-y-3 rounded-3xl border border-border bg-card p-5 text-sm leading-6">
      <p>Please send your chats to the person who gave you this link. Copy them here, then paste them into a message.</p>
      <Button variant="outline" className="h-11 w-full rounded-2xl" onClick={copy}>
        {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
        {copied ? "Copied. Now paste them into a message" : "Copy my chats"}
      </Button>
      {byHand ? (
        <>
          <p>Your browser doesn&apos;t allow copying. Please select all of this text and copy it yourself:</p>
          <Textarea readOnly value={byHand} onFocus={(event) => event.target.select()} className="h-40 text-xs" />
        </>
      ) : null}
    </section>
  )
}
