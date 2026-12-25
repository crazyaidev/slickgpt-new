// One chat of the English practice, on the server. The AI reads and writes, and rules.ts decides what happens.
import { PRACTICE_MODEL } from "../ai/models"
import type { Usage } from "../ai/read-answer"
import { askOpenAI, type Form } from "../ai/run"
import type { ChatFile, ClientFile, FlipLine, Result } from "./content"
import {
  flipForm,
  flipInput,
  flipInstructions,
  orders,
  PLAIN,
  PLAIN_INSTRUCTIONS,
  READING,
  readingInput,
  readingInstructions,
  REPLY,
  replyInput,
  replyInstructions,
  type Lines,
} from "./prompts"
import {
  effect,
  ending,
  merge,
  nextOpening,
  play,
  scene,
  timeForHunch,
  worked,
  type Ending,
  type Labels,
  type Reading,
  type Scene,
} from "./rules"

export interface Story {
  chat: ChatFile
  client: ClientFile
}

/** Whose key pays, and a code for the person who plays. */
export interface Caller {
  apiKey: string
  person: string
}

/** What one call to the AI used. */
export type Use = Usage & { call: string }

/** One message of the learner, what it did, and what the client answered. */
export interface Turn {
  text: string
  labels: Labels
  reply: string[]
}

export interface Memory {
  promise: string | null
  detail: string | null
  opener: string | null
}

/** How the last chat with this client ended. */
export interface LastTime {
  ending: Ending
  gaveAway: boolean
  remembers: Memory | null
}

export interface OpenedChat {
  client: string
  friend: string
  facts: string[]
  job: string
  because: string
  opening: string[]
  question: string
  answers: string[]
}

export interface MessageResult {
  labels: Labels
  readings: Reading[]
  reply: string[]
  /** The next message is the last one, so the game asks "What's going on?" now. */
  hunchNext: boolean
  needsHelp: boolean
  over: boolean
  uses: Use[]
}

export interface Tip {
  message: number
  readAs: string
  better: string
}

export interface FlipResult {
  scene: Scene
  ending: Ending
  gaveAway: boolean
  worked: boolean
  lines: FlipLine[]
  result: Result
  rightAnswer: number | null
  tip: Tip | null
  slip: string | null
  remembers: Memory | null
  uses: Use[]
}

async function fillIn<T>(
  caller: Caller,
  uses: Use[],
  form: Form,
  instructions: string,
  input: string,
  maxOutputTokens: number,
): Promise<T> {
  const { text, usage } = await askOpenAI({
    ...caller,
    model: PRACTICE_MODEL,
    instructions: instructions.trim(),
    turns: [{ role: "user", content: input.trim() }],
    form,
    maxOutputTokens,
    // People wait for this answer, and there is always a written line that can take its place.
    maxSilenceMs: 20_000,
  })

  if (usage) uses.push({ call: form.name, ...usage })
  return JSON.parse(text) as T
}

export function openChat({ chat, client }: Story, last?: LastTime): OpenedChat {
  const opener = last?.remembers?.opener

  return {
    client: client.name,
    friend: client.tellsTheTruthTo.split(".")[0],
    facts: chat.briefing.facts,
    job: chat.briefing.job,
    because: chat.budget.because,
    opening: [...(opener ? [opener] : []), ...chat.openings[nextOpening(last)]],
    question: chat.hunch.question,
    answers: chat.hunch.answers,
  }
}

const ABOUT_LANGUAGE = /\b(english|grammar|spelling|typos?|accent|native speaker|google translate|translat\w+)\b/i
const NOT_ABOUT_THE_LEARNER =
  /\b(he|hes|him|his|she|shes|her|hers|guy|dude|robot|bot|lol|lmao|rofl|haha+|hehe)\b|he's|she's|😂|🤣/i

/** The client may say what a message made them think, but never judge the learner's English or laugh at it. */
const isFair = (line: string) => !ABOUT_LANGUAGE.test(line) && !NOT_ABOUT_THE_LEARNER.test(line)

/** Everything in the chat before the message that is being answered. */
export interface SoFar {
  opening: string[]
  turns: Turn[]
}

/** Two readings at the same time. If they disagree about the client's mood, it stays the same. */
export async function readMessage(
  { chat, client }: Story,
  { opening, turns }: SoFar,
  text: string,
  caller: Caller,
  uses: Use[],
) {
  const read = () =>
    fillIn<Reading>(caller, uses, READING, readingInstructions, readingInput(chat, client, { opening, turns }, text), 300)
  const both = await Promise.allSettled([read(), read()])
  const readings = both.flatMap((result) => (result.status === "fulfilled" ? [result.value] : []))

  if (readings.length === 0) throw (both[0] as PromiseRejectedResult).reason

  // If one reading failed, the other counts alone.
  const labels = merge(readings[0], readings[1] ?? readings[0])
  // Some chats have nothing to give away or to promise.
  labels.gaveAway &&= chat.gaveAwayIf !== null
  labels.badPromise &&= chat.badPromiseIf !== null

  return { labels, readings }
}

