// One chat of the English practice, from the first line to the end. The server keeps it in the database after every step,
// so people can leave in the middle and come back. The answers stay here: the browser only gets what may be seen by now.
import { Refusal, reserve, type Person } from "../ai/allowance"
import { PRACTICE_MODEL } from "../ai/models"
import { clean, everyRow } from "../data/rows"
import type { Database, Json } from "../supabase/database"
import type { Supabase } from "../supabase/server"
import { findChat, findSwap, nameOfMove, type FlipLine, type RescueFile, type Story, type StoryFile } from "./content"
import {
  answerMessage,
  findHint,
  firstLines,
  friendOf,
  makeFlip,
  makeLine,
  sumUp,
  withOpening,
  type Ask,
  type FlipResult,
  type Memory,
  type Turn,
} from "./play"
import { firstTries, isForgotten, localDay, lookAhead, storiesWith, type Played } from "./progress"
import { oldPart } from "./prompts"
import {
  effect,
  MAX_ACTIVE,
  newLine,
  nextOpening,
  practised,
  standing,
  type Ending,
  type Labels,
  type Line,
  type Opening,
  type Scene,
} from "./rules"
import { VERSION } from "./version"

type Tables = Database["public"]["Tables"]
type Row = Tables["practice_sessions"]["Row"]
type Changes = Tables["practice_sessions"]["Update"]
type TurnRow = Pick<Tables["practice_turns"]["Row"], "take" | "turn" | "learner" | "client" | "labels">
type Loaded = Row & { practice_turns: TurnRow[] }

const toJson = (value: object) => value as unknown as NonNullable<Json>

/** A session with its messages. */
const EVERYTHING = "*, practice_turns(take, turn, learner, client, labels)"
/** What the overview needs. */
const HISTORY =
  "id, kind, episode_id, client_id, status, opening, ending, gave_away, worked, hints_used, remembers, local_day, started_at, finished_at"

const HINTS = 3
/** The dare: say it in this many words or fewer. */
export const DARE_WORDS = 15
const DUPLICATE = "23505"

const NOT_HERE = "This chat isn't there any more. Please go back to the practice page."
const CHANGED = "This chat went on somewhere else in the meantime. Now you see how it stands."

// ---------------------------------------------------------------- What the browser gets

export type Stage = "killer" | "write" | "hunch" | "over" | "flipped" | "pick" | "finished"

export interface ChatView {
  facts: string[]
  job: string
  /** Why this chat is short. */
  because?: string
  /** What stays of the old chat, in a rescue. */
  before: Array<{ mine: boolean; text: string }>
  opening: string[]
  turns: Array<{ text: string; reply: string[] }>
  draft: string
  hints: string[]
  lastNext: boolean
  needsHelp: boolean
  /** After going back: how many messages stayed. */
  kept?: number
  /** For the next message. */
  maxWords?: number
  dare: boolean
}

export interface KillerView {
  intro: string
  question: string
  messages: Array<{ mine: boolean; text: string }>
  /** null: nobody killed it. */
  answer?: { picked: number | null; right: number | null; thought: string }
}

export interface FlipView {
  friend: string
  lines: FlipLine[]
  agreedOn: string
  feelsNow: string
  scene: Scene
  guess?: { picked: string; right: string }
  canGoBack: boolean
}

export interface OutcomeView {
  scene: Scene
  jobDone: boolean
  /** It worked at the first try. That's what the star is for. */
  worked: boolean
  /** The same for what stands there now, after going back once. */
  workedNow: boolean
  /** What the client was thinking. Quick messages and rescues have this instead of a flip. */
  thought?: string
  feelsNow?: string
  teaches?: string
  ours?: string
  tip?: { message: string; readAs: string; better: string }
  /** Our version of the message that was changed. */
  compare?: string
  nothingToChange: boolean
  slip?: string
  dareDone: boolean
}

export interface SwapView {
  you: string
  question: string
  messages: Array<{ text: string; comment?: string }>
  picked?: number
  afterMine?: string
}

export interface KeepView {
  options: Array<{ text: string; mine: boolean }>
  kept?: { text: string; fits: string }
}

