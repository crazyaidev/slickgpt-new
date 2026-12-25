import assert from "node:assert/strict"
import { afterEach, test } from "node:test"

import { askOpenAI } from "../lib/ai/run"
import { CHAPTERS, findChat, findSwap, PHRASES, PINGS, type ChatFile, type Story, type StoryFile } from "../lib/practice/content"
import { answerMessage, firstLines, makeFlip, makeLine, openChat, sumUp, withOpening, type Ask, type Turn } from "../lib/practice/play"
import {
  effect,
  ending,
  inbox,
  merge,
  newLine,
  nextOpening,
  play,
  practised,
  relationship,
  scene,
  standing,
  timeForHunch,
  worked,
  type Chat,
  type Labels,
  type Reading,
} from "../lib/practice/rules"

const labels = (changes: Partial<Labels> = {}): Labels => ({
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
  sure: true,
  ...changes,
})
const warmer = { feels: "warmer", tone: "warm", interest: true } as const
const cooler = { feels: "cooler" } as const
const work: Chat = { budget: { atLeast: 2, atMost: 4 } }
const smallTalk: Chat = { smallTalk: true, budget: { atLeast: 2, atMost: 3 } }

// ---------------------------------------------------------------- Rules

test("what one message does to the client", () => {
  assert.equal(effect(labels()), "same")
  assert.equal(effect(labels(warmer)), "warmer")
  assert.equal(effect(labels({ ...cooler, tone: "too_formal", clear: "no" })), "cooler")
  // The wrong tone and no answer: whatever the AI feels, this is cooler.
  for (const feels of [{}, warmer]) assert.equal(effect(labels({ ...feels, tone: "too_formal", clear: "no" })), "cooler")
  assert.equal(effect(labels({ ...warmer, answered: "partly" })), "warmer")

  // Nobody gets warmer without an answer, or from a message in the wrong tone.
  for (const wrong of [{ answered: "no" }, { clear: "no" }, { clear: "confusing" }, { tone: "blunt" }, { tone: "gushing" }] as const) {
    assert.equal(effect(labels({ ...warmer, ...wrong })), "same")
  }
})

test("doubt never costs the learner anything", () => {
  const read = (changes: Partial<Reading>): Reading => labels(changes)

  assert.equal(effect(merge(read({}), read(cooler))), "same")
  assert.equal(merge(read({ tone: "warm" }), read({ tone: "plain" })).sure, true)

  const merged = merge(read({ gaveAway: true, badPromise: true }), read({ job: true, serious: true }))
  assert.deepEqual(
    [merged.job, merged.serious, merged.gaveAway, merged.badPromise],
    [true, true, false, false],
  )
})

test('the "eta?" chat, exactly as in the plan', () => {
  const formal = labels({ ...cooler, answered: "partly", clear: "no", tone: "too_formal" })
  const answer = labels({ job: true })
  const luck = labels({ ...warmer, answered: "nothing_asked", job: true })

  assert.equal(timeForHunch(play([formal]), work, 1), false)
  assert.equal(timeForHunch(play([formal, answer]), work, 2), true)
  assert.equal(scene(play([formal, answer, luck]), work), "fine")
  assert.equal(worked(play([formal, answer, luck]), work, 0), true)
  assert.equal(worked(play([formal, answer, luck]), work, 3), false)

  // After going back to the first line.
  assert.equal(timeForHunch(play([answer]), work, 1), true)
  assert.equal(scene(play([answer, luck]), work), "warm")
})

test("the weekend chat, exactly as in the plan", () => {
  const report = labels({ clear: "not_needed" })
  const nice = labels({ ...warmer, clear: "not_needed", job: true })

  assert.equal(scene(play([report, report, report]), smallTalk), "fine")
  assert.equal(scene(play([nice, nice]), smallTalk), "warm")
})

