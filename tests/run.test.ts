import assert from "node:assert/strict"
import { afterEach, test } from "node:test"

import { askOpenAI, buildRequest, LONGEST_SILENCE_MS, type Question } from "../lib/ai/run"

const question: Question = {
  apiKey: "sk-test",
  model: "gpt-6-luna",
  instructions: "Be brief.",
  turns: [
    { role: "user", content: "Hi" },
    { role: "assistant", content: "Hello!" },
    { role: "user", content: "How are you?" },
    { role: "assistant", content: "" },
  ],
}

const realFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = realFetch
})

const answerWith = (body: BodyInit | null, status = 200) => {
  const calls: Array<{ url: string; init: RequestInit }> = []
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), init: init ?? {} })
    return new Response(body, { status })
  }
  return calls
}

const event = (value: object) => `data: ${JSON.stringify(value)}\n\n`

test("a normal chat: no search, no thinking, nothing stored, and no empty bubble", () => {
  const request = buildRequest(question)

  assert.deepEqual(request.input, question.turns.slice(0, 3))
  assert.equal(request.instructions, "Be brief.")
  assert.deepEqual(request.reasoning, { effort: "none" })
  assert.equal(request.store, false)
  assert.equal(request.max_output_tokens, 8_000)
  assert.ok(!("tools" in request) && !("messages" in request))
})

test("a chat with web search gets the search tool, whatever the model", () => {
  for (const model of ["gpt-6-luna", "gpt-6.1-terra", "gpt-6.2-sol", "gpt-4o"]) {
    const request = buildRequest({ ...question, model, webSearch: true })

    assert.deepEqual(request.tools, [{ type: "web_search" }])
    assert.deepEqual(request.include, ["web_search_call.action.sources"])
    assert.deepEqual(request.reasoning, { effort: "low" })
  }
})

test("a form, and a code for the person who asks", () => {
  const form = { name: "reading", schema: { type: "object" } }
  const request = buildRequest({ ...question, form, person: "code-of-ana", maxOutputTokens: 300 })

  assert.deepEqual(request.text, {
    format: { type: "json_schema", strict: true, name: "reading", schema: { type: "object" } },
  })
  assert.equal(request.safety_identifier, "code-of-ana")
  assert.equal(request.max_output_tokens, 300)
})

test("Sol never gets the thinking level it refuses, and old names are replaced", () => {
  assert.deepEqual(buildRequest({ ...question, model: "gpt-6.2-sol" }).reasoning, { effort: "low" })
  assert.equal(buildRequest({ ...question, model: "gpt-4o-mini" }).model, "gpt-6-luna")
})

test("the question goes to the Responses API with the person's key", async () => {
  const calls = answerWith(
    event({ type: "response.output_text.delta", delta: "Fine!" }) + event({ type: "response.completed" }),
  )
  const answer = await askOpenAI(question)

  assert.equal(answer.text, "Fine!")
  assert.equal(calls[0].url, "https://api.openai.com/v1/responses")
  assert.equal(new Headers(calls[0].init.headers).get("authorization"), "Bearer sk-test")
})

test("errors say what to do", async () => {
  const cases: Array<[number, string, RegExp]> = [
    [401, JSON.stringify({ error: { message: "Incorrect API key provided: sk-te**st" } }), /check it in Settings/],
    [429, JSON.stringify({ error: { code: "insufficient_quota", message: "quota" } }), /no credit left/],
    [429, JSON.stringify({ error: { code: "rate_limit_exceeded", message: "slow down" } }), /Wait a minute/],
    [404, JSON.stringify({ error: { message: "The model does not exist" } }), /The model does not exist/],
    [502, "<html>Bad gateway</html>", /error 502/],
  ]

  for (const [status, body, expected] of cases) {
    answerWith(body, status)
    await assert.rejects(askOpenAI(question), expected)
  }
})

test("a lost connection is explained", async () => {
  globalThis.fetch = async () => {
    throw new TypeError("Failed to fetch")
  }
  await assert.rejects(askOpenAI(question), /connection to OpenAI was lost/)
})

test("a connection that died unnoticed ends after a while, but slow answers don't", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] })
  let stream: ReadableStreamDefaultController<Uint8Array> | undefined
  const received: string[] = []

  // Like a real one: it never ends by itself, but it can be aborted.
  globalThis.fetch = async (_url, init) => {
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        stream = controller
        init?.signal?.addEventListener("abort", () => controller.error(init.signal?.reason))
      },
    })
    return new Response(body)
  }

  const letSomeTimePass = async (ms: number) => {
    t.mock.timers.tick(ms)
    await new Promise((resolve) => setImmediate(resolve))
  }
  const result = askOpenAI({ ...question, onText: (text) => received.push(text) }).then(
    () => "answered",
    (error: Error) => error.message,
  )

  await letSomeTimePass(0)
  for (const delta of ["One", " two", " three"]) {
    await letSomeTimePass(LONGEST_SILENCE_MS - 1)
    stream?.enqueue(new TextEncoder().encode(event({ type: "response.output_text.delta", delta })))
    await letSomeTimePass(0)
  }

  assert.equal(received.join(""), "One two three")
  await letSomeTimePass(LONGEST_SILENCE_MS)
  assert.match(await result, /connection to OpenAI was lost/)
})

test("an empty answer is an error, not an empty bubble", async () => {
  answerWith(event({ type: "response.incomplete" }))
  await assert.rejects(askOpenAI(question), /came back empty/)
})