export async function answerMessage(
  story: Story,
  { opening, turns }: SoFar,
  text: string,
  memory: Memory | null,
  caller: Caller,
): Promise<MessageResult> {
  const { chat, client } = story
  const uses: Use[] = []
  const { labels, readings } = await readMessage(story, { opening, turns }, text, caller, uses)

  const before = turns.map((turn) => turn.labels)
  const state = play([...before, labels])
  const wasLast = turns.length > 0 && timeForHunch(play(before), chat, turns.length)
  const over = state.serious || wasLast
  const hunchNext = !over && timeForHunch(state, chat, turns.length + 1)

  const writeReply = async () => {
    const lines: Lines = { opening, turns: [...turns, { text, reply: [] }] }
    const next = over ? "end" : hunchNext ? "hunch" : "more"
    const remembers = [memory?.promise && `they promised: ${memory.promise}`, memory?.detail]
    const { messages } = await fillIn<{ messages: string[] }>(
      caller,
      uses,
      REPLY,
      replyInstructions(client),
      replyInput(client, lines, remembers.filter((line) => !!line) as string[], orders(chat, labels, state, next)),
      200,
    )
    const reply = messages.map((message) => message.trim()).filter(Boolean)

    if (reply.length === 0 || reply.some((message) => ABOUT_LANGUAGE.test(message))) {
      throw new Error("This answer can't be used.")
    }

    return reply
  }

  const reply = state.serious
    ? client.painfulNews.says
    : [
        ...(await writeReply().catch(() => [client.ifTheAiFails[effect(labels)]])),
        ...(hunchNext ? [chat.secret.beforeTheHunch] : []),
      ]

  return { labels, readings, reply, hunchNext, needsHelp: !over && state.needsHelp, over, uses }
}

const sameLetters = (text: string) => text.toLowerCase().replace(/[’‘`´]/g, "'").replace(/[“”]/g, '"')

/** Finds these words in the learner's messages and returns them exactly as they were written. */
function findWords(words: string, messages: string[]) {
  const wanted = sameLetters(words.trim().replace(/^["'“”‘’]+|["'“”‘’.…]+$/g, "").trim())
  if (!wanted) return undefined

  for (const message of messages) {
    const start = sameLetters(message).indexOf(wanted)
    if (start >= 0) return message.slice(start, start + wanted.length).split(/\s+/).slice(0, 10).join(" ")
  }
}

interface FilledFlip {
  quotes: Array<{ words: string; says: string }>
  tip: Tip | null
  slip: string | null
  remembers: Memory
}

/** The quotes for each gap in the scene. Only words the learner really wrote. If none is left, a written line takes over. */
function checkQuotes(quotes: FilledFlip["quotes"], client: ClientFile, turns: Turn[]): FlipLine[][] {
  const messages = turns.map((turn) => turn.text)
  const used = new Set<string>()
  const asLines = (words: string, says: string): FlipLine[] => [
    [client.name, `“${words}”`],
    ...(says ? [[client.name, says]] : []),
  ]

  const checked = quotes.map(({ words, says }) => {
    const found = findWords(words, messages)
    if (!found || used.has(sameLetters(found))) return []
    used.add(sameLetters(found))
    return asLines(found, isFair(says) ? says.trim() : client.ifTheAiFails.quote)
  })

  if (checked.some((lines) => lines.length > 0)) return checked

  // The words that moved the client, otherwise the beginning of the last message.
  const moved = turns.findLast((turn) => effect(turn.labels) !== "same") ?? turns[turns.length - 1]
  const words =
    findWords(moved.labels.because, [moved.text]) ?? moved.text.split(/\s+/).slice(0, 8).join(" ")

  return [asLines(words, client.ifTheAiFails.quote)]
}

const SOUNDS_LIKE_AN_AI = /\babsolutely\b|happy to\b|rest assured|\bkindly\b|please be informed|finds you well/i

function checkTip(tip: Tip | null, turns: Turn[]): Tip | null {
  const original = tip && turns[tip.message - 1]?.text
  if (!original || !tip.better.trim() || SOUNDS_LIKE_AN_AI.test(tip.better)) return null

  const lettersOnly = (text: string) => sameLetters(text).replace(/[^\p{L}\p{N}]/gu, "")
  const saysTheSame = lettersOnly(tip.better) === lettersOnly(original)
  const muchLonger = tip.better.length > original.length * 1.5 + 60

  return saysTheSame || muchLonger ? null : tip
}

export async function makeFlip(
  { chat, client }: Story,
  { opening, turns }: SoFar,
  hintsUsed: number,
  caller: Caller,
): Promise<FlipResult> {
  const uses: Use[] = []
  const labels = turns.map((turn) => turn.labels)
  const state = play(labels)
  const how = scene(state, chat)
  const facts = {
    scene: how,
    ending: ending(state, chat),
    gaveAway: state.gaveAway,
    worked: worked(state, chat, hintsUsed),
    uses,
  }

  if (how === "serious") {
    const { flip, result } = client.painfulNews
    return { ...facts, lines: flip, result, rightAnswer: null, tip: null, slip: null, remembers: null }
  }

  const written = chat.flip[how]
  const isGap = (line: FlipLine) => line.length === 1
  const filled = await fillIn<FilledFlip>(
    caller,
    uses,
    flipForm(written.filter(isGap).length),
    flipInstructions(client),
    flipInput(chat, client, { opening, turns }, labels, how, written),
    700,
  ).catch(() => null)
  const quotes = checkQuotes(filled?.quotes ?? [], client, turns)

  return {
    ...facts,
    lines: written.flatMap((line) => (isGap(line) ? (quotes.shift() ?? []) : [line])),
    result: chat.result[how],
    rightAnswer: chat.hunch.right,
    tip: checkTip(filled?.tip ?? null, turns),
    slip: filled?.slip?.trim() || null,
    remembers: filled?.remembers ?? null,
  }
}

/** The three hints: what to do, how to start, and two whole lines with a gap. */
export const findHint = ({ chat }: Story, step: number) =>
  [chat.hints.aim, `Start like this: “${chat.hints.start}”`, chat.hints.fullLines.join("\n")][step]

export async function sayItPlainly(text: string, caller: Caller) {
  const uses: Use[] = []
  const { meaning } = await fillIn<{ meaning: string }>(caller, uses, PLAIN, PLAIN_INSTRUCTIONS, text, 200)

  return { meaning, uses }
}
