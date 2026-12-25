// The practice page and the card on the dashboard: who is waiting, the way through the game, this week and the lines.
import type { Supabase } from "../supabase/server"
import { findChat, findSwap, PINGS } from "./content"
import { findLanguage, type Language } from "./languages"
import { firstLines } from "./play"
import { isForgotten, localDay, lookAhead, storiesWith, thisWeek, type Friend, type Played, type Step, type Week } from "./progress"
import { nextOpening, type Ending } from "./rules"
import { loadHistory } from "./sessions"

/** Something that can be played now. */
export interface Waiting {
  episode: string
  kind: "story" | "rescue" | "ping" | "swap"
  title: string
  client?: { id: string; name: string }
  /** The first words of it. */
  preview: string
  minutes: number
  /** The client hasn't written. The learner starts. */
  youStart?: boolean
  /** It has been started, but not finished. */
  isOpen: boolean
}

export interface Overview {
  /** Nobody has played anything yet. */
  isNew: boolean
  /** Empty, if that's enough for today. */
  waiting: Waiting[]
  /** One more quick message, for those who can't get enough. */
  ping?: Waiting
  /** Every chapter has been played. */
  isComplete: boolean
  steps: Step[]
  friends: Friend[]
  week: Week
  daysAWeek: number
  /** How many lines there are, how many have worked at least once, and how many are the learner's own by now. */
  lines: { active: number; worked: number; yours: number }
  /** An admin can open every chapter at any time. */
  isAdmin: boolean
  /** The learner's own language, if they want to see hints in it. */
  language?: Language
  today: string
  history: Played[]
}

const MINUTES = { story: 6, rescue: 3, ping: 1, swap: 1 }

/** What stands on the card of a chat. Nothing, if there is no such chat. */
export function describeChat(episode: string, history: Played[]): Waiting | undefined {
  const now = Date.now()
  const isOpen = history.some((played) => played.episode_id === episode && played.status === "active" && !isForgotten(played, now))
  const swap = findSwap(episode)
  const story = findChat(episode)

  if (swap) return { episode, kind: "swap", title: swap.title, preview: swap.you, minutes: MINUTES.swap, isOpen }
  if (!story) return undefined

  const { chat, client } = story
  const last = storiesWith(client.id, history).at(-1)
  const opening = nextOpening(last && { ending: last.ending as Ending, gaveAway: last.gave_away })
  const line = chat.kind === "rescue" ? chat.intro : firstLines(story, opening, null).at(-1)

  return {
    episode,
    kind: chat.kind,
    title: chat.title,
    client: { id: client.id, name: client.name },
    preview: line ?? `You write to ${client.name} first.`,
    minutes: MINUTES[chat.kind],
    youStart: !line,
    isOpen,
  }
}

export async function loadOverview(supabase: Supabase, person: { id: string; isAdmin: boolean }): Promise<Overview> {
  const [history, profile, settings, lines] = await Promise.all([
    loadHistory(supabase),
    supabase.from("profiles").select("time_zone").maybeSingle(),
    supabase.from("practice_profiles").select("days_a_week, native_language").maybeSingle(),
    supabase.from("practice_lines").select("move, status, due_at, first_worked_at"),
  ])
  const error = profile.error ?? settings.error ?? lines.error
  if (error) throw new Error("The database doesn't answer.", { cause: error })

  const now = Date.now()
  const today = localDay(now, profile.data?.time_zone ?? "UTC")
  const kept = lines.data ?? []
  const dueMoves = kept.filter((line) => line.status !== "parked" && Date.parse(line.due_at) <= now).map((line) => line.move)
  const ahead = lookAhead({ history, dueMoves, person: person.id, today, now })

  return {
    isNew: history.length === 0,
    waiting: ahead.doneForToday ? [] : ahead.waiting.flatMap((episode) => describeChat(episode, history) ?? []),
    ping: ahead.ping ? describeChat(ahead.ping, history) : undefined,
    isComplete: ahead.steps.every(({ state }) => state === "won" || state === "done"),
    steps: ahead.steps,
    friends: ahead.friends,
    week: thisWeek(history, today),
    daysAWeek: settings.data?.days_a_week ?? 3,
    lines: {
      active: kept.filter((line) => line.status === "active").length,
      worked: kept.filter((line) => line.first_worked_at).length,
      yours: kept.filter((line) => line.status === "yours").length,
    },
    isAdmin: person.isAdmin,
    language: findLanguage(settings.data?.native_language),
    today,
    history,
  }
}

/** The same question from two clients, weeks apart. */
export interface Comparison {
  question: string
  answers: Array<{ name: string; asked: string; said: string }>
}

/** What the learner answered at the start, and what they answered weeks later. */
export async function loadComparisons(supabase: Supabase): Promise<Comparison[]> {
  const questions = PINGS.filter(({ chat }) => chat.test)
  const { data, error } = await supabase
    .from("practice_sessions")
    .select("episode_id, practice_turns(learner)")
    .in("episode_id", questions.map(({ chat }) => chat.id))
    .eq("status", "done")
    .order("finished_at")
  if (error) throw error

  const answers = data.flatMap(({ episode_id, practice_turns: [turn] }) => {
    const question = questions.find(({ chat }) => chat.id === episode_id)
    return question && turn
      ? [{ test: question.chat.test!, name: question.client.name, asked: question.chat.opening.join(" "), said: turn.learner }]
      : []
  })

  return [...new Set(answers.map(({ test }) => test))].flatMap((question) => {
    const [first, ...later] = answers.filter(({ test }) => test === question)
    const other = later.find(({ name }) => name !== first.name)
    return other ? [{ question, answers: [first, other].map(({ test: _, ...answer }) => answer) }] : []
  })
}

/** The session that belongs on the page of this chat: the open one, or the last finished one. */
export function findSession(episode: string, { history, today }: Overview) {
  const sessions = history.filter((played) => played.episode_id === episode)
  const open = sessions.find((played) => played.status === "active" && !isForgotten(played, Date.now()))
  if (open) return open.id

  const last = sessions.filter((played) => played.status === "done").at(-1)
  // A quick message comes round again on another day. Then it starts from the beginning.
  return last && (last.kind !== "ping" || last.local_day === today) ? last.id : undefined
}
