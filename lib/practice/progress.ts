// Where somebody stands in the game. All of it is worked out from what they have played, and none of it is stored.
import type { Database } from "../supabase/database"
import { CHAPTERS, findChat, findSwap, PINGS, REGULARS } from "./content"
import { inbox, relationship, type Ending, type Relationship } from "./rules"

type Row = Database["public"]["Tables"]["practice_sessions"]["Row"]

/** The part of a session that matters here. */
export type Played = Pick<
  Row,
  | "id"
  | "kind"
  | "episode_id"
  | "client_id"
  | "status"
  | "opening"
  | "ending"
  | "gave_away"
  | "worked"
  | "hints_used"
  | "remembers"
  | "local_day"
  | "started_at"
  | "finished_at"
>

const DAY = 86_400_000
const WEEK = 7 * DAY

/** The learner's own calendar day, like "2026-12-25". */
export function localDay(time: number, timeZone: string) {
  const day = (zone: string) => new Intl.DateTimeFormat("en-CA", { timeZone: zone }).format(time)

  try {
    return day(timeZone)
  } catch {
    return day("UTC")
  }
}

const dayNumber = (day: string) => Date.parse(`${day}T00:00:00Z`) / DAY
/** Monday is 0. The first day of 1970 was a Thursday. */
const weekday = (day: string) => (((dayNumber(day) + 3) % 7) + 7) % 7
const mondayOf = (day: string) => dayNumber(day) - weekday(day)

/** A story counts from the moment the screen turns around, even if the learner still goes back to change a message. */
const isDone = (played: Pick<Played, "finished_at">) => played.finished_at !== null

/** After two weeks, an unfinished chat counts for nothing and can be played again. */
export const isForgotten = (played: Pick<Played, "started_at" | "finished_at">, now: number) =>
  !isDone(played) && now - Date.parse(played.started_at) > 2 * WEEK

/** Chats can be renamed or taken out of the game while somebody is in the middle of them. */
const isStillThere = ({ episode_id }: Played) => !!episode_id && !!(findChat(episode_id) ?? findSwap(episode_id))

/** The first finished try of each chat, oldest first. Playing a chat again never changes the story. */
export function firstTries(history: Played[]) {
  const tries = new Map<string, Played>()

  for (const played of history.filter(isDone).sort((a, b) => Date.parse(a.finished_at!) - Date.parse(b.finished_at!))) {
    if (played.episode_id && !tries.has(played.episode_id)) tries.set(played.episode_id, played)
  }

  return tries
}

/** The finished story chats with one client, oldest first. */
export const storiesWith = (client: string, history: Played[]) =>
  [...firstTries(history).values()].filter((played) => played.kind === "story" && played.client_id === client)

export interface Friend {
  id: string
  name: string
  label: Relationship
  /** 0 to 3. */
  hearts: number
}

const toFriend = (client: { id: string; name: string }, history: Played[], now: number): Friend => {
  const chats = storiesWith(client.id, history).map(({ ending, worked, finished_at }) => ({
    ending: ending as Ending,
    worked,
    at: Date.parse(finished_at!),
  }))
  const label = relationship(chats, now)
  const wins = chats.filter((chat) => chat.worked).length

  return {
    id: client.id,
    name: client.name,
    label,
    hearts: label === "New" || label === "Gone quiet" ? 0 : 1 + Math.min(wins, 2),
  }
}

export interface Step {
  id: string
  title: string
  kind: "story" | "rescue" | "swap"
  /** "tomorrow": the next one, but there is one new chapter a day. */
  state: "won" | "done" | "open" | "next" | "tomorrow" | "locked"
}

export interface Ahead {
  steps: Step[]
  /** What waits today, the most important first. Ids of chapters and quick messages. */
  waiting: string[]
  /** The one quick message that comes next, also when everything else is done for today. */
  ping?: string
  doneForToday: boolean
  friends: Friend[]
}

interface Situation {
  history: Played[]
  /** The moves of the kept lines that are due. */
  dueMoves: string[]
  person: string
  today: string
  now: number
}

/**
 * In the first two weeks half of the people get the three test questions from Josie, and the others from Dan. From the
 * fourth week on it's the other way round. It takes that long, because not everybody plays every day.
 */
