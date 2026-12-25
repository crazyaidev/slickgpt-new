// The only file that reads the stories. They contain the answers, so only the server may use it.
import dan from "@/content/practice/dan.json"
import dan2 from "@/content/practice/dan-2.json"
import dan3 from "@/content/practice/dan-3.json"
import type { Chat, Effect, Opening } from "./rules"

/** Who writes, and what. ["quote"] alone marks the place where the learner's own words go. */
export type FlipLine = string[]

export interface Result {
  agreedOn: string
  feelsNow: string
}

export interface ClientFile {
  id: string
  name: string
  who: string
  writes: string
  likes: string
  tellsTheTruthTo: string
  neverSays: string
  ifTheAiFails: Record<Effect | "quote", string>
  painfulNews: { says: string[]; flip: FlipLine[]; result: Result }
}

export interface ChatFile extends Chat {
  id: string
  client: string
  budget: Chat["budget"] & { because: string }
  briefing: { facts: string[]; job: string }
  jobIsDone: string
  gaveAwayIf: string | null
  badPromiseIf: string | null
  openings: Record<Opening, string[]>
  secret: { truth: string; beforeTheHunch: string; ifHeOpensUp: string }
  hunch: { question: string; answers: string[]; right: number }
  hints: { aim: string; start: string; fullLines: string[] }
  /** One for each way this chat can end. */
  flip: Record<string, FlipLine[]>
  result: Record<string, Result>
}

const CLIENTS = new Map<string, ClientFile>([dan].map((client) => [client.id, client]))
const CHATS = new Map<string, ChatFile>([dan2, dan3].map((chat) => [chat.id, chat]))

export function findChat(id: string) {
  const chat = CHATS.get(id)
  const client = chat && CLIENTS.get(chat.client)

  return client ? { chat, client } : undefined
}