export interface SessionView {
  id: string
  episode: string
  kind: "story" | "rescue" | "ping" | "swap"
  title: string
  /** What this chat is good for, like "Say it's late". */
  skill: string
  stage: Stage
  take: 1 | 2
  client?: { id: string; name: string }
  chat?: ChatView
  killer?: KillerView
  hunch?: { question: string; answers: string[] }
  flip?: FlipView
  outcome?: OutcomeView
  swap?: SwapView
  keep?: KeepView
}

// ---------------------------------------------------------------- Reading a session

/** Kept with every session, so that it can go on after the stories have changed. */
interface Versions {
  practice: string
  model: string
  opening: string[]
  memory: Memory | null
  dare?: boolean
  /** The line that was kept at the end. */
  line?: { text: string; fits: string }
  /** The learner's own message in the chair swap. */
  mine?: string
}

const toTurn = ({ learner, client, labels }: TurnRow): Turn => ({
  text: learner,
  reply: client as string[],
  labels: labels as unknown as Labels,
})

const NOBODY = "nobody"

function read(row: Loaded) {
  const episode = row.episode_id ?? ""
  const versions = row.versions as unknown as Versions
  const swap = findSwap(episode)
  const found = findChat(episode)
  if (!swap && !found) throw new Refusal(NOT_HERE, 404)

  const story = found && withOpening(found, row.opening as Opening)
  const rewrite = row.rewrite as { turn: number } | null
  const turnsOf = (take: number) =>
    row.practice_turns
      .filter((turn) => turn.take === take)
      .sort((a, b) => a.turn - b.turn)
      .map(toTurn)
  const first = turnsOf(1)
  const kept = rewrite ? rewrite.turn - 1 : undefined
  const turns = kept === undefined ? first : [...first.slice(0, kept), ...turnsOf(2)]
  const flips = (row.flip ?? []) as unknown as FlipResult[]
  const take: 1 | 2 = rewrite ? 2 : 1
  const labels = turns.map((turn) => turn.labels)
  const now = story ? standing(labels, story.chat) : { over: false, lastNext: false, needsHelp: false }

  const stage = (): Stage => {
    if (row.status === "done") return "finished"
    if (!story) return "pick"
    if (story.chat.kind === "rescue" && row.hunch === null) return "killer"
    if (flips[take - 1]) return "flipped"
    if (now.over) return "over"
    return story.chat.kind === "story" && now.lastNext && take === 1 && row.hunch === null ? "hunch" : "write"
  }

  return { row, versions, story, swap, first, turns, kept, take, flips, labels, ...now, stage: stage() }
}

type Session = ReturnType<typeof read>

const countWords = (text: string) => text.trim().split(/\s+/).filter(Boolean).length

const toLines = (chat: string[][]) => chat.map(([speaker, text]) => ({ mine: speaker === "You", text }))

/** Only the message that is written again has to be short. The one after that is free. */
const wordLimit = ({ story, turns }: Session) =>
  story?.chat.kind === "rescue" && turns.length === 0 ? story.chat.maxWords : undefined

const isStory = (story: Story): story is Story<StoryFile> => story.chat.kind === "story"

function showChat(session: Session, story: Story): ChatView {
  const { chat } = story
  const { row, versions, turns, kept, lastNext, needsHelp, take } = session

  return {
    facts: chat.briefing.facts,
    job: chat.briefing.job,
    because: chat.kind === "story" ? chat.budget.because : undefined,
    before: toLines(oldPart(chat)),
    opening: versions.opening,
    turns: turns.map(({ text, reply }) => ({ text, reply })),
    draft: row.draft ?? "",
    hints: Array.from({ length: row.hints_used }, (_, step) => findHint(story, step)),
    lastNext,
    needsHelp,
    kept,
    maxWords: wordLimit(session),
    dare: !!versions.dare && take === 1,
  }
}

function showKiller({ row }: Session, chat: RescueFile): KillerView {
  return {
    intro: chat.intro,
    question: chat.question,
    messages: toLines(chat.chat),
    answer:
      row.hunch === null
        ? undefined
        : { picked: row.hunch === NOBODY ? null : Number(row.hunch), right: chat.killer, thought: chat.thought },
  }
}

