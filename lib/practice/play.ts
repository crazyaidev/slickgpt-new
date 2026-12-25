// One chat of the English practice, on the server. The AI reads and writes, and rules.ts decides what happens.
import { PRACTICE_MODEL } from "../ai/models"
import type { Answer, Usage } from "../ai/read-answer"
import type { Form, Question } from "../ai/run"
import type { ClientFile, FlipLine, Result, Story, StoryFile } from "./content"
import {
  flipForm,
  flipInput,
  flipInstructions,
  KEEP,
  KEEP_INSTRUCTIONS,
  orders,
  PLAIN,
  PLAIN_INSTRUCTIONS,
  READING,
  readingInput,
  readingInstructions,
  REPLY,
  replyInput,
  replyInstructions,
  translationInstructions,
  type Lines,
} from "./prompts"
import {
  effect,
  ending,
  merge,
  nextOpening,
  play,
  scene,
  standing,
  worked,
  type Ending,
  type Labels,
  type Opening,
  type Reading,
  type Scene,
} from "./rules"

/** Asks the AI one question. The caller decides who pays for it. */
export type Ask = (question: Omit<Question, "apiKey" | "person" | "onText">) => Promise<Answer>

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
  badPromise: boolean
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
  ask: Ask,
  uses: Use[],
  form: Form,
  instructions: string,
  input: string,
  maxOutputTokens: number,
): Promise<T> {
  const { text, usage } = await ask({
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

/** Some first lines ask for something extra. Then the learner gets one more fact, and another job. */
export function withOpening<File extends Story["chat"]>({ chat, client }: Story<File>, opening: Opening): Story<File> {
  const extra = chat.kind === "story" ? chat.extra?.[opening] : undefined
  if (!extra) return { chat, client }

  return { client, chat: { ...chat, briefing: { facts: [...chat.briefing.facts, extra.fact], job: extra.job } } }
}

/** Who the client writes to at the same time. */
export const friendOf = ({ chat, client }: Story<StoryFile>) => (chat.friend ?? client.tellsTheTruthTo).split(".")[0]

/** What the client writes first. If they remember something about this person, they start with it. */
export function firstLines({ chat }: Story, opening: Opening, memory: Memory | null) {
  if (chat.kind === "rescue") return chat.back
  if (chat.kind === "ping") return chat.opening
  return [...(memory?.opener ? [memory.opener] : []), ...chat.openings[opening]]
}

export function openChat(story: Story<StoryFile>, last?: LastTime): OpenedChat {
  const { chat, client } = story

  return {
    client: client.name,
    friend: friendOf(story),
    facts: chat.briefing.facts,
    job: chat.briefing.job,
    because: chat.budget.because,
    opening: firstLines(story, nextOpening(last), last?.remembers ?? null),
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
  ask: Ask,
  uses: Use[],
) {
  const read = () =>
    fillIn<Reading>(ask, uses, READING, readingInstructions, readingInput(chat, client, { opening, turns }, text), 300)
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
  ask: Ask,
): Promise<MessageResult> {
  const { chat, client } = story
  const uses: Use[] = []
  const { labels, readings } = await readMessage(story, { opening, turns }, text, ask, uses)

  const all = [...turns.map((turn) => turn.labels), labels]
  const state = play(all)
  const { over, lastNext, needsHelp } = standing(all, chat)
  const hint = chat.kind === "story" && lastNext ? chat.secret.beforeTheHunch : undefined

  const writeReply = async () => {
    const lines: Lines = { opening, turns: [...turns, { text, reply: [] }] }
    const next = over ? "end" : hint ? "hunch" : "more"
    const remembers = [memory?.promise && `they promised: ${memory.promise}`, memory?.detail]
    const { messages } = await fillIn<{ messages: string[] }>(
      ask,
      uses,
      REPLY,
      replyInstructions(chat, client),
      replyInput(chat, client, lines, remembers.filter((line) => !!line) as string[], orders(chat, labels, state, next)),
      200,
    )
    const typed = messages.map(asTyped).filter(Boolean)
    // The AI is told not to say the hint itself. Sometimes it does, and then the client would say it twice.
    const reply = hint ? typed.filter((message) => !lettersOnly(message).includes(lettersOnly(hint))) : typed

    // "Should the page be in English?" is a fair question about the work, and so is the answer to it.
    const isAboutLanguage = reply.some((message) => ABOUT_LANGUAGE.test(message)) && !ABOUT_LANGUAGE.test(text)
    if (typed.length === 0 || isAboutLanguage) {
      throw new Error("This answer can't be used.")
    }

    return reply
  }

  const reply = state.serious
    ? client.painfulNews.says
    : [
        ...(await writeReply().catch(() => [client.ifTheAiFails[effect(labels)]])),
        ...(hint ? [hint] : []),
      ]

  return { labels, readings, reply, hunchNext: lastNext, needsHelp, over, uses }
}

/** Always as long as the text itself. The Turkish "İ" would grow. */
const sameLetters = (text: string) => text.replaceAll("İ", "I").toLowerCase().replace(/[’‘`´]/g, "'").replace(/[“”]/g, '"')
const lettersOnly = (text: string) => sameLetters(text).replace(/[^\p{L}\p{N}]/gu, "")

/** AIs love long dashes. Nobody types them in a chat. */
const asTyped = (text: string) => text.replace(/\s*—\s*/g, ", ").trim()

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
    return asLines(found, isFair(says) ? asTyped(says) : client.ifTheAiFails.quote)
  })

  if (checked.some((lines) => lines.length > 0)) return checked

  // The words that moved the client, otherwise the beginning of the last message.
  const moved = turns.findLast((turn) => effect(turn.labels) !== "same") ?? turns[turns.length - 1]
  const words =
    findWords(moved.labels.because, [moved.text]) ?? moved.text.split(/\s+/).slice(0, 8).join(" ")

  return [asLines(words, client.ifTheAiFails.quote)]
}

/** In letters, for messages and for lines to keep. */
export const LONGEST_MESSAGE = 600

const SOUNDS_LIKE_AN_AI = /\babsolutely\b|happy to\b|rest assured|\bkindly\b|please be informed|finds you well/i

function checkTip(tip: Tip | null, turns: Turn[]): Tip | null {
  const original = tip && turns[tip.message - 1]?.text
  if (!original || !tip.better.trim() || SOUNDS_LIKE_AN_AI.test(tip.better)) return null

  const saysTheSame = lettersOnly(tip.better) === lettersOnly(original)
  const muchLonger = tip.better.length > Math.min(LONGEST_MESSAGE, original.length * 1.5 + 60)

  return saysTheSame || muchLonger ? null : { ...tip, better: asTyped(tip.better) }
}

/** How a chat went, without what the AI adds to it. */
export function sumUp({ chat }: Story, labels: Labels[], hintsUsed: number) {
  const state = play(labels)

  return {
    scene: scene(state, chat),
    ending: ending(state, chat),
    gaveAway: state.gaveAway,
    badPromise: state.badPromise,
    jobDone: state.job,
    worked: worked(state, chat, hintsUsed),
  }
}

export async function makeFlip(
  { chat, client }: Story<StoryFile>,
  { opening, turns }: SoFar,
  hintsUsed: number,
  ask: Ask,
): Promise<FlipResult> {
  const uses: Use[] = []
  const labels = turns.map((turn) => turn.labels)
  const facts = { ...sumUp({ chat, client }, labels, hintsUsed), uses }
  const how = facts.scene

  if (how === "serious") {
    const { flip, result } = client.painfulNews
    return { ...facts, lines: flip, result, rightAnswer: null, tip: null, slip: null, remembers: null }
  }

  const written = chat.flip[how]
  const isGap = (line: FlipLine) => line.length === 1
  const filled = await fillIn<FilledFlip>(
    ask,
    uses,
    flipForm(written.filter(isGap).length),
    flipInstructions(client),
    flipInput(chat, client, { opening, turns }, labels, how, written),
    700,
  ).catch(() => null)
  const quotes = checkQuotes(filled?.quotes ?? [], client, turns)
  const remembers = filled?.remembers ?? null

  return {
    ...facts,
    lines: written.flatMap((line) => (isGap(line) ? (quotes.shift() ?? []) : [line])),
    result: chat.result[how],
    rightAnswer: chat.hunch.right,
    tip: checkTip(filled?.tip ?? null, turns),
    slip: filled?.slip?.trim() || null,
    remembers: remembers && { ...remembers, opener: remembers.opener && asTyped(remembers.opener) },
  }
}

/** The three hints: what to do, how to start, and two whole lines with a gap. */
export const findHint = ({ chat }: Story, step: number) =>
  [chat.hints.aim, `Start like this: “${chat.hints.start}”`, chat.hints.fullLines.join("\n")][step]

/** The same in simple words, or in the learner's own language. */
export async function sayItPlainly(text: string, ask: Ask, language?: string) {
  const uses: Use[] = []
  const instructions = language ? translationInstructions(language) : PLAIN_INSTRUCTIONS
  const { meaning } = await fillIn<{ meaning: string }>(ask, uses, PLAIN, instructions, text, language ? 500 : 200)

  return { meaning, uses }
}

export type Fits = "anyone" | "friendly"

const GAP = /_{2,}/g

/** Puts gaps where a line only fits this one chat. If the AI can't do it, the line stays as it is. */
export async function makeLine(text: string, ask: Ask): Promise<{ line: string; fits: Fits }> {
  const asItIs = { line: text.length > 300 ? `${text.slice(0, 299)}…` : text, fits: "anyone" as const }
  const made = await fillIn<{ line: string; fits: Fits }>(ask, [], KEEP, KEEP_INSTRUCTIONS, text, 300).catch(() => null)
  const line = made?.line.trim().replace(GAP, "____") ?? ""
  const words = line.replace(GAP, " ").match(/[\p{L}\p{N}]+/gu) ?? []

  return made && words.length >= 2 && line.length <= Math.min(300, text.length + 40) ? { line, fits: made.fits } : asItIs
}
