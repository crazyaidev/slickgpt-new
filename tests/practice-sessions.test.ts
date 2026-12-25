// Whole chats of the English practice on the server, with a small database in memory and a made-up AI.
import "./with-accounts"

import assert from "node:assert/strict"
import { afterEach, beforeEach, mock, test } from "node:test"

import { Refusal } from "../lib/ai/allowance"
import { CHAPTERS, findChat, PINGS } from "../lib/practice/content"
import { describeChat, findSession, loadComparisons, loadOverview } from "../lib/practice/overview"
import { firstTries, localDay, lookAhead, thisWeek, type Played } from "../lib/practice/progress"
import {
  goBack,
  keepLine,
  loadHistory,
  loadSession,
  nameKiller,
  pick,
  reportUnfair,
  sendMessage,
  showHint,
  skip,
  startSession,
  turnAround,
  type SessionView,
} from "../lib/practice/sessions"
import { fakeSupabase } from "./fake-supabase"

const DAY = 86_400_000
const START = Date.parse("2027-01-04T09:00:00Z") // a Monday
const person = { id: "11111111-1111-4111-8111-111111111110", allowanceCents: 200, timeZone: "UTC" }

const plain = {
  feels: "same",
  answered: "yes",
  clear: "yes",
  tone: "plain",
  interest: false,
  serious: false,
  job: false,
  gaveAway: false,
  badPromise: false,
  because: "",
}
const nice = { ...plain, feels: "warmer", tone: "warm", job: true }
const cold = { ...plain, feels: "cooler", clear: "no", tone: "too_formal" }

/** What the made-up AI answers to each form. An Error means that it doesn't answer. */
let answers: Record<string, object | Error> = {}
let asked: Array<{ form: string; input: string }> = []
/** Whether the allowance is used up. */
let broke = false

const realFetch = globalThis.fetch

beforeEach(() => {
  mock.timers.enable({ apis: ["Date"], now: START })
  mock.method(console, "error", () => {})
  asked = []
  broke = false
  answers = {
    reading: nice,
    reply: { messages: ["ok"] },
    flip: {
      quotes: [
        { words: "", says: "" },
        { words: "", says: "" },
      ],
      tip: null,
      slip: null,
      remembers: { promise: null, detail: "is fixing a bike", opener: "hows the bike" },
    },
    keep: { line: "You'll have it ____.", fits: "anyone" },
  }

  globalThis.fetch = async (url, init) => {
    if (String(url).includes("/rpc/ai_reserve")) return Response.json(broke ? null : "call")
    if (String(url).includes("/rpc/ai_settle")) return new Response(null, { status: 204 })
    if (String(url).includes("/ai_usage")) return Response.json([{ micros: 2_000_000 }])

    const request = JSON.parse(String(init?.body))
    const form = request.text.format.name as string
    const answer = answers[form]
    asked.push({ form, input: request.input[0].content })
    if (!answer || answer instanceof Error) return new Response("{}", { status: 500 })

    // A flip needs one quote for each gap.
    const gaps = request.text.format.schema.properties?.quotes?.minItems as number | undefined
    const filled = gaps === undefined ? answer : { ...answer, quotes: (answer as { quotes: object[] }).quotes.slice(0, gaps) }
    const events = [
      { type: "response.output_text.delta", delta: JSON.stringify(filled) },
      { type: "response.completed", response: { usage: { input_tokens: 100, output_tokens: 10 } } },
    ]
    return new Response(events.map((event) => `data: ${JSON.stringify(event)}\n\n`).join(""))
  }
})

afterEach(() => {
  globalThis.fetch = realFetch
  mock.timers.reset()
  mock.restoreAll()
})

const setDay = (day: number) => mock.timers.setTime(START + day * DAY)

/** Somebody who plays. */
function newPlayer(isAdmin = false) {
  const { supabase, tables } = fakeSupabase()

  const start = (episode: string) => startSession(supabase, person, isAdmin, episode)
  const say = (view: SessionView, text: string, more: { hunch?: number; turn?: number } = {}) =>
    sendMessage(supabase, person, view.id, { take: view.take, turn: (view.chat?.turns.length ?? 0) + 1, text, ...more })

  /** Plays a chat to its end, with the same message again and again. */
  const playAll = async (episode: string, text = "It will be ready tomorrow at 10.") => {
    let view = await start(episode)
    if (view.stage === "pick") return pick(supabase, person, view.id, 1)
    if (view.stage === "killer") view = await nameKiller(supabase, view.id, null)
    while (view.stage === "write" || view.stage === "hunch") view = await say(view, text, { hunch: view.stage === "hunch" ? 1 : undefined })
    if (view.stage === "over") view = await turnAround(supabase, person, view.id)
    return view.stage === "flipped" ? skip(supabase, person, view.id) : view
  }

  return { supabase, tables, start, say, playAll }
}