function showFlip(session: Session, story: Story<StoryFile>): FlipView | undefined {
  const { row, flips, take, stage } = session
  const flip = flips.at(-1)
  if (!flip || (stage !== "flipped" && stage !== "finished")) return undefined

  const { answers } = story.chat.hunch
  const picked = row.hunch === null ? undefined : answers[Number(row.hunch)]

  return {
    friend: friendOf(story),
    lines: flip.lines,
    ...flip.result,
    scene: flip.scene,
    guess: flip.rightAnswer !== null && picked ? { picked, right: answers[flip.rightAnswer] } : undefined,
    canGoBack: stage === "flipped" && take === 1 && flip.scene !== "serious",
  }
}

function showOutcome(session: Session, story: Story): OutcomeView {
  const { row, versions, turns, first, labels, flips, kept } = session
  const { chat, client } = story
  const how = sumUp(story, labels, row.hints_used)
  const serious = how.scene === "serious"
  const outcome: OutcomeView = {
    scene: how.scene,
    jobDone: how.jobDone,
    worked: row.worked,
    workedNow: how.worked,
    nothingToChange:
      how.jobDone && !serious && how.ending !== "cool" && !how.gaveAway && labels.every((label) => effect(label) !== "cooler"),
    dareDone: !!versions.dare && !serious && first.every((turn) => countWords(turn.text) <= DARE_WORDS),
  }

  if (chat.kind === "story") {
    const flip = flips.at(-1)
    const tip = flip?.tip
    // Our version of the message that was changed. It's from the first flip, so the learner went first.
    const before = kept === undefined || tip ? undefined : flips[0]?.tip

    return {
      ...outcome,
      tip: tip ? { message: turns[tip.message - 1].text, readAs: tip.readAs, better: tip.better } : undefined,
      nothingToChange: outcome.nothingToChange && !tip,
      compare: before?.message === (kept ?? 0) + 1 ? before.better : undefined,
      slip: flip?.slip ?? undefined,
    }
  }

  if (serious) return { ...outcome, feelsNow: client.painfulNews.result.feelsNow }

  return {
    ...outcome,
    ours: chat.ours,
    ...(chat.kind === "rescue"
      ? { thought: chat.after[how.scene], teaches: chat.teaches }
      : { thought: chat.thought, feelsNow: { ...client.moods, ...chat.moods }[how.scene as Exclude<Scene, "serious">] }),
  }
}

function showKeep({ versions, turns }: Session, outcome: OutcomeView): KeepView | undefined {
  if (outcome.scene === "serious") return undefined

  const mine = turns.map(({ text }) => ({ text, mine: true })).filter(({ text }) => countWords(text) > 1)
  const ours = [outcome.tip?.better, outcome.compare, outcome.ours].filter((text) => !!text) as string[]

  return { options: [...mine, ...ours.map((text) => ({ text, mine: false }))], kept: versions.line }
}

function toView(session: Session): SessionView {
  const { row, story, swap, versions, stage, take } = session
  const view = { id: row.id, episode: row.episode_id ?? "", stage, take }

  if (!story) {
    const { title, move, you, question, messages, afterMine } = swap!
    const finished = stage === "finished"

    return {
      ...view,
      kind: "swap",
      title,
      skill: nameOfMove(move),
      swap: {
        you,
        question,
        messages: messages.map(({ text, comment, mineFrom }) => ({
          text: (mineFrom && versions.mine) || text,
          comment: finished ? comment : undefined,
        })),
        picked: finished ? Number(row.hunch) : undefined,
        afterMine: finished && versions.mine ? afterMine : undefined,
      },
    }
  }

  const { chat, client } = story
  const outcome = stage === "finished" ? showOutcome(session, story) : undefined

  return {
    ...view,
    kind: chat.kind,
    title: chat.title,
    skill: nameOfMove(chat.move),
    client: { id: client.id, name: client.name },
    // A rescue starts with the old chat. The job would give away which message is wrong with it.
    chat: stage === "killer" ? undefined : showChat(session, story),
    killer: chat.kind === "rescue" ? showKiller(session, chat) : undefined,
    hunch:
      stage === "hunch" && isStory(story)
        ? { question: story.chat.hunch.question, answers: story.chat.hunch.answers }
        : undefined,
    flip: isStory(story) ? showFlip(session, story) : undefined,
    outcome,
    keep: outcome && showKeep(session, outcome),
  }
}

// ---------------------------------------------------------------- Loading and saving

export const loadHistory = (supabase: Supabase): Promise<Played[]> =>
  everyRow((from, to) =>
    supabase.from("practice_sessions").select(HISTORY).neq("status", "left").order("started_at").order("id").range(from, to),
  )

