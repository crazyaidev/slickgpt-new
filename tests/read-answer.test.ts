import assert from "node:assert/strict"
import { test } from "node:test"

import { readAnswer } from "../lib/ai/read-answer"

type Event = { type: string; [key: string]: unknown }

const encode = (text: string) => new TextEncoder().encode(text)

const toStream = (events: Event[], lineEnd = "\n") =>
  encode(
    events
      .map((event) => `event: ${event.type}${lineEnd}data: ${JSON.stringify(event)}${lineEnd}${lineEnd}`)
      .join(""),
  )

const send = (...pieces: Uint8Array[]) =>
  new ReadableStream<Uint8Array>({
    start(controller) {
      for (const piece of pieces) if (piece.length) controller.enqueue(piece)
      controller.close()
    },
  })

const text = (delta: string): Event => ({ type: "response.output_text.delta", item_id: "msg_1", delta })
const link = (url: string, title: string) => ({ type: "url_citation", start_index: 3, end_index: 9, url, title })

const searchAnswer: Event[] = [
  { type: "response.created", response: { status: "in_progress" } },
  { type: "response.output_item.added", item: { type: "web_search_call", status: "in_progress" } },
  {
    type: "response.output_item.done",
    item: {
      type: "web_search_call",
      action: {
        type: "search",
        sources: [
          { type: "url", url: "https://example.com/a" },
          { type: "url", url: "https://example.com/b" },
          { type: "url", url: "https://example.com/a" },
          { type: "api", name: "oai-weather" },
        ],
      },
    },
  },
  { type: "response.output_item.added", item: { type: "message", content: [] } },
  text("Größe: 5 €"),
  text("\n\n- 日本語 👍🏽\n"),
  text('- "quotes" and data: {"type":"error"}'),
  {
    type: "response.output_item.done",
    item: {
      type: "message",
      content: [
        {
          type: "output_text",
          annotations: [link("https://example.com/a", "Page A"), link("https://example.com/a", "Page A again")],
        },
      ],
    },
  },
  { type: "response.completed", response: { status: "completed" } },
]
const fullText = 'Größe: 5 €\n\n- 日本語 👍🏽\n- "quotes" and data: {"type":"error"}'

test("an answer is the same wherever the network cuts it", async () => {
  const bytes = toStream(searchAnswer)

  for (let cut = 0; cut <= bytes.length; cut += 1) {
    let shown = ""
    const answer = await readAnswer(send(bytes.slice(0, cut), bytes.slice(cut)), (piece) => (shown += piece))

    assert.equal(answer.text, fullText, `cut at byte ${cut}`)
    assert.equal(shown, fullText)
    assert.equal(answer.cutOff, false)
    assert.deepEqual(answer.sources, [{ url: "https://example.com/a" }, { url: "https://example.com/b" }])
    assert.deepEqual(
      answer.citations.map(({ url, title }) => [url, title]),
      [["https://example.com/a", "Page A"]],
    )
  }
})

test("an answer that arrives byte by byte, and one with Windows line ends", async () => {
  const single = Array.from(toStream(searchAnswer), (byte) => Uint8Array.of(byte))

  assert.equal((await readAnswer(send(...single))).text, fullText)
  assert.equal((await readAnswer(send(toStream(searchAnswer, "\r\n")))).text, fullText)
})

test("an answer without its proper end keeps its text and says that it was cut off", async () => {
  const endings: Event[][] = [
    [],
    [{ type: "response.incomplete", response: { incomplete_details: { reason: "max_output_tokens" } } }],
  ]

  for (const ending of endings) {
    const answer = await readAnswer(send(toStream([text("Half an ans"), ...ending])))
    assert.equal(answer.text, "Half an ans")
    assert.equal(answer.cutOff, true)
  }
})

test("an error in the middle is reported, wherever the network cuts it", async () => {
  const errors: Event[] = [
    { type: "error", code: "server_error", message: "Something went wrong" },
    { type: "response.failed", response: { error: { code: "server_error", message: "Something went wrong" } } },
  ]

  for (const error of errors) {
    const bytes = toStream([text("Half"), error])

    for (let cut = 0; cut <= bytes.length; cut += 1) {
      let shown = ""
      await assert.rejects(
        readAnswer(send(bytes.slice(0, cut), bytes.slice(cut)), (piece) => (shown += piece)),
        /Something went wrong/,
      )
      assert.equal(shown, "Half")
    }
  }
})

test("a remark before the search and the answer after it don't run into each other", async () => {
  const message: Event = { type: "response.output_item.added", item: { type: "message" } }
  const events = [message, text("Let me look."), message, text("Here it is."), { type: "response.completed" }]

  assert.equal((await readAnswer(send(toStream(events)))).text, "Let me look.\n\nHere it is.")
})

test("a refusal is shown as the answer", async () => {
  const events = [{ type: "response.refusal.delta", delta: "I can't help with that." }, { type: "response.completed" }]

  assert.equal((await readAnswer(send(toStream(events)))).text, "I can't help with that.")
})