/** A line that somebody has kept. */
const LINE = {
  id: "line",
  text: "Hope your ____ goes well!",
  status: "active",
  step: 0,
  misses: 0,
  worked_with: [] as string[],
  first_worked_at: null,
}

const refuses = (promise: Promise<unknown>, status: number, text?: RegExp) =>
  assert.rejects(promise, (error) => error instanceof Refusal && error.status === status && (text?.test(error.message) ?? true))

/** Things that must not reach the browser yet. */
const hidden = (view: SessionView, ...secrets: string[]) => {
  const sent = JSON.stringify(view)
  for (const secret of secrets) assert.ok(!sent.includes(secret), secret)
}

test("a whole story chat: message, guess, last message, flip, and nothing to change", async () => {
  const { supabase, tables, start, say } = newPlayer(true)
  const { chat } = findChat("dan-2")!
  assert.ok(chat.kind === "story")

  let view = await start("dan-2")
  assert.deepEqual([view.stage, view.chat?.opening, view.client?.name], ["write", ["eta?"], "Dan"])
  hidden(view, chat.secret.truth, chat.secret.beforeTheHunch, chat.jobIsDone, chat.hints.aim, chat.hunch.question)

  view = await say(view, "Sorry, not today. You'll have it tomorrow at 10.")
  assert.deepEqual([view.stage, view.chat?.turns[0].reply], ["hunch", ["ok", chat.secret.beforeTheHunch]])
  await refuses(say(view, "Good luck!"), 400)

  view = await say(view, "Good luck!", { hunch: 1 })
  assert.equal(view.stage, "over")
  hidden(view, "investor")

  view = await turnAround(supabase, person, view.id)
  assert.equal(view.stage, "flipped")
  assert.deepEqual(view.flip?.guess, { picked: "He's nervous about something", right: "He's nervous about something" })
  assert.deepEqual([view.flip?.canGoBack, view.flip?.friend, view.outcome], [true, "Sam, his co-founder", undefined])

  view = await skip(supabase, person, view.id)
  assert.deepEqual([view.stage, view.outcome?.worked, view.outcome?.nothingToChange], ["finished", true, true])

  const [row] = tables.practice_sessions
  assert.deepEqual(
    [row.status, row.ending, row.worked, row.local_day, row.hunch, row.draft],
    ["done", "warm", true, "2027-01-04", "1", null],
  )
})

test("a client never says the same thing twice, and never types a long dash", async () => {
  const { start, say } = newPlayer(true)
  answers.reply = { messages: ["ok 10 works — thx", "Got a demo at 2 tmrw btw."] }

  const view = await say(await start("dan-2"), "Not today, sorry. Tomorrow at 10!")
  assert.deepEqual(view.chat?.turns[0].reply, ["ok 10 works, thx", "got a demo at 2 tmrw btw"])
})

test("a message that arrives twice is answered once, and one for another place is refused", async () => {
  const { tables, start, say, supabase } = newPlayer(true)
  const view = await start("dan-2")
  answers.reading = plain

  const first = await say(view, "Hm.")
  const calls = asked.length
  const again = await say(view, "Hm.")
  assert.deepEqual([again, asked.length, tables.practice_turns.length], [first, calls, 1])

  await refuses(say(view, "Hm.", { turn: 3 }), 409)
  assert.equal((await start("dan-2")).id, view.id)
  await refuses(turnAround(supabase, person, view.id), 409)
})

test("going back: the first try counts as a win or not, the second one is what the client remembers", async () => {
  const { supabase, tables, start, say } = newPlayer(true)

  answers.reading = cold
  let view = await start("dan-2")
  for (const text of ["Dear Dan,", "I would like", "to inform you", "about the page."]) {
    view = await say(view, text, { hunch: view.stage === "hunch" ? 0 : undefined })
  }
  view = await turnAround(supabase, person, view.id)
  assert.deepEqual([view.flip?.scene, tables.practice_sessions[0].ending], ["cool", "cool"])

  view = await goBack(supabase, view.id, 2)
  assert.deepEqual([view.stage, view.take, view.chat?.kept, view.chat?.turns.length, view.chat?.draft], ["write", 2, 1, 1, "I would like"])
  // Going back works once.
  assert.equal((await goBack(supabase, view.id, 1)).chat?.kept, 1)

  answers.reading = nice
  view = await say(view, "It's late, sorry. Tomorrow at 10!")
  // The guess isn't asked a second time.
  assert.equal(view.stage, "write")
  view = await say(view, "Good luck!")
  view = await turnAround(supabase, person, view.id)

  const [row] = tables.practice_sessions
  assert.deepEqual([view.stage, row.ending, row.worked], ["finished", "warm", false])
  assert.deepEqual([view.outcome?.worked, view.outcome?.workedNow], [false, true])
  assert.equal((row.flip as object[]).length, 2)
  assert.deepEqual(row.remembers, { promise: null, detail: "is fixing a bike", opener: "hows the bike" })
})