test("how a chat can end badly, and what free work is worth", () => {
  const vague = labels({ ...cooler, answered: "partly", clear: "no" })
  const rude = labels({ ...cooler, tone: "blunt", job: true })
  const gift = play([labels({ job: true, gaveAway: true }), labels({ ...warmer, job: true, gaveAway: true })])

  assert.equal(scene(play([vague, vague, vague, vague]), work), "cool")
  assert.equal(play([vague, vague]).needsHelp, true)
  assert.equal(scene(play([labels({ badPromise: true }), labels({ badPromise: true })]), work), "promised")
  assert.equal(ending(play([labels({ badPromise: true }), labels({ job: true })]), work), "fine")
  assert.equal(scene(play([rude, rude]), work), "rude")
  assert.equal(scene(play([rude, rude]), smallTalk), "rude")
  assert.equal(scene(gift, work), "gave")
  assert.equal(worked(gift, work, 0), false)
  assert.equal(scene(play([labels({ serious: true })]), work), "serious")
})

test("how the client starts the next chat", () => {
  assert.equal(nextOpening(), "first")
  assert.equal(nextOpening({ ending: "warm", gaveAway: true }), "gave")
  assert.equal(nextOpening({ ending: "cool", gaveAway: true }), "cool")
  assert.equal(nextOpening({ ending: "fine", gaveAway: false }), "fine")
})

test("one rude message is forgiven, unless it's the only one", () => {
  const rude = labels({ ...cooler, tone: "blunt", job: true })
  const ping: Chat = { budget: { atLeast: 1, atMost: 1 } }

  assert.equal(scene(play([rude]), ping), "rude")
  assert.equal(scene(play([labels({ job: true })]), ping), "fine")
  assert.equal(scene(play([rude, labels({ job: true })]), work), "fine")
})

test("where a chat stands: the last message, and the end", () => {
  const vague = labels({ clear: "no" })
  const done = labels({ job: true })
  const ping: Chat = { budget: { atLeast: 1, atMost: 1 } }
  const rescue: Chat = { budget: { atLeast: 2, atMost: 2 } }
  const at = (turns: Labels[], chat: Chat) => {
    const { over, lastNext } = standing(turns, chat)
    return over ? "over" : lastNext ? "one more" : "open"
  }

  assert.deepEqual([at([], work), at([vague], work), at([done], work), at([done, vague], work)], ["open", "open", "one more", "over"])
  assert.deepEqual([at([vague, vague, vague], work), at([vague, vague, vague, vague], work)], ["one more", "over"])
  assert.deepEqual([at([vague], rescue), at([vague, vague], rescue), at([vague], ping)], ["one more", "over", "over"])
  assert.equal(at([labels({ serious: true })], work), "over")
  assert.equal(standing([vague, vague], work).needsHelp, true)
  assert.equal(standing([vague, vague], rescue).needsHelp, false)
})

const DAY = 86_400_000

test("friendship: two wins make a regular, two cold chats in a row make them go quiet for three days", () => {
  const chat = (how: string, day: number) => ({ ending: how === "win" ? "warm" : how, worked: how === "win", at: day * DAY }) as never
  const at = (chats: string[], day = chats.length) => relationship(chats.map((how, index) => chat(how, index)), day * DAY)

  assert.equal(at([]), "New")
  assert.equal(at(["win"]), "Getting to know you")
  assert.equal(at(["win", "fine", "win"]), "Regular")
  // The first chat never counts.
  assert.equal(at(["cool", "cool"]), "Getting to know you")
  assert.equal(at(["fine", "cool", "cool"]), "Gone quiet")
  assert.equal(at(["win", "win", "cool", "cool"], 7), "Regular")
})

test("the inbox: one new chapter a day, and something unfinished comes first", () => {
  const list = [{ id: "a", client: "josie" }, { id: "b", client: "dan" }, { id: "c" }]
  const look = (changes: object) => inbox({ list, done: [], quiet: [], tried: [], today: "2", ping: "p", ...changes })

  assert.deepEqual(look({}), ["a", "p"])
  assert.deepEqual(look({ done: [{ id: "a", day: "1" }] }), ["b", "p"])
  assert.deepEqual(look({ done: [{ id: "a", day: "2" }] }), ["p"])
  assert.deepEqual(look({ open: "b", done: [{ id: "a", day: "1" }] }), ["b", "p"])
  assert.deepEqual(look({ quiet: ["josie"], tried: ["josie"] }), ["b", "p"])
  assert.deepEqual(look({ ping: undefined, done: list.map(({ id }) => ({ id, day: "1" })) }), [])
})