async function load(supabase: Supabase, id: string) {
  const { data, error } = await supabase.from("practice_sessions").select(EVERYTHING).eq("id", id).maybeSingle()

  if (error) throw error
  // A chat that was given up is over, also on a page that is still open somewhere.
  if (!data || data.status === "left") throw new Refusal(NOT_HERE, 404)
  return read(data)
}

export const loadSession = async (supabase: Supabase, id: string) => toView(await load(supabase, id))

/** Changes a session that isn't finished yet. Returns nothing if somebody else was faster. */
async function change(supabase: Supabase, id: string, changes: Changes, onlyIfNew = false) {
  const update = supabase.from("practice_sessions").update(changes).eq("id", id).eq("status", "active")
  const { data, error } = await (onlyIfNew ? update.is("finished_at", null) : update).select(EVERYTHING).maybeSingle()

  if (error) throw error
  return data ? read(data) : undefined
}

/** For steps that only happen once. If they have happened already, the saved state counts. */
const changeOrLoad = async (supabase: Supabase, id: string, changes: Changes) =>
  (await change(supabase, id, changes)) ?? (await load(supabase, id))

type LineRow = Tables["practice_lines"]["Row"]

const toLine = (row: LineRow): Line => ({
  step: row.step,
  misses: row.misses,
  dueAt: Date.parse(row.due_at),
  workedWith: row.worked_with,
  firstWorkedAt: row.first_worked_at ? Date.parse(row.first_worked_at) : null,
  status: row.status as Line["status"],
})

const fromLine = (line: Line) => ({
  step: line.step,
  misses: line.misses,
  due_at: new Date(line.dueAt).toISOString(),
  worked_with: line.workedWith,
  first_worked_at: line.firstWorkedAt === null ? null : new Date(line.firstWorkedAt).toISOString(),
  status: line.status,
})

/** This chat was a chance to use a kept line. The learner never hears about it. */
async function practiseLine(supabase: Supabase, id: string, itWorked: boolean, client: string) {
  const { data, error } = await supabase.from("practice_lines").select().eq("id", id).maybeSingle()
  if (error) throw error
  if (!data) return

  const line = practised(toLine(data), itWorked, client, Date.now())
  const { error: failed } = await supabase.from("practice_lines").update(fromLine(line)).eq("id", id)
  if (failed) throw failed
}

/** From now on this chat counts: for the story, the star, the day, and the kept line it was a chance for. Only once. */
async function count(supabase: Supabase, person: Person, session: Session, changes: Changes) {
  const now = Date.now()
  const today = { finished_at: new Date(now).toISOString(), local_day: localDay(now, person.timeZone) }
  const counted = await change(supabase, session.row.id, { ...changes, ...today }, true)
  if (!counted) return load(supabase, session.row.id)

  const { line_id, client_id, worked } = counted.row
  const isSerious = counted.labels.some(({ serious }) => serious)
  if (line_id && client_id && !isSerious) await practiseLine(supabase, line_id, worked, client_id)
  return counted
}

const DONE: Changes = { status: "done", draft: null }

/** Ends a session, once. A story has counted before, since the screen turned around for the first time. */
const finish = (supabase: Supabase, person: Person, session: Session, changes: Changes) =>
  session.row.finished_at === null
    ? count(supabase, person, session, { ...changes, ...DONE })
    : changeOrLoad(supabase, session.row.id, { ...changes, ...DONE })

/** Rescues and quick messages have no flip. They end with their last message. */
async function finishIfOver(supabase: Supabase, person: Person, session: Session) {
  const { story, over, stage, labels, row } = session
  if (!story || story.chat.kind === "story" || !over || stage === "finished") return session

  const { ending, gaveAway, badPromise, worked } = sumUp(story, labels, row.hints_used)
  return finish(supabase, person, session, { ending, gave_away: gaveAway, bad_promise: badPromise, worked })
}

// ---------------------------------------------------------------- The steps

const paidBy =
  (person: Person): Ask =>
  async (question) =>
    (await reserve(person, "practice", question)).ask()

const isMemory = (value: unknown): value is Memory => !!value && typeof value === "object" && Object.keys(value).length > 0