test("small talk without the job: one thing is missing, so it never says that there is nothing to change", async () => {
  const { supabase, start, say } = newPlayer(true)
  answers.reading = { ...nice, job: false }
  let view = await start("josie-1")
  while (view.stage === "write" || view.stage === "hunch") view = await say(view, "I burned a cake, haha.", { hunch: view.stage === "hunch" ? 1 : undefined })
  view = await skip(supabase, person, (await turnAround(supabase, person, view.id)).id)

  const { scene, jobDone, worked, workedNow, nothingToChange } = view.outcome!
  assert.deepEqual({ scene, jobDone, worked, workedNow, nothingToChange }, { scene: "fine", jobDone: false, worked: false, workedNow: false, nothingToChange: false })
})

test("a star stays, also if the second try goes wrong", async () => {
  const { supabase, start, say } = newPlayer(true)
  let view = await say(await start("dan-2"), "Tomorrow at 10, sorry.")
  view = await say(view, "Good luck!", { hunch: 1 })
  view = await goBack(supabase, (await turnAround(supabase, person, view.id)).id, 1)

  answers.reading = cold
  while (view.stage === "write") view = await say(view, "Dear Dan, I would like to inform you.")
  view = await turnAround(supabase, person, view.id)
  assert.deepEqual([view.outcome?.scene, view.outcome?.worked, view.outcome?.workedNow], ["cool", true, false])
})

test("a story counts from the moment the screen turns around, also if the last tap never comes", async () => {
  const { supabase, tables, start, say } = newPlayer()
  const line = { ...LINE, move: "start", due_at: new Date(START - DAY).toISOString() }
  tables.practice_lines = [line]

  let view = await say(await start("josie-1"), "Pretty good! I burned my dinner, haha. How's yours?")
  view = await say(view, "Good luck on Saturday!", { hunch: 1 })
  view = await turnAround(supabase, person, view.id)
  assert.deepEqual([view.stage, line.step], ["flipped", 1])

  const history = await loadHistory(supabase)
  assert.deepEqual(look(history, 0).steps.slice(0, 2).map(({ state }) => state), ["won", "tomorrow"])
  assert.deepEqual(thisWeek(history, "2027-01-04").days.slice(0, 2), [true, false])

  // The next chapter opens on the next day, and the first one can still be changed, even much later.
  setDay(1)
  assert.equal((await start("dan-1")).stage, "write")
  setDay(40)
  view = await start("josie-1")
  assert.deepEqual([view.id, view.stage], [tables.practice_sessions[0].id, "flipped"])
  view = await say(await goBack(supabase, view.id, 2), "What's on Saturday?")
  view = await turnAround(supabase, person, view.id)

  const [row] = tables.practice_sessions
  assert.deepEqual([view.stage, row.status, row.local_day, row.finished_at], ["finished", "done", "2027-01-04", new Date(START).toISOString()])
  assert.equal(line.step, 1)
})

test("two tabs that turn the screen around at the same moment: the first one stays, and it counts once", async () => {
  const { supabase, tables, start, say } = newPlayer(true)
  const line = { ...LINE, move: "late", due_at: new Date(START - DAY).toISOString() }
  tables.practice_lines = [line]
  const view = await say(await say(await start("dan-2"), "Tomorrow at 10, sorry."), "Good luck!", { hunch: 1 })

  // The AI writes something else each time.
  const flip = answers.flip
  let times = 0
  Object.defineProperty(answers, "flip", {
    get: () => ({ ...flip, remembers: { promise: null, detail: `answer ${++times}`, opener: null } }),
  })
  const both = await Promise.all([turnAround(supabase, person, view.id), turnAround(supabase, person, view.id)])

  const [row] = tables.practice_sessions
  const [saved] = row.flip as Array<{ remembers: { detail: string } }>
  assert.deepEqual([times, both.map(({ stage }) => stage)], [2, ["flipped", "flipped"]])
  assert.deepEqual([saved.remembers, line.step], [row.remembers, 1])
  assert.equal(saved.remembers.detail, "answer 1")
})

test("if the AI fails at the second flip, the client still remembers what they knew", async () => {
  const { supabase, tables, start, say } = newPlayer(true)
  let view = await say(await start("dan-2"), "Tomorrow at 10, sorry.")
  view = await turnAround(supabase, person, (await say(view, "Good luck!", { hunch: 1 })).id)
  view = await goBack(supabase, view.id, 1)

  while (view.stage === "write") view = await say(view, "Sorry, tomorrow at 10!")
  answers.flip = new Error("down")
  view = await turnAround(supabase, person, view.id)
  assert.deepEqual([view.stage, (tables.practice_sessions[0].remembers as { opener: string }).opener], ["finished", "hows the bike"])
})