test("a line is yours after it has worked with two clients, a week apart", () => {
  let line = practised(newLine(0), true, "dan", 2 * DAY)
  assert.deepEqual([line.status, line.dueAt / DAY], ["active", 9])
  line = practised(line, true, "josie", 5 * DAY)
  assert.equal(line.status, "active")
  assert.equal(practised(line, true, "dan", 20 * DAY).status, "yours")

  let missed = newLine(0)
  for (let day = 1; day <= 4; day++) missed = practised(missed, false, "dan", day * DAY)
  assert.deepEqual([missed.status, missed.misses], ["parked", 4])
})

// ---------------------------------------------------------------- Stories

const getChat = (id: string): Story => {
  const story = findChat(id)
  assert.ok(story, id)
  return story
}

const getStory = (id: string): Story<StoryFile> => {
  const { chat, client } = getChat(id)
  assert.ok(chat.kind === "story", id)
  return { chat, client }
}

/** Every way a chat can end, by trying every message somebody could write. */
function everyEnding(chat: ChatFile) {
  const moods = [warmer, {}, { ...cooler, tone: "too_formal" }, { ...cooler, tone: "blunt" }, { tone: "blunt" }] as const
  const either = (possible: unknown) => (possible ? [true, false] : [false])
  const moves = moods.flatMap((mood) =>
    [true, false].flatMap((job) =>
      either(chat.gaveAwayIf).flatMap((gaveAway) =>
        either(chat.badPromiseIf).map((badPromise) => labels({ ...mood, job, gaveAway, badPromise })),
      ),
    ),
  )
  const seen = new Set<string>()
  const playOn = (turns: Labels[]) => {
    if (standing(turns, chat).over) return void seen.add(sumUp({ chat } as Story, turns, 0).scene)
    assert.ok(turns.length < chat.budget.atMost, "a chat never gets longer than the story allows")
    for (const move of moves) if (move.job || !turns.at(-1)?.job) playOn([...turns, move])
  }
  playOn([])

  return [...seen].sort()
}

const words = (text: string) => text.split(/\s+/).length
const MOVES = PHRASES.moves.map(({ id }) => id)
const STORIES = CHAPTERS.filter(({ kind }) => kind === "story").map(({ id }) => getStory(id))
const RESCUES = CHAPTERS.filter(({ kind }) => kind === "rescue").map(({ id }) => getChat(id))

test("the game has 15 chapters, 24 quick messages, and two for each of the eight moves", () => {
  assert.deepEqual([CHAPTERS.length, STORIES.length, RESCUES.length, PINGS.length], [15, 8, 6, 24])
  assert.equal(new Set([...CHAPTERS.map(({ id }) => id), ...PINGS.map(({ chat }) => chat.id)]).size, 39)

  const plain = PINGS.filter(({ chat }) => !chat.test).map(({ chat }) => chat.move)
  for (const move of MOVES) assert.ok(plain.filter((one) => one === move).length >= 2, move)
  for (const topic of ["weekend", "done", "free"]) {
    assert.deepEqual(PINGS.filter(({ chat }) => chat.test === topic).map(({ client }) => client.id).sort(), ["dan", "josie"])
  }
  for (const { chat } of PINGS) assert.ok(!chat.after || CHAPTERS.some(({ id }) => id === chat.after), chat.id)
})

for (const { chat, client } of STORIES) {
  test(`${chat.id}: every possible way through has its own ending`, () => {
    const seen = everyEnding(chat)

    assert.deepEqual(seen, Object.keys(chat.flip).sort())
    assert.deepEqual(Object.keys(chat.result).sort(), seen)
    assert.ok(Object.values(chat.flip).every((lines) => lines.some((line) => line.length === 1)))
    assert.ok(chat.hunch.answers.length === 4 && chat.hunch.answers[3].startsWith("Nothing"))
    assert.ok(chat.budget.because && chat.secret.truth)

    // Only the client and the one friend write in the flip.
    const friend = (chat.friend ?? client.tellsTheTruthTo).split(",")[0].split(".")[0]
    const speakers = Object.values(chat.flip).flat().flatMap((line) => (line.length === 2 ? [line[0]] : []))
    assert.deepEqual([...new Set(speakers)].sort(), [client.name, friend].sort())
    for (const opening of ["first", "warm", "fine", "cool", "gave"] as const) assert.ok(chat.openings[opening].length > 0)
  })
}

