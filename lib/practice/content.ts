// The only file that reads the stories. They contain the answers, so only the server may use it.
import dan from "@/content/practice/dan.json"
import dan1 from "@/content/practice/dan-1.json"
import dan2 from "@/content/practice/dan-2.json"
import dan3 from "@/content/practice/dan-3.json"
import dan4 from "@/content/practice/dan-4.json"
import josie from "@/content/practice/josie.json"
import josie1 from "@/content/practice/josie-1.json"
import josie2 from "@/content/practice/josie-2.json"
import josie3 from "@/content/practice/josie-3.json"
import josie4 from "@/content/practice/josie-4.json"
import phraseBook from "@/content/practice/phrases.json"
import pingList from "@/content/practice/pings.json"
import rescueList from "@/content/practice/rescues.json"
import swapLate from "@/content/practice/swap-late.json"
import type { Chat, Effect, Opening, Scene } from "./rules"

/** Who writes, and what. ["quote"] alone marks the place where the learner's own words go. */
export type FlipLine = string[]

export interface Result {
  agreedOn: string
  feelsNow: string
}

/** A client who appears only once. */
interface Visitor {
  id: string
  name: string
  who: string
  writes: string
  likes: string
}

export interface ClientFile extends Visitor {
  tellsTheTruthTo: string
  neverSays: string
  ifTheAiFails: Record<Effect | "quote", string>
  painfulNews: { says: string[]; flip: FlipLine[]; result: Result }
  /** How they feel after a quick message. */
  moods: Record<Exclude<Scene, "serious">, string>
}

/** What every chat has, however long it is. */
interface Episode extends Chat {
  id: string
  title: string
  /** One of the eight moves in phrases.json. */
  move: string
  briefing: { facts: string[]; job: string }
  jobIsDone: string
  gaveAwayIf: string | null
  badPromiseIf: string | null
  hints: { aim: string; start: string; fullLines: string[] }
}

export interface StoryFile extends Episode {
  kind: "story"
  budget: Chat["budget"] & { because: string }
  /** Who the client writes to at the same time, if it isn't the one in the client's file. */
  friend?: string
  /** What the client can tell about the job, if somebody asks. */
  knows?: string
  openings: Record<Opening, string[]>
  /** One more fact and another job for some of the openings. */
  extra?: Partial<Record<Opening, { fact: string; job: string }>>
  secret: { truth: string; beforeTheHunch: string; ifHeOpensUp: string }
  hunch: { question: string; answers: string[]; right: number }
  /** One for each way this chat can end. */
  flip: Record<string, FlipLine[]>
  result: Record<string, Result>
}

/** A chat that went silent. The learner finds the message that did it, and writes it again. */
export interface RescueFile extends Episode {
  kind: "rescue"
  intro: string
  question: string
  /** Who wrote, and what. "You" is the freelancer. */
  chat: string[][]
  /** The place of the message in this chat. null: nobody killed it. */
  killer: number | null
  /** Only if nobody killed it: how the client comes back. */
  back: string[]
  thought: string
  maxWords: number
  teaches: string
  ours: string
  /** What the client thinks at the end. One for each way it can end. */
  after: Partial<Record<Scene, string>>
}

/** One message from a client, one answer, one reaction. */
export interface PingFile extends Episode {
  kind: "ping"
  /** The chapter that has to be played first. */
  after?: string
  /** Asked at the start and again from the fourth week on, by the other client. Shows whether somebody has learned something. */
  test?: string
  /** Empty: the learner writes first. */
  opening: string[]
  thought: string
  moods?: Partial<ClientFile["moods"]>
  ours: string
}

export type ChatFile = StoryFile | RescueFile | PingFile

/** The learner is the client for once, and picks one of three freelancers. */
export interface SwapFile {
  kind: "swap"
  id: string
  title: string
  move: string
  you: string
  /** mineFrom: the learner's own message from this chapter takes this place, if it did the job. */
  messages: Array<{ text: string; comment: string; mineFrom?: string }>
  question: string
  afterMine: string
}

export interface Story<File extends ChatFile = ChatFile> {
  chat: File
  client: ClientFile
}

const forVisitors: Omit<ClientFile, keyof Visitor> = {
  tellsTheTruthTo: "A friend.",
  neverSays: "Anything about your English, your country or your level.",
  ifTheAiFails: { warmer: "That's great, thank you!", same: "OK, got it.", cooler: "Hm. OK.", quote: "That's what I got back." },
  painfulNews: {
    says: ["I'm so sorry to hear that.", "Please don't worry about work right now."],
    flip: [],
    result: { agreedOn: "nothing, and that's fine", feelsNow: "on your side" },
  },
  moods: {
    warm: "glad to have found you",
    fine: "fine with that",
    gave: "happy, and ready to ask again",
    promised: "happy, for now",
    rude: "a bit annoyed",
    cool: "not sure what you mean",
  },
}

const CLIENTS = new Map<string, ClientFile>([josie, dan].map((client) => [client.id, client]))

const findClient = (client: string | Visitor): ClientFile => {
  if (typeof client !== "string") return { ...forVisitors, ...client }

  const known = CLIENTS.get(client)
  if (!known) throw new Error(`There is no client "${client}".`)
  return known
}

const stories = [josie1, dan1, josie2, dan2, josie3, dan3, josie4, dan4].map(({ client, ...chat }): Story => ({
  client: findClient(client),
  chat: { ...chat, kind: "story" },
}))

const rescues = rescueList.map(({ client, ...chat }): Story => ({
  client: findClient(client),
  chat: {
    question: "Which message killed this chat?",
    gaveAwayIf: null,
    badPromiseIf: null,
    back: [],
    ...chat,
    kind: "rescue",
    budget: { atLeast: 2, atMost: 2 },
    maxWords: 20,
  },
}))

const pings = pingList.map(({ client, ...chat }): Story<PingFile> => ({
  client: findClient(client),
  chat: {
    gaveAwayIf: null,
    badPromiseIf: null,
    ...chat,
    kind: "ping",
    title: "Quick message",
    budget: { atLeast: 1, atMost: 1 },
  },
}))

const CHATS = new Map<string, Story>([...stories, ...rescues, ...pings].map((story) => [story.chat.id, story]))

export const findChat = (id: string) => CHATS.get(id)

const SWAPS: SwapFile[] = [{ ...swapLate, kind: "swap" }]

export const findSwap = (id: string) => SWAPS.find((swap) => swap.id === id)

/** In the order in which they come. */
export const PINGS = pings

/** The way through the game, one new chapter a day. */
export const CHAPTERS = [
  "josie-1",
  "dan-1",
  "rescue-letter",
  "josie-2",
  "rescue-noted",
  "dan-2",
  "josie-3",
  "rescue-sorry",
  "dan-3",
  "rescue-free",
  "josie-4",
  "rescue-permylast",
  "dan-4",
  "swap-late",
  "rescue-vacation",
].map((id) => {
  const swap = findSwap(id)
  if (swap) return { id, title: swap.title, move: swap.move, kind: swap.kind, client: undefined }

  const story = findChat(id)
  if (!story) throw new Error(`There is no chapter "${id}".`)
  return { id, title: story.chat.title, move: story.chat.move, kind: story.chat.kind, client: story.client }
})

/** The clients who come back again and again. */
export const REGULARS = [...CLIENTS.values()]

export const PHRASES = phraseBook

export const nameOfMove = (move: string) => phraseBook.moves.find(({ id }) => id === move)?.name ?? move