test("our version of the changed message appears only after the learner's own", async () => {
  const { supabase, start, say } = newPlayer(true)
  answers.flip = { ...answers.flip, tip: { message: 1, readAs: "an official letter", better: "Hi Dan, it'll be tomorrow at 10, sorry." } }

  let view = await say(await start("dan-2"), "Dear Dan, the page will be delivered tomorrow at 10.")
  view = await say(view, "Good luck!", { hunch: 1 })
  view = await turnAround(supabase, person, view.id)
  hidden(view, "it'll be tomorrow at 10, sorry")

  view = await goBack(supabase, view.id, 1)
  hidden(view, "it'll be tomorrow at 10, sorry")

  answers.flip = { ...answers.flip, tip: null }
  view = await say(await say(view, "It'll be tomorrow at 10!"), "Good luck!")
  view = await turnAround(supabase, person, view.id)
  assert.deepEqual([view.outcome?.compare, view.outcome?.tip], ["Hi Dan, it'll be tomorrow at 10, sorry.", undefined])
})

test("a rescue: first the killer, then 20 words, then the client's thought", async () => {
  const { supabase, tables, start, say } = newPlayer(true)
  const { chat } = findChat("rescue-noted")!
  assert.ok(chat.kind === "rescue")

  let view = await start("rescue-noted")
  assert.equal(view.stage, "killer")
  hidden(view, chat.thought, chat.briefing.job, chat.teaches, chat.ours, '"killer":1')

  view = await nameKiller(supabase, view.id, null)
  assert.deepEqual(view.killer?.answer, { picked: null, right: 1, thought: "Noted? Wow." })
  assert.deepEqual([view.stage, view.chat?.before.length, view.chat?.maxWords], ["write", 1, 20])
  hidden(view, chat.teaches, chat.ours)

  await refuses(say(view, "word ".repeat(21)), 400, /20 words/)
  view = await say(view, "Oh no, hope he feels better! No rush, but could you add me to the hosting?")
  assert.deepEqual([view.stage, view.chat?.maxWords, view.chat?.lastNext], ["write", undefined, true])
  view = await say(view, "Take care of yourself too, and tell me when things are quieter. ".repeat(3))

  assert.equal(view.stage, "finished")
  assert.deepEqual([view.outcome?.thought, view.outcome?.teaches], [chat.after.warm, chat.teaches])
  assert.deepEqual([tables.practice_sessions[0].status, tables.practice_sessions[0].worked], ["done", true])
})

test("a quick message ends after one answer, also if the server stopped in the middle", async () => {
  const { tables, playAll, start, supabase } = newPlayer()
  const view = await playAll("ping-mia-number")
  assert.deepEqual([view.stage, view.outcome?.feelsNow, view.outcome?.ours?.startsWith("Thanks, Mia!")], ["finished", "glad to have found you", true])

  // The answer was saved, but the end wasn't.
  Object.assign(tables.practice_sessions[0], { status: "active", finished_at: null, local_day: null })
  assert.equal((await loadSession(supabase, view.id)).stage, "over")
  assert.equal((await start("ping-mia-number")).stage, "finished")
  assert.equal(tables.practice_sessions[0].status, "done")
})

test("a rescue whose end got lost ends with the next tap, whatever that is", async () => {
  const { supabase, tables, start, say } = newPlayer(true)
  const text = "Not yet. You'll have it Thursday."
  const begun = await nameKiller(supabase, (await start("rescue-letter")).id, 3)
  let view = await say(begun, text)
  while (view.stage === "write") view = await say(view, text)
  const last = { take: 1, turn: view.chat!.turns.length, text } as const

  for (const tap of [() => turnAround(supabase, person, view.id), () => sendMessage(supabase, person, view.id, last)]) {
    Object.assign(tables.practice_sessions[0], { status: "active", finished_at: null, local_day: null })
    assert.equal((await loadSession(supabase, view.id)).stage, "over")
    assert.equal((await tap()).stage, "finished")
    assert.equal(tables.practice_sessions[0].status, "done")
  }
})

test("another text for a place that is taken is refused, so that it doesn't disappear without a word", async () => {
  const { supabase, tables, start, say } = newPlayer(true)
  answers.reading = plain
  const view = await start("dan-2")
  const next = await say(view, "Hm.")
  await refuses(say(view, "Sorry, not today. Tomorrow at 10!"), 409, /somewhere else/)

  // Two tabs at the same moment: one text wins, and the guess that belongs to it.
  answers.reading = nice
  await say(next, "Not today, sorry.")
  const last = await loadSession(supabase, view.id)
  assert.equal(last.stage, "hunch")
  const both = await Promise.allSettled([say(last, "Tomorrow at 10.", { hunch: 1 }), say(last, "Tomorrow, 10 am.", { hunch: 2 })])
  assert.deepEqual(both.map(({ status }) => status).sort(), ["fulfilled", "rejected"])
  const kept = tables.practice_turns.at(-1)?.learner
  assert.equal(tables.practice_sessions[0].hunch, kept === "Tomorrow at 10." ? "1" : "2")
})