/** The learner's own message for the chair swap: the first one from that chat, if it did the job by itself. */
async function findOwnMessage(supabase: Supabase, played: Played | undefined) {
  if (!played) return undefined

  const [{ data: settings }, { row, first }] = await Promise.all([
    supabase.from("practice_profiles").select("swap_uses_mine").maybeSingle(),
    load(supabase, played.id),
  ])
  if (settings?.swap_uses_mine === false) return undefined

  const again = row.practice_turns.find((turn) => turn.take === 2 && turn.turn === 1)
  const tries = [first[0], ...(again ? [toTurn(again)] : [])]

  return tries.find(
    (turn) =>
      turn && turn.labels.job && !turn.labels.gaveAway && !turn.labels.badPromise && effect(turn.labels) !== "cooler" && turn.text.length >= 20,
  )?.text
}

export async function startSession(supabase: Supabase, person: Person, isAdmin: boolean, episode: string) {
  const swap = findSwap(episode)
  const story = findChat(episode)
  if (!swap && !story) throw new Refusal(NOT_HERE, 404)

  const now = Date.now()
  const history = await loadHistory(supabase)
  const open = history.find((played) => played.episode_id === episode && played.status === "active")

  if (open && !isForgotten(open, now)) {
    return toView(await finishIfOver(supabase, person, await load(supabase, open.id)))
  }
  if (open) await change(supabase, open.id, { status: "left" })

  const ahead = lookAhead({ history, dueMoves: [], person: person.id, today: localDay(now, person.timeZone), now })
  const step = ahead.steps.find(({ id }) => id === episode)

  if (step && !isAdmin && (step.state === "tomorrow" || step.state === "locked")) {
    throw new Refusal(
      ahead.steps.some(({ state }) => state === "open")
        ? "You have an unfinished chat. Please finish it first."
        : step.state === "tomorrow"
          ? "There is one new chapter a day. This one opens tomorrow."
          : "This chapter opens later. The others come first.",
      409,
    )
  }

  const versions: Versions = { practice: VERSION, model: PRACTICE_MODEL, opening: [], memory: null }
  let opening: Opening = "first"
  let line: string | undefined

  if (swap) {
    const source = swap.messages.find(({ mineFrom }) => mineFrom)?.mineFrom
    versions.mine = await findOwnMessage(supabase, source ? firstTries(history).get(source) : undefined)
  }

  if (story) {
    const { chat, client } = story

    if (chat.kind === "story") {
      const before = firstTries(history).get(episode)
      const last = storiesWith(client.id, history).filter((played) => played.episode_id !== episode).at(-1)
      const memory = before ? (await load(supabase, before.id)).versions.memory : last?.remembers

      // Playing it again starts like the first time.
      opening = (before?.opening as Opening | undefined) ?? nextOpening(last && { ending: last.ending as Ending, gaveAway: last.gave_away })
      versions.memory = isMemory(memory) ? memory : null

      const lastTwo = [...firstTries(history).values()].filter((played) => played.kind === "story").slice(-2)
      versions.dare = lastTwo.length === 2 && lastTwo.every((played) => played.worked && played.hints_used === 0)
    }

    versions.opening = firstLines(story, opening, versions.memory)

    const { data: due, error } = await supabase
      .from("practice_lines")
      .select("id")
      .eq("move", chat.move)
      .neq("status", "parked")
      .lte("due_at", new Date(now).toISOString())
      .order("due_at")
      .limit(1)
    if (error) throw error
    line = due[0]?.id
  }

  const { data, error } = await supabase
    .from("practice_sessions")
    .insert({
      kind: swap ? "swap" : story!.chat.kind,
      episode_id: episode,
      client_id: story?.client.id,
      line_id: line,
      opening,
      versions: toJson(versions),
    })
    .select(EVERYTHING)
    .single()

  // A double click, or a second tab: the other request has just started it.
  if (error?.code === DUPLICATE) {
    const { data: other } = await supabase
      .from("practice_sessions")
      .select("id")
      .eq("episode_id", episode)
      .eq("status", "active")
      .maybeSingle()
    if (other) return loadSession(supabase, other.id)
  }
  if (error) throw error

  return toView(read(data))
}

interface Message {
  take: 1 | 2
  turn: number
  text: string
  /** The answer to "What's going on with Dan?". It comes along with the last message. */
  hunch?: number
}