test("rescues: every ending has a thought, and our own version keeps to the rules", () => {
  for (const { chat, client } of RESCUES) {
    assert.ok(chat.kind === "rescue")
    assert.deepEqual(Object.keys(chat.after).sort(), everyEnding(chat), chat.id)
    assert.ok(words(chat.ours) <= chat.maxWords, `${chat.id}: ${words(chat.ours)} words`)
    assert.deepEqual([...new Set(chat.chat.map(([speaker]) => speaker))].sort(), [client.name, "You"].sort())
    assert.ok(chat.killer === null ? chat.back.length > 0 : chat.chat[chat.killer][0] === "You", chat.id)
  }
})

test("quick messages: every ending has a mood, and hints have a gap to fill", () => {
  for (const { chat, client } of PINGS) {
    for (const how of everyEnding(chat)) assert.ok({ ...client.moods, ...chat.moods }[how as "warm"], `${chat.id} ${how}`)
    assert.ok(chat.thought && chat.ours && words(chat.ours) <= 25, chat.id)
  }
  for (const { chat } of [...STORIES, ...RESCUES, ...PINGS]) {
    assert.ok(MOVES.includes(chat.move), chat.id)
    assert.ok(chat.hints.fullLines.length === 2 && chat.hints.fullLines.every((line) => line.includes("____")), chat.id)
    assert.ok(chat.briefing.job && chat.jobIsDone, chat.id)
  }
})

test("the chair swap uses a message from an earlier chapter", () => {
  const swap = findSwap("swap-late")
  const source = swap?.messages.find(({ mineFrom }) => mineFrom)?.mineFrom
  const place = (id?: string) => CHAPTERS.findIndex((chapter) => chapter.id === id)

  assert.ok(source && place(source) >= 0 && place(source) < place("swap-late"))
})

test("some first lines bring one more fact and another job", () => {
  const { chat } = withOpening(getStory("dan-2"), "gave")

  assert.ok(chat.briefing.facts.at(-1)?.startsWith("Promo code box"))
  assert.ok(chat.briefing.job.includes("isn't free"))
  assert.equal(withOpening(getStory("dan-2"), "warm").chat, getStory("dan-2").chat)
})

for (const id of ["dan-2", "dan-3"]) {
  test(`${id}: every possible way through, exactly as in the plan`, () => {
    const { chat } = getStory(id)
    const moods = [
      warmer,
      {},
      { ...cooler, tone: "too_formal" },
      { ...cooler, tone: "blunt" },
      { tone: "blunt" },
    ] as const
    const either = (possible: unknown) => (possible ? [true, false] : [false])
    const moves = moods.flatMap((mood) =>
      [true, false].flatMap((job) =>
        either(chat.gaveAwayIf).flatMap((gaveAway) =>
          either(chat.badPromiseIf && !job).map((badPromise) => labels({ ...mood, job, gaveAway, badPromise })),
        ),
      ),
    )
    const seen = new Set<string>()

    const playOn = (turns: Labels[]) => {
      const last = turns.length > 1 && timeForHunch(play(turns.slice(0, -1)), chat, turns.length - 1)
      if (last) return void seen.add(scene(play(turns), chat))
      assert.ok(turns.length < chat.budget.atMost, "a chat never gets longer than the story allows")
      for (const move of moves) if (move.job || !turns.at(-1)?.job) playOn([...turns, move])
    }
    playOn([])

    assert.deepEqual([...seen].sort(), Object.keys(chat.flip).sort())
    assert.deepEqual(Object.keys(chat.result).sort(), Object.keys(chat.flip).sort())
    assert.ok(Object.values(chat.flip).every((lines) => lines.some((line) => line.length === 1)))
    assert.ok(chat.hunch.answers.length === 4 && chat.hunch.answers[3].startsWith("Nothing"))
  })
}

test("the browser gets no answers in advance", () => {
  const { chat } = getStory("dan-2")
  const opened = JSON.stringify(openChat(getStory("dan-2")))

  for (const secret of [chat.secret.truth, chat.secret.beforeTheHunch, chat.jobIsDone, chat.hints.aim, "right", "flip"]) {
    assert.ok(!opened.includes(secret), secret)
  }
})