const testerInWeek = (week: number, person: string) => {
  const josieFirst = parseInt(person.at(-1) ?? "0", 16) % 2 === 0
  return week === 2 ? undefined : week < 2 === josieFirst ? "josie" : "dan"
}

function nextPing({ history, dueMoves, person, today, now }: Situation) {
  const done = firstTries(history)
  const lastPlayed = (id: string) =>
    Math.max(0, ...history.filter((played) => played.episode_id === id && isDone(played)).map((played) => Date.parse(played.finished_at!)))
  const possible = PINGS.filter(
    ({ chat }) =>
      (!chat.after || done.has(chat.after)) &&
      !history.some((played) => played.episode_id === chat.id && played.local_day === today && isDone(played)),
  )

  const start = Math.min(now, ...history.map((played) => Date.parse(played.started_at)))
  const tester = testerInWeek(Math.floor((now - start) / WEEK), person)
  const test = possible.find(({ chat, client }) => chat.test && client.id === tester && !done.has(chat.id))

  // Oldest first, and the ones that were never played before all others.
  const others = possible
    .filter(({ chat }) => !chat.test)
    .sort((a, b) => lastPlayed(a.chat.id) - lastPlayed(b.chat.id))

  return (test ?? others.find(({ chat }) => dueMoves.includes(chat.move)) ?? others[0])?.chat.id
}

export function lookAhead(situation: Situation): Ahead {
  const { history, today, now } = situation
  const open = history
    .filter((played) => played.status === "active" && isStillThere(played) && !isForgotten(played, now))
    .sort((a, b) => Date.parse(b.started_at) - Date.parse(a.started_at))
  const finished = history.filter((played) => isDone(played) && played.episode_id)
  const isFinished = (id: string | null) => finished.some((played) => played.episode_id === id)
  // Somebody who plays an old chapter again and stops halfway can still go on with the story.
  const openChapter = open.find((played) => played.kind !== "ping" && !isFinished(played.episode_id))?.episode_id ?? undefined
  const openPing = open.find((played) => played.kind === "ping")?.episode_id ?? undefined

  const friends = REGULARS.map((client) => toFriend(client, history, now))
  const quiet = friends.filter((friend) => friend.label === "Gone quiet").map((friend) => friend.id)
  // Playing something again doesn't use up the new chapter of the day.
  const firsts = [...firstTries(history).values()]
  const list = CHAPTERS.map(({ id, client }) => ({ id, client: client?.id }))
  const ping = openPing ?? nextPing(situation)

  const waiting = inbox({
    list,
    done: firsts.map((played) => ({ id: played.episode_id!, day: played.local_day! })),
    open: openChapter,
    quiet,
    // There are no win-back messages yet. The client writes again after three days.
    tried: quiet,
    today,
    ping,
  })

  const upNext = list.find(({ id, client }) => !isFinished(id) && !(client && quiet.includes(client)))?.id
  const playedPingToday = finished.some((played) => played.kind === "ping" && played.local_day === today)
  const chapterWaits = waiting.some((id) => id !== ping)

  return {
    steps: CHAPTERS.map(({ id, title, kind }): Step => {
      const state = (): Step["state"] => {
        if (isFinished(id)) return finished.some((played) => played.episode_id === id && played.worked) ? "won" : "done"
        if (id === openChapter) return "open"
        if (waiting.includes(id)) return "next"
        return id === upNext && !openChapter ? "tomorrow" : "locked"
      }

      return { id, title, kind: kind as Step["kind"], state: state() }
    }),
    waiting,
    ping,
    doneForToday: !chapterWaits && !openPing && (playedPingToday || !ping),
    friends,
  }
}

export interface Week {
  /** Monday to Sunday: was anything finished on that day? */
  days: boolean[]
  /** Which of these days is today. Monday is 0. */
  today: number
  /** How many weeks have at least one finished chat. This number never goes down. */
  weeks: number
}

export function thisWeek(history: Played[], today: string): Week {
  const days = new Set(history.filter(isDone).map((played) => played.local_day!))
  const monday = mondayOf(today)

  return {
    days: Array.from({ length: 7 }, (_, index) => [...days].some((day) => dayNumber(day) === monday + index)),
    today: weekday(today),
    weeks: new Set([...days].map(mondayOf)).size,
  }
}