/**
 * A double click, or a second try after a lost connection: the answer is already there. But another text for the same
 * place must not disappear without a word. It stays in the learner's text box.
 */
async function findAnswer(supabase: Supabase, person: Person, session: Session, { take, turn }: Message, text: string) {
  const answered = session.row.practice_turns.find((saved) => saved.take === take && saved.turn === turn)

  if (!answered) return undefined
  if (answered.learner !== text) throw new Refusal(CHANGED, 409)
  return toView(await finishIfOver(supabase, person, session))
}

export async function sendMessage(supabase: Supabase, person: Person, id: string, message: Message) {
  const session = await load(supabase, id)
  const { story, turns, take, stage, versions } = session
  const text = clean(message.text)
  const place = turns.length + 1

  const answer = await findAnswer(supabase, person, session, message, text)
  if (answer) return answer
  if (!story || message.take !== take || message.turn !== place || (stage !== "write" && stage !== "hunch")) {
    throw new Refusal(CHANGED, 409)
  }
  if (stage === "hunch" && message.hunch === undefined) throw new Refusal("Please answer the question first.", 400)

  const limit = wordLimit(session)
  if (limit && countWords(text) > limit) throw new Refusal(`Please use ${limit} words or fewer.`, 400)

  const { labels, reply } = await answerMessage(
    story,
    { opening: versions.opening, turns },
    text,
    versions.memory,
    paidBy(person),
  )

  const { error } = await supabase
    .from("practice_turns")
    .insert({ session_id: id, take, turn: place, learner: text, client: reply, labels: toJson(labels) })
  if (error?.code === DUPLICATE) {
    const faster = await findAnswer(supabase, person, await load(supabase, id), message, text)
    if (faster) return faster
  }
  if (error) throw error

  const hunch = stage === "hunch" ? { hunch: String(message.hunch) } : {}
  return toView(await finishIfOver(supabase, person, await changeOrLoad(supabase, id, { draft: null, ...hunch })))
}

/** Turns the screen around: what the client wrote to a friend. */
export async function turnAround(supabase: Supabase, person: Person, id: string) {
  const session = await load(supabase, id)
  const { story, stage, versions, turns, flips, row, take } = session

  if (stage === "flipped" || stage === "finished") return toView(session)
  if (!story || stage !== "over") throw new Refusal(CHANGED, 409)
  // The last answer was saved, but the end wasn't: something broke in between.
  if (!isStory(story)) return toView(await finishIfOver(supabase, person, session))

  const { uses: _, ...flip } = await makeFlip(story, { opening: versions.opening, turns }, row.hints_used, paidBy(person))
  const changes: Changes = {
    flip: toJson([...flips.slice(0, take - 1), flip]),
    ending: flip.ending,
    gave_away: flip.gaveAway,
    bad_promise: flip.badPromise,
    // If the AI fails now, the client still knows what they knew before.
    ...(flip.remembers ? { remembers: toJson(flip.remembers) } : {}),
  }
  if (take === 2) return toView(await finish(supabase, person, session, changes))

  // Only the first try counts. After painful news there is nothing to change either.
  const first: Changes = { ...changes, worked: flip.worked, ...(flip.scene === "serious" ? DONE : {}) }
  return toView(await count(supabase, person, session, first))
}

/** Back to one message, once per chat. */
export async function goBack(supabase: Supabase, id: string, turn: number) {
  const session = await load(supabase, id)
  const { stage, take, turns, flips, row } = session

  if (take === 2) return toView(session)
  if (stage !== "flipped" || !turns[turn - 1]) throw new Refusal(CHANGED, 409)

  const { scene, ending } = flips[0]
  return toView(
    await changeOrLoad(supabase, row.id, { rewrite: { turn, before: { scene, ending } }, draft: turns[turn - 1].text }),
  )
}

/** Nothing to change. */
export async function skip(supabase: Supabase, person: Person, id: string) {
  const session = await load(supabase, id)

  if (session.stage === "finished") return toView(session)
  if (session.stage !== "flipped") throw new Refusal(CHANGED, 409)
  return toView(await finish(supabase, person, session, {}))
}

/** Which message killed the chat? null: nobody did. */
export async function nameKiller(supabase: Supabase, id: string, message: number | null) {
  const session = await load(supabase, id)

  if (session.stage !== "killer") return toView(session)
  return toView(await changeOrLoad(supabase, id, { hunch: message === null ? NOBODY : String(message) }))
}