test("the second chat starts with what Dan remembers", () => {
  const remembers = { promise: "tomorrow at 10", detail: "is fixing a bike", opener: "hows the bike" }
  const { opening } = openChat(getStory("dan-3"), { ending: "warm", gaveAway: false, remembers })

  assert.deepEqual(opening, ["hows the bike", "u said 10 and it was 10 👌", "at my kids game now. bored. hows ur weekend"])
})

// ---------------------------------------------------------------- One chat on the server, with a made-up AI

const realFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = realFetch
})

type Filled = object | Error
/** Every form gets the next prepared answer. An Error means that OpenAI doesn't answer. */
const prepare = (answers: Record<string, Filled | Filled[]>) => {
  const asked: Array<{ form: string; input: string }> = []

  globalThis.fetch = async (_url, init) => {
    const request = JSON.parse(String(init?.body))
    const form = request.text.format.name as string
    const prepared = answers[form]
    const answer = Array.isArray(prepared) ? prepared[asked.filter((one) => one.form === form).length] : prepared
    asked.push({ form, input: request.input[0].content })

    if (!answer || answer instanceof Error) return new Response("{}", { status: 500 })
    const events = [
      { type: "response.output_text.delta", delta: JSON.stringify(answer) },
      { type: "response.completed", response: { usage: { input_tokens: 100, output_tokens: 10 } } },
    ]
    return new Response(events.map((event) => `data: ${JSON.stringify(event)}\n\n`).join(""))
  }

  return asked
}

const ask: Ask = (question) => askOpenAI({ ...question, apiKey: "sk-test", person: "somebody" })
const down = new Error("down")
const turn = (text: string, changes: Partial<Labels> = {}): Turn => ({
  text,
  labels: labels({ because: text.split(" ").slice(0, 3).join(" "), ...changes }),
  reply: ["ok"],
})
const eta = { opening: ["eta?"], turns: [] as Turn[] }

test("a normal message: two readings, one answer, and the chat goes on", async () => {
  const asked = prepare({ reading: labels({ clear: "no", answered: "partly" }), reply: { messages: ["so when"] } })
  const result = await answerMessage(getStory("dan-2"), eta, "It's not finished.", null, ask)

  assert.deepEqual(asked.map(({ form }) => form), ["reading", "reading", "reply"])
  assert.deepEqual([result.reply, result.hunchNext, result.over], [["so when"], false, false])
  assert.equal(result.uses.length, 3)
  // The one who answers must not know the secret, or he could give it away.
  assert.ok(asked[0].input.includes("told an investor") && !asked[2].input.includes("investor"))
})

test("when things are settled, Dan drops the hint and the game asks", async () => {
  prepare({ reading: labels({ job: true }), reply: { messages: ["ok cool"] } })
  const result = await answerMessage(getStory("dan-2"), eta, "Tomorrow at 10.", null, ask)

  assert.deepEqual(result.reply, ["ok cool", "got a demo at 2 tmrw btw"])
  assert.equal(result.hunchNext, true)
})

test("the message after that is the last one", async () => {
  prepare({ reading: labels({ ...warmer, job: true }), reply: { messages: ["thx"] } })
  const chat = { ...eta, turns: [turn("Tomorrow at 10.", { job: true })] }
  const result = await answerMessage(getStory("dan-2"), chat, "Good luck!", null, ask)

  assert.deepEqual([result.over, result.hunchNext, result.reply], [true, false, ["thx"]])
})

test("painful news stops the game with two kind, written lines", async () => {
  const asked = prepare({ reading: [labels({ serious: true }), labels()] })
  const result = await answerMessage(getStory("dan-2"), eta, "My father is in hospital.", null, ask)

  assert.deepEqual([result.over, result.reply], [true, ["oh man. im so sorry", "dont worry about work"]])
  assert.equal(asked.length, 2)

  const flip = await makeFlip(getStory("dan-2"), { ...eta, turns: [{ text: "x", ...result }] }, 0, ask)
  assert.deepEqual([flip.scene, flip.tip, flip.rightAnswer], ["serious", null, null])
  assert.equal(asked.length, 2)
})

test("if one reading fails, the other counts alone; if both fail, nothing is saved", async () => {
  prepare({ reading: [down, labels({ ...cooler })], reply: { messages: ["hm"] } })
  const result = await answerMessage(getStory("dan-2"), eta, "Soon.", null, ask)
  assert.deepEqual([result.labels.feels, result.labels.sure, result.readings.length], ["cooler", true, 1])

  prepare({ reading: down })
  await assert.rejects(answerMessage(getStory("dan-2"), eta, "Soon.", null, ask))
})