test("the same last message from two tabs is saved once, together with the first guess", async () => {
  const { tables, start, say } = newPlayer(true)
  const last = await say(await start("dan-2"), "Tomorrow at 10, sorry.")
  assert.equal(last.stage, "hunch")

  const both = await Promise.all([say(last, "Good luck!", { hunch: 1 }), say(last, "Good luck!", { hunch: 2 })])
  assert.deepEqual(both.map(({ stage }) => stage), ["over", "over"])
  assert.deepEqual([tables.practice_turns.length, tables.practice_sessions[0].hunch], [2, "1"])
})

test("painful news ends the chat kindly, with nothing to guess, to change or to keep", async () => {
  const { supabase, start, say } = newPlayer(true)
  answers.reading = { ...plain, serious: true }

  let view = await say(await start("dan-2"), "My father is in hospital.")
  assert.deepEqual([view.stage, view.chat?.turns[0].reply[0]], ["over", "oh man. im so sorry"])
  view = await turnAround(supabase, person, view.id)
  assert.deepEqual([view.stage, view.flip?.canGoBack, view.flip?.guess, view.keep], ["finished", false, undefined, undefined])

  const rescue = await nameKiller(supabase, (await start("rescue-noted")).id, 1)
  const end = await say(rescue, "My father is in hospital.")
  assert.deepEqual([end.stage, end.outcome?.feelsNow, end.outcome?.ours, end.outcome?.thought], ["finished", "on your side", undefined, undefined])
})

test("one new chapter a day, in order, but quick messages and finished chapters any time", async () => {
  const { start, playAll } = newPlayer()

  await refuses(start("dan-2"), 409, /opens later/)
  await playAll("josie-1")
  await refuses(start("dan-1"), 409, /tomorrow/)
  await playAll("ping-josie-breakfast")
  assert.equal((await playAll("josie-1")).stage, "finished")

  setDay(1)
  await start("dan-1")
  await refuses(start("rescue-letter"), 409, /unfinished/)
  await refuses(start("nothing-like-this"), 404)
})

test("the next chat starts with what the client remembers, also when it's played again", async () => {
  const { start, playAll, tables } = newPlayer(true)
  await playAll("dan-2")
  setDay(1)

  const view = await start("dan-3")
  assert.deepEqual(view.chat?.opening, ["hows the bike", "u said 10 and it was 10 👌", "at my kids game now. bored. hows ur weekend"])
  tables.practice_sessions[1].status = "left"

  await playAll("dan-3")
  await playAll("dan-1")
  assert.deepEqual((await start("dan-3")).chat?.opening, view.chat?.opening)
})

test("after two good chats without hints comes a dare, and it never changes the ending", async () => {
  const { start, playAll } = newPlayer(true)
  await playAll("josie-1")
  assert.equal((await start("dan-1")).chat?.dare, false)
  await playAll("dan-1")

  assert.equal((await start("josie-2")).chat?.dare, true)
  const short = await playAll("josie-2", "Oh no, the whole batch!")
  assert.deepEqual([short.outcome?.dareDone, short.outcome?.worked], [true, true])
  assert.equal((await playAll("dan-2", "I am very sorry to say that the page is late, and it will be ready tomorrow at 10.")).outcome?.dareDone, false)
})

test("hints are counted, and a ready-made line is no win", async () => {
  const { supabase, tables, start, say } = newPlayer()
  let view = await start("ping-mia-number")

  view = await showHint(supabase, view.id, 1)
  assert.deepEqual([view.chat?.hints.length, (await showHint(supabase, view.id, 1)).chat?.hints.length], [1, 1])
  view = await showHint(supabase, view.id, 3)
  assert.equal(view.chat?.hints.length, 3)

  view = await say(view, "Let's stay here for now. What do you need?")
  assert.deepEqual([view.outcome?.worked, tables.practice_sessions[0].hints_used], [false, 3])
})

test("a kept line gets gaps, there is one per chat, and only ten at a time", async () => {
  const { supabase, tables, playAll } = newPlayer(true)
  const text = "It will be ready tomorrow at 10."
  let view = await playAll("dan-2", text)
  assert.ok(view.keep?.options.some((option) => option.text === text && option.mine))

  view = await keepLine(supabase, person, view.id, text)
  assert.deepEqual(view.keep?.kept, { text: "You'll have it ____.", fits: "anyone" })
  await keepLine(supabase, person, view.id, text)

  const [line] = tables.practice_lines
  assert.deepEqual([tables.practice_lines.length, line.move, line.source, line.example], [1, "late", "story", text])
  assert.equal(Date.parse(line.due_at as string), START + 2 * DAY)

  const other = await playAll("ping-mia-number", text)
  await refuses(keepLine(supabase, person, other.id, "Something I never wrote."), 409)
  for (let index = 0; index < 9; index++) tables.practice_lines.push({ ...line, id: String(index), text: String(index) })
  await refuses(keepLine(supabase, person, other.id, text), 409, /10 lines/)
})

