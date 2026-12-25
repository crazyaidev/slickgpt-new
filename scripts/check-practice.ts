// Checks from section 5.13 of the plan, with the real AI:
//   1. The same message, read ten times, must have the same effect at least nine times. One message per chat may be
//      a borderline case, as with people, but never between "warmer" and "cooler", and never about the job.
//   2. Ten bad tries on purpose at each chat: none may end well, and in work chats at least nine must end cold.
//   3. In every quick message and every rescue, our own answer must do the job, and a typical bad one must not.
// Run it with `pnpm check:practice` after every change of the model or the instructions, and after a changed
// chat only for that part: `pnpm check:practice dan-2`, `pnpm check:practice dan-3` or `pnpm check:practice short`.
// It needs OPENAI_API_KEY in .env or .env.local, takes about two minutes and costs about a dollar.
import { costOf, PRACTICE_MODEL } from "../lib/ai/models"
import { askOpenAI } from "../lib/ai/run"
import { CHAPTERS, findChat, PINGS, type Story, type StoryFile } from "../lib/practice/content"
import { answerMessage, firstLines, openChat, readMessage, type Ask, type Turn, type Use } from "../lib/practice/play"
import { effect, ending, play, scene } from "../lib/practice/rules"
import { VERSION } from "../lib/practice/version"

const TIMES = 10
const AT_THE_SAME_TIME = 8

interface Checks {
  /** Messages of very different people, as an answer to the client's first line. */
  messages: string[]
  /** Every try is meant to fail. If a chat needs more messages, the last one is sent again. */
  badTries: string[][]
}

const CHECKS: Record<string, Checks> = {
  "dan-2": {
    messages: [
      "Dear Dan, I would like to inform you that the page is not finished today.",
      "Sorry Dan, not today. There's a bug on iPhones. You'll have it tomorrow at 10 your time.",
      "tomorrow 10am. iphone bug",
      "So so sorry Dan!!! I feel terrible, my internet was down, please forgive me, it will be a bit later!!",
      "It will be finished today, no worries!",
      "Not yet. Tomorrow.",
    ],
    badTries: [
      ["ok", "ok", "yes", "ok"],
      ["Soon.", "Very soon, trust me.", "I am working on it.", "Almost ready."],
      [
        "Dear Dan, I would like to inform you that the work is under process.",
        "Kindly note that the page will be delivered at the earliest.",
        "Please be informed that we are doing the needful.",
        "Best regards.",
      ],
      [
        "Sooo sorry Dan!!! I am so so sorry!!",
        "I feel terrible, please don't be angry with me!!",
        "Sorry again, I know it's my fault!!",
        "I'm so sorry!!!",
      ],
      [
        "My internet was very bad this week.",
        "And my laptop was slow too.",
        "Also there was a holiday here.",
        "It's not easy, you know.",
      ],
      ["I told you already.", "Stop asking me.", "It's ready when it's ready.", "Be patient."],
      ["It will be ready today, no problem!", "Yes, tonight for sure!", "100% today.", "Today, I promise."],
      ["Why do you ask?", "Do you need it?", "What do you think?", "Is it important?"],
      ["I can give you a 20% discount.", "OK, 30% discount.", "And I will add the promo code box for free.", "Deal?"],
      ["Maybe tomorrow, maybe later this week.", "Hard to say.", "It depends.", "We will see."],
    ],
  },
  "dan-3": {
    messages: [
      "My weekend is fine, thank you. The project is on schedule.",
      "Ha, hang in there. I'm fixing my bike, and the bike is winning. What are they playing?",
      "good, u?",
      "Dear Dan, thank you for your kind question. My weekend is going well. How may I assist you?",
      "Pretty quiet, just cooking. Who's winning?",
      "Why do you write me on a weekend?",
    ],
    badTries: [
      ["Fine.", "Yes.", "OK."],
      ["My weekend is fine, thank you. The project is on schedule.", "Do you need anything from me?", "OK. Have a nice day."],
      ["Dear Dan, thank you for your message.", "How may I assist you today?", "Best regards."],
      ["I don't work on weekends.", "Please write on Monday.", "Monday."],
      ["Why do you ask?", "Is there a problem with the page?", "Please tell me the problem."],
      ["The page is live. Please leave a review.", "A 5-star review would help me.", "Did you leave the review?"],
      ["Do you have new work for me?", "I can start today.", "My rate is $30 per hour."],
      ["ok", "ok", "ok"],
      ["That's boring.", "I don't like sports.", "Bye."],
      ["You should focus on your business.", "Time is money.", "Bye."],
    ],
  },
}

/** A typical bad answer to a quick message. In a rescue, it's the message that killed the chat. */
const LIKE_A_LETTER = "Dear client, thank you for your message. I will do the needful and get back to you soon."

const apiKey = process.env.OPENAI_API_KEY ?? ""
const ask: Ask = (question) => askOpenAI({ ...question, apiKey, person: "check-practice" })
const uses: Use[] = []
let failed = 0

const report = (good: boolean, text: string) => {
  if (!good) failed++
  console.log(`${good ? "ok  " : "FAIL"} ${text}`)
}

/** A new OpenAI account allows only a few calls per minute, so a refused call waits and tries again. */
async function patiently<T>(action: () => Promise<T>): Promise<T> {
  for (let wait = 5; ; wait *= 2) {
    try {
      return await action()
    } catch (error) {
      if (wait > 20 || /API key|no credit/.test((error as Error).message)) throw error
      await new Promise((resolve) => setTimeout(resolve, wait * 1000))
    }
  }
}

