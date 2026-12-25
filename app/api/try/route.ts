import { NextResponse } from "next/server"

import { codeForOpenAI, isInvited } from "@/app/try/codes"
import { askOpenAI } from "@/lib/ai/run"
import { findChat } from "@/lib/practice/content"
import {
  answerMessage,
  findHint,
  makeFlip,
  openChat,
  sayItPlainly,
  type Ask,
  type LastTime,
  type Turn,
} from "@/lib/practice/play"

// The server of the test page, which works without accounts and without a database: the browser keeps the chat and
// sends it along each time.

export const maxDuration = 60

const LONGEST_MESSAGE = 600

interface Body {
  code?: unknown
  action?: unknown
  chat?: unknown
  text?: unknown
  step?: unknown
  hints?: unknown
  opening?: unknown
  turns?: unknown
  last?: unknown
}

const isText = (value: unknown): value is string => typeof value === "string" && value.length <= LONGEST_MESSAGE
const isListOf = <T>(value: unknown, atMost: number, check: (item: unknown) => item is T): value is T[] =>
  Array.isArray(value) && value.length <= atMost && value.every(check)

const isTurn = (value: unknown): value is Turn => {
  const turn = value as Turn | null
  return (
    isText(turn?.text) &&
    isListOf(turn.reply, 5, isText) &&
    [turn.labels?.feels, turn.labels?.tone, turn.labels?.because].every(isText)
  )
}

const isLastTime = (value: unknown): value is LastTime => {
  const last = value as LastTime | null
  const remembers = last?.remembers
  return (
    ["warm", "fine", "cool"].includes(last?.ending as string) &&
    [remembers?.promise, remembers?.detail, remembers?.opener].every((text) => text == null || isText(text))
  )
}

const refuse = (error: string, status: number) => NextResponse.json({ error }, { status })

export async function POST(request: Request) {
  const body: Body | null = await request.json().catch(() => null)
  const apiKey = process.env.OPENAI_API_KEY

  if (!body || !isInvited(body.code)) return refuse("This link doesn't work.", 404)
  if (!apiKey) return refuse("The test page isn't ready yet.", 503)

  const { action, chat, text, opening, turns } = body
  const last = isLastTime(body.last) ? body.last : undefined
  const person = codeForOpenAI(body.code)
  const ask: Ask = (question) => askOpenAI({ ...question, apiKey, person })
  const found = typeof chat === "string" ? findChat(chat) : undefined
  const story = found?.chat.kind === "story" ? { ...found, chat: found.chat } : undefined

  try {
    if (action === "plain" && isText(text) && text.trim()) {
      return NextResponse.json(await sayItPlainly(text, ask))
    }

    if (action === "open" && story) return NextResponse.json(openChat(story, last))
    if (action === "hint" && story) return NextResponse.json({ hint: findHint(story, Number(body.step)) ?? null })

    if (story && isListOf(opening, 5, isText) && isListOf(turns, story.chat.budget.atMost, isTurn)) {
      if (action === "message" && isText(text) && text.trim() && turns.length < story.chat.budget.atMost) {
        return NextResponse.json(
          await answerMessage(story, { opening, turns }, text.trim(), last?.remembers ?? null, ask),
        )
      }

      if (action === "flip" && turns.length > 0) {
        return NextResponse.json(await makeFlip(story, { opening, turns }, Number(body.hints) || 0, ask))
      }
    }
  } catch (error) {
    // The real reason is in the server's log. It's for the owner, not for the person who plays.
    console.error("[Test page]", error)
    return refuse(
      action === "message"
        ? "Dan didn't get your message. It's still in the box. Please send it again."
        : "That didn't work. Please try again.",
      502,
    )
  }

  return refuse("The app sent something the server doesn't understand. Please reload the page.", 400)
}