test("if the AI can't answer, or talks about English, a written line takes its place", async () => {
  for (const reply of [down, { messages: ["your english is great"] }, { messages: ["  "] }]) {
    prepare({ reading: labels({ ...cooler }), reply })
    const result = await answerMessage(getStory("dan-2"), eta, "Soon.", null, ask)
    assert.deepEqual(result.reply, ["hm. ok"])
  }
})

test("in small talk nothing can be given away or promised, whatever the AI says", async () => {
  prepare({ reading: labels({ gaveAway: true, badPromise: true }), reply: { messages: ["lol"] } })
  const { labels: read } = await answerMessage(getStory("dan-3"), eta, "I'll do it for free.", null, ask)

  assert.deepEqual([read.gaveAway, read.badPromise], [false, false])
})

const played = {
  opening: ["eta?"],
  turns: [
    turn("Dear Dan, I would like to inform you that it's late.", { ...cooler, tone: "too_formal" }),
    turn("It’ll be up tomorrow at 10.", { job: true }),
    turn("Good luck with it!", { ...warmer, job: true }),
  ],
}
const nothing = { tip: null, slip: null, remembers: { promise: null, detail: null, opener: null } }
const flipWith = (filled: object) => {
  prepare({ flip: { ...nothing, ...filled } })
  return makeFlip(getStory("dan-2"), played, 0, ask)
}

test("quotes appear exactly as the learner wrote them", async () => {
  const { lines, result, worked: win } = await flipWith({
    quotes: [
      { words: "i would like to INFORM you", says: "thought my dev was quitting" },
      { words: '"It\'ll be up tomorrow…"', says: "" },
    ],
  })

  assert.deepEqual(lines.slice(1, 3), [["Dan", "“I would like to inform you”"], ["Dan", "thought my dev was quitting"]])
  assert.deepEqual(lines.at(-1), ["Dan", "“It’ll be up tomorrow”"])
  assert.deepEqual([result.feelsNow, win], ["OK with it", true])
})

test("a quote the learner never wrote is dropped, and an unfair remark is replaced", async () => {
  const { lines } = await flipWith({
    quotes: [
      { words: "I would like to inform you", says: "his english is terrible lol" },
      { words: "something else entirely", says: "wow" },
    ],
  })
  const text = lines.map((line) => line[1])

  assert.ok(text.includes("thats what i got back"))
  assert.ok(!text.some((line) => /english|something else|wow/.test(line)))
})

test("if the AI fails at the flip, the words that moved Dan are quoted", async () => {
  prepare({ flip: down })
  const { lines, tip } = await makeFlip(getStory("dan-2"), played, 0, ask)

  assert.deepEqual(lines.slice(1, 3), [["Dan", "“Good luck with”"], ["Dan", "thats what i got back"]])
  assert.equal(tip, null)
})

test("a tip that sounds like an AI, says the same or is far too long isn't shown", async () => {
  const quotes = [{ words: "Good luck with it", says: "" }]
  const tipFor = async (better: string, message = 2) =>
    (await flipWith({ quotes, tip: { message, readAs: "late", better } })).tip

  assert.ok(await tipFor("It'll be up tomorrow at 10 your time."))
  assert.equal(await tipFor("Rest assured, it'll be up tomorrow at 10."), null)
  assert.equal(await tipFor("it'll be up tomorrow at 10"), null)
  assert.equal(await tipFor("It will be up tomorrow at 10. ".repeat(6)), null)
  // Nobody could keep a line with more than 600 letters.
  prepare({ flip: { ...nothing, quotes, tip: { message: 1, readAs: "long", better: "The page needs one more day. ".repeat(21) } } })
  const long = { opening: ["eta?"], turns: [turn("I am still working on it. ".repeat(23), { job: true })] }
  assert.equal((await makeFlip(getStory("dan-2"), long, 0, ask)).tip, null)
  assert.equal(await tipFor("It'll be up tomorrow at 10 your time.", 9), null)
})