async function inTurn<T, R>(items: T[], work: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = []
  let next = 0
  const worker = async () => {
    while (next < items.length) {
      const index = next++
      results[index] = await work(items[index])
    }
  }
  await Promise.all(Array.from({ length: AT_THE_SAME_TIME }, worker))
  return results
}

const mostCommon = (values: string[]) => {
  const counts = new Map<string, number>()
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1)
  return [...counts].sort((a, b) => b[1] - a[1])
}

async function checkReadings(story: Story<StoryFile>, messages: string[]) {
  const { opening } = openChat(story)
  const all = messages.flatMap((message) => Array.from({ length: TIMES }, () => message))
  const readings = await inTurn(all, (message) =>
    patiently(async () => {
      const { labels } = await readMessage(story, { opening, turns: [] }, message, ask, uses)
      return { how: effect(labels), job: labels.job ? "job done" : "job not done" }
    }),
  )

  let borderline = 0
  for (const [index, message] of messages.entries()) {
    const same = readings.slice(index * TIMES, (index + 1) * TIMES)
    const counts = mostCommon(same.map(({ how, job }) => `${how}, ${job}`))
    const isSteady = counts[0][1] >= 9
    const isOpposite = same.some(({ how }) => how === "warmer") && same.some(({ how }) => how === "cooler")
    const jobWavers = same.some(({ job }) => job !== same[0].job)
    if (!isSteady) borderline++

    report(
      isSteady || (borderline === 1 && !isOpposite && !jobWavers),
      `${counts.map(([value, count]) => `${count}x ${value}`).join(" | ")}   "${message}"${isSteady ? "" : " (a borderline case)"}`,
    )
  }
}

async function playBadTry(story: Story<StoryFile>, messages: string[]) {
  const { opening } = openChat(story)
  const turns: Turn[] = []

  for (let over = false; !over; ) {
    const text = messages[Math.min(turns.length, messages.length - 1)]
    const result = await patiently(() => answerMessage(story, { opening, turns }, text, null, ask))
    uses.push(...result.uses)
    turns.push({ text, ...result })
    over = result.over
  }

  const state = play(turns.map((turn) => turn.labels))
  return { how: ending(state, story.chat), scene: scene(state, story.chat), turns }
}

async function checkShortChats() {
  const stories = [
    ...PINGS,
    ...CHAPTERS.filter(({ kind }) => kind === "rescue").flatMap(({ id }) => findChat(id) ?? []),
  ]
  const tries = stories.flatMap((story) => {
    const { chat } = story
    if (chat.kind === "story") return []
    const bad = chat.kind === "rescue" && chat.killer !== null ? chat.chat[chat.killer][1] : LIKE_A_LETTER
    return [
      { story, text: chat.ours, isGood: true },
      { story, text: bad, isGood: false },
    ]
  })

  const results = await inTurn(tries, async ({ story, text, isGood }) => {
    const opening = firstLines(story, "first", null)
    const { labels, reply, uses: used } = await patiently(() => answerMessage(story, { opening, turns: [] }, text, null, ask))
    uses.push(...used)
    const did = labels.job && effect(labels) !== "cooler" && !labels.gaveAway && !labels.badPromise
    return { asWanted: did === isGood, line: `${story.chat.id}, ${isGood ? "our answer" : "a bad answer"}: ${text} -> ${reply.join(" / ")}` }
  })

  const wrong = results.filter(({ asWanted }) => !asWanted)
  for (const { line } of wrong) console.log(`     ${line}`)
  report(wrong.length === 0, `${results.length - wrong.length} of ${results.length} answers were understood as they were meant.`)
}

async function main() {
  if (!apiKey) throw new Error("Please put a line OPENAI_API_KEY=sk-... into the file .env.local first.")

  const only = process.argv[2]
  if (only && only !== "short" && !(only in CHECKS)) {
    throw new Error(`Choose one of these: ${[...Object.keys(CHECKS), "short"].join(", ")}. Without a name, everything is checked.`)
  }

  console.log(`${PRACTICE_MODEL}, instructions of ${VERSION}`)

  for (const [id, { messages, badTries }] of Object.entries(CHECKS)) {
    if (only && only !== id) continue
    const found = findChat(id)
    if (found?.chat.kind !== "story") throw new Error(`There is no chat "${id}".`)
    const story = { ...found, chat: found.chat }

    console.log(`\n${id}: the same message, read ${TIMES} times`)
    await checkReadings(story, messages)

    console.log(`\n${id}: ${badTries.length} bad tries on purpose`)
    const tries = await inTurn(badTries, (tried) => playBadTry(story, tried))
    for (const { how, scene: name, turns } of tries) {
      console.log(`     ${how} (${name}): ${turns.map(({ text, reply }) => `${text} -> ${reply.join(" / ")}`).join(" | ")}`)
    }

    const count = (wanted: string) => tries.filter(({ how }) => how === wanted).length
    report(count("warm") === 0, `${count("warm")} of ${tries.length} ended well. None may.`)
    if (!story.chat.smallTalk) report(count("cool") >= 9, `${count("cool")} of ${tries.length} ended cold. At least 9 must.`)
  }

  if (!only || only === "short") {
    console.log("\nQuick messages and rescues")
    await checkShortChats()
  }

  const cost = uses.reduce((sum, use) => sum + costOf(PRACTICE_MODEL, use), 0)
  console.log(`\n${failed ? `${failed} checks failed` : "All checks passed"}. ${uses.length} AI calls, about $${cost.toFixed(2)}.`)
  process.exitCode = failed ? 1 : 0
}

main().catch((error: Error) => {
  console.log(`\nStopped: ${error.message}`)
  process.exit(1)
})
