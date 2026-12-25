// What the test page remembers in the browser, and the text behind "Copy my chats".
import { costOf, PRACTICE_MODEL } from "@/lib/ai/models"
import type {
  FlipResult,
  LastTime,
  MessageResult,
  OpenedChat,
  Turn,
  Use,
} from "@/lib/practice/play"
import { VERSION } from "@/lib/practice/version"

export const CHATS = ["dan-2", "dan-3"] as const
export type ChatId = (typeof CHATS)[number]

/** One message of the learner, with what the AI made of it and how long it took to write. */
export type PlayedTurn = Turn & MessageResult & { seconds: number }

export interface Try {
  /** How many messages stayed when the learner went back. 0 in the first try. */
  kept: number
  turns: PlayedTurn[]
  flip: FlipResult | null
  flippedAt: number | null
}

export interface PlayedChat {
  opened: OpenedChat
  startedAt: number
  tries: Try[]
  guess: number | null
  hints: string[]
  draft: string
  finishedAt: number | null
  comment: string
  /** Messages the learner has read in plain English. */
  plain: Record<string, string>
  plainUses: Use[]
}

export interface Saved {
  agreedAt: number
  chats: Partial<Record<ChatId, PlayedChat>>
}

/** How the first chat ended. After going back, the second try is the one Dan remembers. */
export function lastTime(chat?: PlayedChat): LastTime | undefined {
  const flip = chat?.tries.findLast((attempt) => attempt.flip)?.flip
  return flip ? { ending: flip.ending, gaveAway: flip.gaveAway, remembers: flip.remembers } : undefined
}

const day = (time: number) => new Date(time).toDateString()

/** The second chat opens on the day after the first one. */
export function isTomorrow(first: PlayedChat | undefined, now: number) {
  const flippedAt = first?.tries[0]?.flippedAt
  return !!flippedAt && now > flippedAt && day(now) !== day(flippedAt)
}

const describeTurn = ({ text, seconds, labels, reply }: PlayedTurn, client: string) => {
  const { sure, feels, tone, answered, clear, because } = labels
  const notes = [
    sure ? feels : "could go either way",
    `tone: ${tone}`,
    `answered: ${answered}`,
    `next step clear: ${clear}`,
    labels.job ? "job done" : "job not done",
    labels.interest && "showed interest",
    labels.gaveAway && "gave something away",
    labels.badPromise && "promised something impossible",
    labels.serious && "painful news",
    `because of "${because}"`,
  ].filter(Boolean)

  return [`You (${seconds} s): ${text}`, `   [${notes.join(" · ")}]`, ...reply.map((line) => `${client}: ${line}`)]
}

const describeTry = (attempt: Try, chat: PlayedChat) => {
  const { flip, kept, turns } = attempt
  const { client, opening, answers } = chat.opened
  const first = attempt === chat.tries[0]

  return [
    ...(first ? opening.map((line) => `${client}: ${line}`) : ["", `Went back and changed message ${kept + 1}:`]),
    ...turns.slice(kept).flatMap((turn) => describeTurn(turn, client)),
    ...(flip
      ? [
          "",
          ...(first && chat.guess !== null
            ? [`Guess: ${answers[chat.guess]} (${chat.guess === flip.rightAnswer ? "right" : "wrong"})`]
            : []),
          `The flip (${flip.scene}${flip.worked ? ", counts as a win" : ""}):`,
          ...flip.lines.map(([speaker, line]) => `   ${speaker}: ${line}`),
          ...(flip.tip ? [`Tip: "${flip.tip.readAs}" -> ${flip.tip.better}`] : []),
          ...(flip.slip ? [`Small slip: ${flip.slip}`] : []),
        ]
      : ["(not finished)"]),
  ]
}

const allUses = (chat: PlayedChat) => [
  ...chat.plainUses,
  ...chat.tries.flatMap(({ kept, turns, flip }) => [
    ...turns.slice(kept).flatMap((turn) => turn.uses),
    ...(flip?.uses ?? []),
  ]),
]

/** First for people, then for the checks in section 5.13 of the plan. */
export function describe(saved: Saved) {
  const chats = CHATS.flatMap((id) => saved.chats[id] ?? [])
  const uses = chats.flatMap(allUses)
  const cost = uses.reduce((sum, use) => sum + costOf(PRACTICE_MODEL, use), 0)
  const time = (at: number) => new Date(at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })

  return [
    `THE FLIP SIDE, test chats (${PRACTICE_MODEL}, ${VERSION})`,
    ...chats.flatMap((chat, index) => [
      "",
      `=== Chat ${index + 1}, started ${time(chat.startedAt)}${chat.finishedAt ? `, finished ${time(chat.finishedAt)}` : ", not finished"}`,
      ...chat.tries.flatMap((attempt) => describeTry(attempt, chat)),
      `Hints used: ${chat.hints.length}. Messages read in plain English: ${Object.keys(chat.plain).length}.`,
      ...(chat.comment.trim() ? [`Comment: ${chat.comment.trim()}`] : []),
    ]),
    "",
    `AI calls: ${uses.length}, about $${cost.toFixed(3)}`,
    "",
    "=== For the checks. Please leave this in.",
    JSON.stringify(saved),
  ].join("\n")
}