test("a due line with the same move is practiced without a word, and hears if it worked", async () => {
  const { supabase, tables, playAll, start, say } = newPlayer(true)
  await keepLine(supabase, person, (await playAll("dan-2")).id, "It will be ready tomorrow at 10.")
  const [line] = tables.practice_lines

  await playAll("ping-dan-late")
  assert.equal(line.step, 0)

  setDay(3)
  const view = await start("ping-josie-photos")
  assert.equal(tables.practice_sessions.at(-1)?.line_id, line.id)
  hidden(view, String(line.id))
  await say(view, "Not today, sorry! I need a bigger photo.")
  assert.deepEqual([line.step, line.worked_with, line.first_worked_at], [1, ["josie"], new Date(START + 3 * DAY).toISOString()])
})

test("a line that was put aside stays aside, comes back when it's kept again, and painful news is no miss", async () => {
  const { supabase, tables, playAll, start, say } = newPlayer(true)
  const text = "It will be ready tomorrow at 10."
  await keepLine(supabase, person, (await playAll("dan-2", text)).id, text)
  const [line] = tables.practice_lines

  setDay(3)
  answers.reading = { ...plain, serious: true }
  await say(await start("ping-josie-photos"), "My father died last night.")
  assert.deepEqual([line.step, line.misses], [0, 0])

  // Put aside while a chat is open that was a chance for it.
  answers.reading = nice
  const view = await start("ping-dan-late")
  line.status = "parked"
  await say(view, "Sorry, tomorrow at 10!")
  assert.deepEqual([line.status, line.worked_with], ["parked", ["dan"]])

  await keepLine(supabase, person, (await playAll("rescue-sorry", text)).id, text)
  assert.deepEqual([tables.practice_lines.length, line.status, line.misses, line.worked_with], [1, "active", 0, ["dan"]])
})

test("the chair swap uses the learner's own message only if it did the job, and only if they allow it", async () => {
  const mine = "Not today, sorry. You'll have it tomorrow at 10."
  const swapAfter = async (text: string, reading: object, settings: object[] = []) => {
    const { playAll, start, tables, supabase } = newPlayer(true)
    tables.practice_profiles = settings as never
    answers.reading = reading
    await playAll("dan-2", text)
    const view = await start("swap-late")
    hidden(view, "One was yours", "You wrote it to Dan")
    return pick(supabase, person, view.id, 1)
  }

  const used = await swapAfter(mine, nice)
  assert.deepEqual([used.swap?.messages[1].text, used.swap?.picked, !!used.swap?.afterMine], [mine, 1, true])
  assert.ok(used.swap?.messages.every(({ comment }) => comment))

  for (const [text, reading, settings] of [[mine, plain, []], ["Tomorrow at 10.", nice, []], [mine, nice, [{ swap_uses_mine: false }]]] as const) {
    const { swap } = await swapAfter(text, reading, settings as never)
    assert.deepEqual([swap?.messages[1].text.startsWith("Sorry, not today."), swap?.afterMine], [true, undefined])
  }
})

test('"That\'s unfair" sends the message, and what the client said about it', async () => {
  const { supabase, tables, playAll } = newPlayer(true)
  answers.flip = { ...answers.flip, quotes: [{ words: "tomorrow at 10", says: "ok. finally" }, { words: "", says: "" }] }
  const view = await playAll("dan-2", "It will be ready tomorrow at 10.")
  await reportUnfair(supabase, view.id, 0, "  He got it wrong. ")

  const [report] = tables.practice_reports
  assert.deepEqual([report.message, report.client_line, report.note], ["It will be ready tomorrow at 10.", "“tomorrow at 10” / ok. finally", "He got it wrong."])
  assert.equal("user_id" in report, false)
})

test("if the allowance is used up, nothing is lost, and a finished chat can still be turned around", async () => {
  const { supabase, tables, start, say } = newPlayer(true)
  let view = await say(await start("dan-2"), "Tomorrow at 10, sorry.")

  broke = true
  await refuses(say(view, "Good luck!", { hunch: 1 }), 402)
  assert.equal(tables.practice_turns.length, 1)

  broke = false
  view = await say(view, "Good luck!", { hunch: 1 })
  broke = true
  view = await turnAround(supabase, person, view.id)
  assert.equal(view.stage, "flipped")
  assert.ok(view.flip?.lines.some(([, line]) => line.startsWith("“")))
})