test("a message is rude only if both readings say so", () => {
  const rude = labels({ tone: "blunt" })
  for (const both of [merge(rude, labels()), merge(labels(), rude)]) assert.deepEqual([both.tone, play([both]).blunt], ["plain", 0])
  assert.equal(play([merge(rude, rude)]).blunt, 1)
})

test("the client may talk about English if the learner has asked about it", async () => {
  const story = getChat("ping-dan-friday")
  const reply = { messages: ["english only for now"] }
  const answer = async (text: string) => {
    prepare({ reading: labels({ job: true }), reply })
    return (await answerMessage(story, { opening: firstLines(story, "first", null), turns: [] }, text, null, ask)).reply
  }

  assert.deepEqual(await answer("Should the page be in English only, or in Spanish too?"), ["english only for now"])
  assert.notDeepEqual(await answer("Does Monday work for you?"), ["english only for now"])
})

test("quotes are cut in the right place, also after a Turkish capital İ", async () => {
  prepare({ flip: { quotes: [{ words: "not today, sorry", says: "" }], tip: null, slip: null, remembers: null } }) // Even the memory may be missing.
  const turns = [{ ...played.turns[0], text: "İyi günler Dan! Not today, sorry. Tomorrow at 10." }, ...played.turns.slice(1)]
  const { lines } = await makeFlip(getStory("dan-2"), { ...played, turns }, 0, ask)
  assert.ok(lines.some(([, line]) => line === "“Not today, sorry”"), JSON.stringify(lines))
})

test("no long dashes in what somebody says in a chat", async () => {
  const flip = await flipWith({
    quotes: [{ words: "Good luck with it", says: "nice — finally" }],
    tip: { message: 2, readAs: "late", better: "It'll be up at 10—good luck!" },
    remembers: { promise: null, detail: "a bike", opener: "hey — hows the bike" },
  })

  assert.deepEqual([flip.lines[2], flip.tip?.better, flip.remembers?.opener], [["Dan", "nice, finally"], "It'll be up at 10, good luck!", "hey, hows the bike"])
})

test("a rescue goes on where the old chat went wrong", async () => {
  const story = getChat("rescue-noted")
  const asked = prepare({ reading: labels({ ...warmer, job: true }), reply: { messages: ["Thank you!"] } })
  const result = await answerMessage(story, { opening: firstLines(story, "first", null), turns: [] }, "Oh no, poor kid!", null, ask)

  assert.deepEqual([result.reply, result.hunchNext, result.over], [["Thank you!"], true, false])
  // The AI must not see the message that is being replaced.
  assert.ok(asked.every(({ input }) => input.includes("total circus") && !input.includes("Noted.")))
})

test("a quick message is over after one answer, and the client doesn't act as if they knew more", async () => {
  const story = getChat("ping-dan-friday")
  const asked = prepare({ reading: labels({ clear: "no" }), reply: { messages: ["ok"] } })
  const result = await answerMessage(story, { opening: firstLines(story, "first", null), turns: [] }, "Hm.", null, ask)

  assert.deepEqual([result.over, result.reply], [true, ["ok"]])
  assert.ok(asked[2].input.includes("still open"))
})

test("if the learner writes first, the AI knows it", async () => {
  const asked = prepare({ reading: labels({ job: true }), reply: { messages: ["it was AMAZING"] } })
  await answerMessage(getChat("ping-josie-fair"), { opening: [], turns: [] }, "Hi Josie, how was the fair?", null, ask)

  assert.ok(asked[0].input.includes("The freelancer writes first"))
})

test("a line to keep gets gaps, and stays as it is if the AI fails or writes something else", async () => {
  const text = "Not today, sorry Dan. You'll have it tomorrow at 10."
  const keep = async (answer: object | Error) => {
    prepare({ keep: answer })
    return makeLine(text, ask)
  }

  assert.deepEqual(await keep({ line: "Not today, sorry ___. You'll have it ______.", fits: "friendly" }), {
    line: "Not today, sorry ____. You'll have it ____.",
    fits: "friendly",
  })
  assert.deepEqual(await keep(down), { line: text, fits: "anyone" })
  assert.deepEqual(await keep({ line: "____ ____", fits: "anyone" }), { line: text, fits: "anyone" })
  assert.deepEqual(await keep({ line: "Something much longer. ".repeat(12), fits: "anyone" }), { line: text, fits: "anyone" })
})
