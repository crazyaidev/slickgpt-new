import assert from "node:assert/strict"
import { afterEach, test } from "node:test"

import { findChat } from "../lib/practice/content"
import { answerMessage, makeFlip, openChat, type Story, type Turn } from "../lib/practice/play"
import {
  effect,
  ending,
  merge,
  nextOpening,
  play,
  scene,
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

// ---------------------------------------------------------------- Stories

const getStory = (id: string): Story => {
  const story = findChat(id)
  assert.ok(story, id)
  return story
}

for (const id of ["dan-2", "dan-3"]) {
  test(`${id}: every possible way through has its own ending`, () => {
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

const caller = { apiKey: "sk-test", person: "somebody" }
const down = new Error("down")
const turn = (text: string, changes: Partial<Labels> = {}): Turn => ({
  text,
  labels: labels({ because: text.split(" ").slice(0, 3).join(" "), ...changes }),
  reply: ["ok"],
})
const eta = { opening: ["eta?"], turns: [] as Turn[] }

test("a normal message: two readings, one answer, and the chat goes on", async () => {
  const asked = prepare({ reading: labels({ clear: "no", answered: "partly" }), reply: { messages: ["so when"] } })
  const result = await answerMessage(getStory("dan-2"), eta, "It's not finished.", null, caller)

  assert.deepEqual(asked.map(({ form }) => form), ["reading", "reading", "reply"])
  assert.deepEqual([result.reply, result.hunchNext, result.over], [["so when"], false, false])
  assert.equal(result.uses.length, 3)
  // The one who answers must not know the secret, or he could give it away.
  assert.ok(asked[0].input.includes("told an investor") && !asked[2].input.includes("investor"))
})

test("when things are settled, Dan drops the hint and the game asks", async () => {
  prepare({ reading: labels({ job: true }), reply: { messages: ["ok cool"] } })
  const result = await answerMessage(getStory("dan-2"), eta, "Tomorrow at 10.", null, caller)

  assert.deepEqual(result.reply, ["ok cool", "got a demo at 2 tmrw btw"])
  assert.equal(result.hunchNext, true)
})

test("the message after that is the last one", async () => {
  prepare({ reading: labels({ ...warmer, job: true }), reply: { messages: ["thx"] } })
  const chat = { ...eta, turns: [turn("Tomorrow at 10.", { job: true })] }
  const result = await answerMessage(getStory("dan-2"), chat, "Good luck!", null, caller)

  assert.deepEqual([result.over, result.hunchNext, result.reply], [true, false, ["thx"]])
})

test("painful news stops the game with two kind, written lines", async () => {
  const asked = prepare({ reading: [labels({ serious: true }), labels()] })
  const result = await answerMessage(getStory("dan-2"), eta, "My father is in hospital.", null, caller)

  assert.deepEqual([result.over, result.reply], [true, ["oh man. im so sorry", "dont worry about work"]])
  assert.equal(asked.length, 2)

  const flip = await makeFlip(getStory("dan-2"), { ...eta, turns: [{ text: "x", ...result }] }, 0, caller)
  assert.deepEqual([flip.scene, flip.tip, flip.rightAnswer], ["serious", null, null])
  assert.equal(asked.length, 2)
})

test("if one reading fails, the other counts alone; if both fail, nothing is saved", async () => {
  prepare({ reading: [down, labels({ ...cooler })], reply: { messages: ["hm"] } })
  const result = await answerMessage(getStory("dan-2"), eta, "Soon.", null, caller)
  assert.deepEqual([result.labels.feels, result.labels.sure, result.readings.length], ["cooler", true, 1])

  prepare({ reading: down })
  await assert.rejects(answerMessage(getStory("dan-2"), eta, "Soon.", null, caller))
})

test("if the AI can't answer, or talks about English, a written line takes its place", async () => {
  for (const reply of [down, { messages: ["your english is great"] }, { messages: ["  "] }]) {
    prepare({ reading: labels({ ...cooler }), reply })
    const result = await answerMessage(getStory("dan-2"), eta, "Soon.", null, caller)
    assert.deepEqual(result.reply, ["hm. ok"])
  }
})

test("in small talk nothing can be given away or promised, whatever the AI says", async () => {
  prepare({ reading: labels({ gaveAway: true, badPromise: true }), reply: { messages: ["lol"] } })
  const { labels: read } = await answerMessage(getStory("dan-3"), eta, "I'll do it for free.", null, caller)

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
  return makeFlip(getStory("dan-2"), played, 0, caller)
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
  const { lines, tip } = await makeFlip(getStory("dan-2"), played, 0, caller)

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
  assert.equal(await tipFor("It'll be up tomorrow at 10 your time.", 9), null)
})