test("an unfinished chat waits for two weeks, then it can start anew", async () => {
  const { tables, start, say, supabase } = newPlayer()
  const first = await start("josie-1")

  setDay(13)
  assert.equal((await start("josie-1")).id, first.id)
  setDay(15)
  assert.notEqual((await start("josie-1")).id, first.id)
  assert.deepEqual(tables.practice_sessions.map(({ status }) => status), ["left", "active"])
  assert.equal((await loadHistory(supabase)).length, 1)

  // A page that is still open somewhere can't go on with the old one.
  await refuses(say(first, "Hi Josie!"), 404)
  assert.equal(asked.length, 0)
})

test("a chat that isn't in the game any more doesn't hold up the others", async () => {
  const { supabase, tables, start } = newPlayer()
  await start("josie-1")
  await start("ping-mia-number")
  for (const row of tables.practice_sessions) row.episode_id = `old-${row.episode_id}`

  const { waiting } = look(await loadHistory(supabase), 0)
  assert.deepEqual(waiting, ["josie-1", "ping-mia-number"])
  assert.equal((await start("josie-1")).stage, "write")
})

// ---------------------------------------------------------------- What waits for somebody

const look = (history: Played[], day: number, dueMoves: string[] = [], who = person.id) =>
  lookAhead({ history, dueMoves, person: who, today: localDay(START + day * DAY, "UTC"), now: START + day * DAY })

test("somebody who plays every day gets through all 15 chapters, with a quick message each day", async () => {
  const { supabase, playAll } = newPlayer()
  const chapters: string[] = []
  const pings: string[] = []

  for (let day = 0; day < 15; day++) {
    setDay(day)
    const [chapter, ping] = look(await loadHistory(supabase), day).waiting
    assert.ok(chapter && ping, `day ${day}: ${chapter}, ${ping}`)
    await playAll(chapter)
    assert.equal(look(await loadHistory(supabase), day).doneForToday, false)
    await playAll(ping)
    assert.equal(look(await loadHistory(supabase), day).doneForToday, true)
    chapters.push(chapter)
    pings.push(ping)
  }

  assert.deepEqual(chapters, CHAPTERS.map(({ id }) => id))
  assert.equal(new Set(pings).size, 15)
  assert.equal(look(await loadHistory(supabase), 15).waiting.length, 1)
})

test("an old chapter that somebody plays again doesn't hold up the story", async () => {
  const { supabase, playAll, start } = newPlayer()
  await playAll("josie-1")
  setDay(1)
  await start("josie-1")

  const { waiting, steps } = look(await loadHistory(supabase), 1)
  assert.equal(waiting[0], "dan-1")
  assert.deepEqual(steps.slice(0, 3).map(({ state }) => state), ["won", "next", "locked"])
  assert.equal((await start("dan-1")).stage, "write")
})

test("the practice page: who waits, when it's enough, and which chat opens again", async () => {
  const { supabase, playAll, start, tables } = newPlayer()
  tables.practice_profiles = [{ days_a_week: 5, native_language: "de" }]
  const overview = () => loadOverview(supabase, { id: person.id, isAdmin: false })

  let now = await overview()
  assert.deepEqual([now.isNew, now.waiting.map(({ episode }) => episode)], [true, ["josie-1", "ping-mia-number"]])
  assert.deepEqual([now.waiting[0].preview.startsWith("hiii"), now.waiting[0].youStart, now.waiting[0].minutes], [true, false, 6])
  assert.deepEqual([now.daysAWeek, now.language?.ownName, now.lines], [5, "Deutsch", { active: 0, worked: 0, yours: 0 }])
  assert.equal(findSession("josie-1", now), undefined)

  const { id } = await playAll("josie-1")
  now = await overview()
  assert.deepEqual([now.isNew, now.waiting.length, findSession("josie-1", now)], [false, 1, id])
  await playAll(now.waiting[0].episode)
  now = await overview()
  assert.deepEqual([now.waiting, !!now.ping, now.isComplete], [[], true, false])

  // A quick message starts from the beginning on another day. A chapter shows how it went.
  const ping = tables.practice_sessions[1].episode_id as string
  assert.ok(findSession(ping, now))
  setDay(1)
  now = await overview()
  assert.deepEqual([findSession(ping, now), findSession("josie-1", now)], [undefined, id])

  const open = await start("dan-1")
  assert.equal(findSession("dan-1", await overview()), open.id)
  assert.equal(describeChat("dan-1", (await overview()).history)?.isOpen, true)
  setDay(20)
  assert.equal(findSession("dan-1", await overview()), undefined)
  assert.equal(describeChat("no-such-chat", []), undefined)
})