/** Which freelancer would you keep? */
export async function pick(supabase: Supabase, person: Person, id: string, message: number) {
  const session = await load(supabase, id)

  if (session.stage !== "pick") return toView(session)
  return toView(await finish(supabase, person, session, { hunch: String(message) }))
}

export async function showHint(supabase: Supabase, id: string, step: number) {
  const session = await load(supabase, id)
  const used = Math.min(HINTS, Math.max(session.row.hints_used, step))

  return toView(session.stage === "finished" ? session : await changeOrLoad(supabase, id, { hints_used: used }))
}

/** They have this line already. If it was put aside, it comes back. */
async function takeBack(supabase: Supabase, text: string) {
  const { data, error } = await supabase.from("practice_lines").select("id, text").eq("status", "parked")
  if (error) throw error

  const parked = data.find((line) => line.text.toLowerCase() === text.toLowerCase())
  if (!parked) return
  // Where it has worked before still counts.
  const { status, step, misses, due_at } = fromLine(newLine(Date.now()))
  const { error: failed } = await supabase.from("practice_lines").update({ status, step, misses, due_at }).eq("id", parked.id)
  if (failed) throw failed
}

/** One line per chat goes into the learner's collection. */
export async function keepLine(supabase: Supabase, person: Person, id: string, text: string) {
  const session = await load(supabase, id)
  const { story, versions, stage, row, first, turns, kept } = session

  if (versions.line) return toView(session)
  if (!story || stage !== "finished") throw new Refusal(CHANGED, 409)

  const { keep, outcome } = toView(session)
  const option = keep?.options.find((line) => line.text === text)
  if (!option) throw new Refusal(CHANGED, 409)

  const { count, error } = await supabase
    .from("practice_lines")
    .select("id", { count: "exact", head: true })
    .eq("status", "active")
  if (error) throw error
  if ((count ?? 0) >= MAX_ACTIVE) {
    throw new Refusal(`You're practicing ${MAX_ACTIVE} lines already. Put one aside on the page “My lines”, then come back.`, 409)
  }

  const { line, fits } = await makeLine(text, paidBy(person))
  // What they wrote first, if this is a better version of it.
  const changed = kept === undefined ? -1 : turns.findIndex((turn, index) => index >= kept && turn.text === text)
  const tip = outcome?.tip?.better === text ? outcome.tip : undefined
  const before = option.mine ? first[changed]?.text : (tip?.message ?? first[kept ?? 0]?.text)

  const saved = await supabase.from("practice_lines").insert({
    ...fromLine(newLine(Date.now())),
    text: line,
    example: text,
    before: before === text ? null : before,
    move: story.chat.move,
    fits,
    source: story.chat.kind,
  })
  if (saved.error?.code === DUPLICATE) await takeBack(supabase, line)
  else if (saved.error) throw saved.error

  const { data, error: failed } = await supabase
    .from("practice_sessions")
    .update({ versions: toJson({ ...versions, line: { text: line, fits } }) })
    .eq("id", row.id)
    .select(EVERYTHING)
    .single()
  if (failed) throw failed

  return toView(read(data))
}

const withoutQuotes = (line: string) => line.replace(/^“|”$/g, "")

/** "That's unfair": the owner of the app gets this one message, and what the client said about it. */
export async function reportUnfair(supabase: Supabase, id: string, message: number, note: string) {
  const { row, turns, story, flips } = await load(supabase, id)
  const turn = turns[message]
  if (!turn || !story) throw new Refusal(CHANGED, 409)

  const lines = flips.at(-1)?.lines ?? []
  const quote = lines.findIndex(([, line]) => line.startsWith("“") && turn.text.includes(withoutQuotes(line)))
  const said = quote === -1 ? turn.reply : lines.slice(quote, quote + 2).map(([, line]) => line)

  const { error } = await supabase.from("practice_reports").insert({
    episode_id: row.episode_id,
    message: turn.text,
    client_line: said.join(" / ").slice(0, 2000),
    labels: toJson(turn.labels),
    note: clean(note).trim() || null,
  })
  if (error?.message.includes("too_many_reports")) {
    throw new Refusal("You've sent a lot of messages today. Thank you! Please go on tomorrow.", 429)
  }
  if (error) throw error
}
