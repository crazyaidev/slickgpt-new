import "./with-accounts"

import assert from "node:assert/strict"
import { afterEach, mock, test } from "node:test"

import { describeForUsers, highestCost, Refusal, reserve } from "../lib/ai/allowance"

const person = { id: "11111111-1111-4111-8111-111111111111", allowanceCents: 200, timeZone: "UTC" }
const question = {
  model: "gpt-6-luna",
  instructions: "Be brief.",
  turns: [{ role: "user" as const, content: "Hi" }],
}

const realFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = realFetch
})

/** Stands in for the database and for OpenAI. Returns what the database was told. */
const standIn = ({ fits = true, used = 0, openAI }: { fits?: boolean; used?: number; openAI?: () => Response }) => {
  const calls: Array<Record<string, unknown>> = []
  globalThis.fetch = async (input, init) => {
    const url = String(input)
    const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {}
    if (url.startsWith("https://api.openai.com")) return openAI?.() ?? Response.error()
    if (url.includes("/rpc/ai_reserve")) return calls.push(body), Response.json(fits ? "call-1" : null)
    if (url.includes("/rpc/ai_settle")) return calls.push(body), new Response(null, { status: 204 })
    if (url.includes("/ai_usage")) return Response.json([{ micros: used }])
    throw new Error(`Not expected: ${url}`)
  }
  return calls
}

const usage = { input_tokens: 1_000, input_tokens_details: { cached_tokens: 0, cache_write_tokens: 0 }, output_tokens: 200 }
const answer = (output: object[]) =>
  new Response(
    [
      { type: "response.output_text.delta", delta: "Hello" },
      ...output.map((item) => ({ type: "response.output_item.done", item })),
      { type: "response.completed", response: { status: "completed", usage } },
    ]
      .map((event) => `data: ${JSON.stringify(event)}\n\n`)
      .join(""),
  )

test("the most a question can cost: a full answer, and all searches with their pages", () => {
  const plain = highestCost(question)
  assert.ok(plain >= 4_000 && plain < 4_100, `8,000 tokens at 50 cents per million, but it was ${plain}`)

  const searches = highestCost({ ...question, webSearch: true }) - plain
  assert.ok(Math.abs(searches - 46_000) <= 1, `3 searches and 128,000 tokens, but it was ${searches}`)
})

test("every byte can be a token, as in 1,2,3, so nobody gets past the limit with such texts", () => {
  const numbers = { ...question, turns: [{ role: "user" as const, content: "1,2,3,4,5,".repeat(20_000) }] }
  // Stored for reuse, which is the most a token can cost here: 12.5 cents per million.
  assert.ok(highestCost(numbers) - highestCost(question) >= 200_000 * 0.125 - 1)
})

test("reserves the most it can cost, then counts what it really cost", async () => {
  const calls = standIn({ openAI: () => answer([{ type: "web_search_call", action: { type: "search", sources: [] } }]) })
  const { text } = await (await reserve(person, "chat", { ...question, webSearch: true })).ask()

  assert.equal(text, "Hello")
  assert.deepEqual(calls, [
    { p_user: person.id, p_micros: highestCost({ ...question, webSearch: true }), p_purpose: "chat" },
    // 1,000 tokens in, 200 out, and one search.
    { p_call: "call-1", p_cost: 100 + 100 + 10_000 },
  ])
})

test("a refusal by OpenAI costs nothing, and people don't get to read it", async () => {
  const calls = standIn({ openAI: () => Response.json({ error: { message: "Your key sk-123 is wrong." } }, { status: 401 }) })
  const call = await reserve(person, "chat", question)
  const log = mock.method(console, "error", () => {})

  await assert.rejects(call.ask(), (error) => !/key/.test(describeForUsers(error)))
  assert.equal(log.mock.callCount(), 1, "the owner finds the reason in the log")
  log.mock.restore()
  assert.deepEqual(calls[1], { p_call: "call-1", p_cost: 0 })
})

test("if the line breaks in the middle, the reservation stays, because nobody knows the cost", async () => {
  const broken = () =>
    new Response(
      new ReadableStream({
        start(controller) {
          controller.enqueue(new TextEncoder().encode('data: {"type":"response.output_text.delta","delta":"Hel"}\n\n'))
          setTimeout(() => controller.error(new TypeError("terminated")), 5)
        },
      }),
    )
  const calls = standIn({ openAI: broken })

  await assert.rejects((await reserve(person, "chat", question)).ask())
  assert.equal(calls.length, 1)
})

test("says what an answer could cost and what is left", async () => {
  const ask = (used: number) => {
    standIn({ fits: false, used })
    return reserve(person, "chat", { ...question, webSearch: true })
  }

  await assert.rejects(ask(1_970_000), /up to 6 cents, and you have 3 cents left this month/)
  await assert.rejects(ask(1_995_000), /less than 1 cent left/)
  await assert.rejects(ask(2_000_000), /nothing left/)
})

test("a chat that would cost double is refused before anything is reserved", async () => {
  const calls = standIn({})
  const long = { ...question, turns: [{ role: "user" as const, content: "a".repeat(280_000) }] }

  await assert.rejects(reserve(person, "chat", long), (error) => error instanceof Refusal && error.status === 413)
  await assert.rejects(reserve(person, "documents", long), /3 oldest documents/)
  assert.equal(calls.length, 0)
})