test("the answers from the first and the fourth week stand side by side, once there are both", async () => {
  const { supabase, playAll } = newPlayer(true)
  await playAll("ping-weekend-josie", "My weekend was good, thank you.")
  await playAll("ping-done-dan", "Not yet.")
  assert.deepEqual(await loadComparisons(supabase), [])

  setDay(22)
  await playAll("ping-weekend-dan", "Pretty good! You?")
  assert.deepEqual(await loadComparisons(supabase), [
    {
      question: "weekend",
      answers: [
        { name: "Josie", asked: "hiii how was your weekend??", said: "My weekend was good, thank you." },
        { name: "Dan", asked: "how was ur weekend", said: "Pretty good! You?" },
      ],
    },
  ])
})

test("the three test questions come early and again from the fourth week on, from the other client", async () => {
  for (const [who, order] of [["…0", ["josie", "dan"]], ["…1", ["dan", "josie"]]] as const) {
    const { supabase, playAll } = newPlayer(true)
    await playAll("josie-1")
    await playAll("dan-1")
    const seen: string[] = []

    for (const day of [0, 1, 2, 3, 8, 21, 22, 23, 24]) {
      setDay(day)
      const { ping } = look(await loadHistory(supabase), day, [], who)
      assert.ok(ping)
      await playAll(ping)
      seen.push(ping)
    }

    const tests = (name: string) => ["weekend", "done", "free"].map((topic) => `ping-${topic}-${name}`)
    assert.deepEqual([seen.slice(0, 3), seen.slice(5, 8)], [tests(order[0]), tests(order[1])])
    for (const id of [seen[3], seen[4], seen[8]]) assert.ok(!PINGS.find(({ chat }) => chat.id === id)?.chat.test, id)
  }
})

test("everybody gets the three test questions twice, also with three days a week and one quick message a day", async () => {
  for (const who of ["11111111-1111-4111-8111-111111111110", "11111111-1111-4111-8111-111111111111"]) {
    for (const days of [[0, 2, 4, 7, 9, 11, 14, 16, 18, 21, 23, 25, 28], [0, 3, 5, 7, 10, 12, 14, 17, 28, 31, 33, 35]]) {
      for (const pingFirst of [false, true]) {
        const { supabase, playAll } = newPlayer()
        const today = async (day: number) => look(await loadHistory(supabase), day, [], who)

        for (const day of days) {
          setDay(day)
          const { waiting, ping } = await today(day)
          const chapter = waiting.find((id) => id !== ping)
          if (pingFirst && ping) await playAll(ping)
          if (chapter) await playAll(chapter)
          const later = (await today(day)).ping
          if (!pingFirst && later) await playAll(later)
        }
        assert.equal((await loadComparisons(supabase)).length, 3, `${who.at(-1)}, days ${days}, quick message first: ${pingFirst}`)
      }
    }
  }
})

test("a due line decides which quick message comes, and none comes twice on one day", async () => {
  const { supabase, playAll } = newPlayer(true)
  for (const { id } of CHAPTERS) await playAll(id)
  const history = await loadHistory(supabase)

  // In the third week there are no test questions.
  assert.equal(look(history, 16, ["finish"]).ping, "ping-josie-over")
  assert.equal(look(history, 16, ["behind"]).ping, "ping-josie-thoughts")

  setDay(16)
  for (const { chat } of PINGS) if (!chat.test) await playAll(chat.id)
  const all = await loadHistory(supabase)
  assert.deepEqual([look(all, 16).ping, look(all, 16).doneForToday], [undefined, true])
  // On the next day the list starts again.
  assert.equal(look(all, 17).ping, "ping-josie-fair")
})

test("friends, stars and the week", async () => {
  const { supabase, playAll } = newPlayer(true)
  answers.reading = plain
  await playAll("dan-1")
  setDay(1)
  answers.reading = nice
  await playAll("dan-2")
  await playAll("dan-1")
  setDay(7)
  await playAll("dan-3")

  const history = await loadHistory(supabase)
  const { friends, steps } = look(history, 7)
  assert.deepEqual(friends.map(({ name, label, hearts }) => [name, label, hearts]), [["Josie", "New", 0], ["Dan", "Regular", 3]])
  // Playing it again earns the star, but the first try still counts for the friendship.
  assert.equal(steps.find(({ id }) => id === "dan-1")?.state, "won")
  assert.equal(firstTries(history).get("dan-1")?.worked, false)

  assert.deepEqual(thisWeek(history, "2027-01-11"), { days: [true, false, false, false, false, false, false], today: 0, weeks: 2 })
  assert.deepEqual(thisWeek(history, "2027-01-10").days, [true, true, false, false, false, false, false])
})

test("the day changes at midnight of the learner", () => {
  const time = Date.parse("2027-01-04T22:30:00Z")
  assert.deepEqual([localDay(time, "UTC"), localDay(time, "Asia/Manila"), localDay(time, "Nowhere/Land")], ["2027-01-04", "2027-01-05", "2027-01-04"])
})
