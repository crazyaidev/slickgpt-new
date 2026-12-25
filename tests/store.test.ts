import assert from "node:assert/strict"
import { beforeEach, mock, test } from "node:test"

import { browserData, loadFromBrowser, saveApiKeys } from "../lib/data/browser"
import { AskError } from "../lib/data/types"
import { OLD_NAMES } from "../lib/legacy-storage"
import { useStore } from "../lib/store"
import type { Agent, ChatSession, Message } from "../lib/types"

// Without the Supabase settings the store keeps everything in the browser. These tests stand in for the browser.
const saved = new Map<string, string>()
Object.assign(globalThis, {
  localStorage: {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => void saved.set(key, value),
  },
})

const agent = (id: string, model = "gpt-6-luna"): Agent => ({
  id,
  name: `Agent ${id}`,
  model,
  systemPrompt: "Help.",
  knowledgeBaseId: null,
  temperature: 0.7,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-02T00:00:00.000Z",
})

const message = (id: string, role: Message["role"], content: string): Message => ({
  id,
  role,
  content,
  timestamp: "2026-01-02T00:00:00.000Z",
})

const chat = (id: string, agentId: string, messages: Message[]) => ({
  id,
  agentId,
  title: `Chat ${id}`,
  messages,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-02T00:00:00.000Z",
})

const store = () => useStore.getState()
const savedChats = () => JSON.parse(saved.get(OLD_NAMES.chats) ?? "[]") as ChatSession[]
const texts = (messages: Message[] | undefined) => messages?.map(({ content }) => content)

/** Answers like OpenAI, first the pieces and then the end. Without pieces, it refuses. */
const answerWith = (...pieces: string[]) => {
  globalThis.fetch = async (url) => {
    if (String(url).includes("chat-title")) return Response.json({ title: "A title" })
    if (pieces.length === 0) return Response.json({ error: { message: "No." } }, { status: 500 })

    const events = [
      ...pieces.map((delta) => ({ type: "response.output_text.delta", delta })),
      {
        type: "response.completed",
        response: {
          status: "completed",
          output: [{ type: "message", content: [{ type: "output_text", text: pieces.join(""), annotations: [] }] }],
        },
      },
    ]
    return new Response(events.map((event) => `data: ${JSON.stringify(event)}\n\n`).join(""))
  }
}

const start = (agents: Agent[], chats: object[] = []) => {
  saved.set(OLD_NAMES.agents, JSON.stringify(agents))
  saved.set(OLD_NAMES.chats, JSON.stringify(chats))
  store().start(loadFromBrowser())
}

beforeEach(() => {
  saved.clear()
  saveApiKeys({ openai: "sk-test", pinecone: "", webSearch: "" })
})

test("saved agents with an old model get a current one, and keep everything else", () => {
  const agents = [agent("1", "gpt-4o-mini"), agent("2", "gpt-6.1-terra"), agent("3", "o3")]
  start(agents)

  const expected = [{ ...agents[0], model: "gpt-6-luna" }, agents[1], { ...agents[2], model: "gpt-6.2-sol" }]
  assert.deepEqual(store().agents, expected)
  assert.deepEqual(JSON.parse(saved.get(OLD_NAMES.agents) ?? "[]"), expected)
})

test("the first message makes the chat, and question, answer and title are saved", async () => {
  start([agent("1")])
  store().setCurrentAgentId("1")
  assert.equal(store().currentChatId, null)
  answerWith("Hel", "lo!")

  await store().sendMessage("Hi", false)
  await new Promise((resolve) => setTimeout(resolve, 20))

  const [shown] = store().chatSessions
  assert.equal(store().currentChatId, shown.id)
  assert.equal(store().answeringChatId, null)
  assert.deepEqual(texts(shown.messages), ["Hi", "Hello!"])
  assert.equal(shown.title, "A title")
  assert.deepEqual(texts(savedChats()[0].messages), ["Hi", "Hello!"])
  assert.equal(savedChats()[0].title, "A title")
})

test("without an answer the question stays, without an empty bubble, and can be sent again", async () => {
  start([agent("1")])
  store().setCurrentAgentId("1")
  answerWith()

  await assert.rejects(store().sendMessage("Hi", false), (error: AskError) => error.saved)
  const question = store().chatSessions[0].messages?.[0]
  assert.deepEqual(texts(store().chatSessions[0].messages), ["Hi"])
  assert.deepEqual(texts(savedChats()[0].messages), ["Hi"])

  answerWith("Hello!")
  await store().sendMessage("Hi", false, question?.id)
  assert.deepEqual(texts(store().chatSessions[0].messages), ["Hi", "Hello!"])
  assert.deepEqual(texts(savedChats()[0].messages), ["Hi", "Hello!"])
})

test("without a key nothing is sent or changed", async () => {
  saveApiKeys({ openai: "", pinecone: "", webSearch: "" })
  start([agent("1")])
  store().setCurrentAgentId("1")

  await assert.rejects(store().sendMessage("Hi", false), (error: AskError) => !error.saved && /Settings/.test(error.message))
  assert.deepEqual(store().chatSessions, [])
  assert.deepEqual(savedChats(), [])
})

test("an edited question replaces everything after it", async () => {
  const messages = [message("a", "user", "One"), message("b", "assistant", "1"), message("c", "user", "Two")]
  start([agent("1")], [chat("x", "1", messages)])
  store().setCurrentChatId("x")
  answerWith("Uno")

  await store().sendMessage("Uno?", false, "a")
  assert.deepEqual(texts(savedChats()[0].messages), ["Uno?", "Uno"])
  assert.equal(savedChats()[0].title, "Chat x")
})

test("if saving fails, the screen shows the old state again", async () => {
  start([agent("1")], [chat("x", "1", [message("a", "user", "One"), message("b", "assistant", "1")])])
  store().setCurrentChatId("x")
  await new Promise((resolve) => setTimeout(resolve, 5))
  const { setItem } = localStorage
  localStorage.setItem = () => {
    throw new Error("The quota has been exceeded.")
  }

  try {
    await assert.rejects(store().deleteMessage("b"), /no space left/)
    await assert.rejects(store().deleteChatSession("x"), /no space left/)
  } finally {
    localStorage.setItem = setItem
  }
  assert.deepEqual(texts(store().chatSessions[0].messages), ["One", "1"])
})

test("deleting an agent takes its chats along and leaves the others", async () => {
  const chats = [chat("x", "1", [message("a", "user", "One")]), chat("y", "2", [message("b", "user", "Two")])]
  start([agent("1"), agent("2")], chats)
  store().setCurrentChatId("x")

  await store().deleteAgent("1")
  assert.equal(store().currentAgentId, null)
  assert.deepEqual(store().chatSessions.map(({ id }) => id), ["y"])
  assert.deepEqual(savedChats().map(({ id }) => id), ["y"])
})

/** Holds back every answer until it's let go. */
const holdAnswers = () => {
  const answer = globalThis.fetch
  const { promise, resolve } = Promise.withResolvers<void>()
  globalThis.fetch = async (...request) => {
    await promise
    return answer(...request)
  }
  return resolve
}

test("an answer isn't lost if someone looks at another chat meanwhile", async () => {
  start([agent("1")], [chat("x", "1", [message("a", "user", "One"), message("b", "assistant", "1")])])
  store().setCurrentAgentId("1")
  store().startNewChat()
  answerWith("Hello!")
  const letGo = holdAnswers()

  const sending = store().sendMessage("Hi", false)
  const id = store().currentChatId ?? ""
  store().setCurrentChatId("x")
  store().setCurrentChatId(id)
  await new Promise((resolve) => setTimeout(resolve, 5))
  letGo()
  await sending

  assert.deepEqual(texts(store().chatSessions.find((entry) => entry.id === id)?.messages), ["Hi", "Hello!"])
})

test("a chat that is deleted while it waits for its answer stays gone, without a complaint", async () => {
  start([agent("1")])
  store().setCurrentAgentId("1")
  answerWith()
  const letGo = holdAnswers()

  const sending = store().sendMessage("Hi", false)
  await store().deleteChatSession(store().currentChatId ?? "")
  letGo()
  await sending

  assert.deepEqual(store().chatSessions, [])
  assert.deepEqual(savedChats(), [])
  assert.equal(store().answeringChatId, null)
})

test("if the chat went on on another device, nothing is replaced or deleted, and the newest state appears", async () => {
  const seen = [message("a", "user", "One"), message("b", "assistant", "1")]
  const newest = [...seen, message("c", "user", "From the phone")]
  start([agent("1")], [chat("x", "1", seen)])
  store().setCurrentChatId("x")
  await new Promise((resolve) => setTimeout(resolve, 5))
  saved.set(OLD_NAMES.chats, JSON.stringify([chat("x", "1", newest)]))

  const deleting = mock.method(browserData, "deleteMessagesFrom", () => Promise.reject(new Error("chat has changed")))
  await assert.rejects(store().truncateChatFromMessage("a"), /went on somewhere else/)
  assert.deepEqual(deleting.mock.calls[0].arguments, ["x", "a", "b"], "it says which message was the last one here")
  await new Promise((resolve) => setTimeout(resolve, 5))
  assert.deepEqual(texts(store().chatSessions[0].messages), texts(newest))

  const asking = mock.method(browserData, "ask", () => Promise.reject(new AskError("It went on.", false)))
  await assert.rejects(store().sendMessage("Uno?", false, "a"), /It went on/)
  const [question] = asking.mock.calls[0].arguments
  assert.deepEqual([question?.last, question?.replaces], ["c", "a"])
  await new Promise((resolve) => setTimeout(resolve, 5))
  assert.deepEqual(texts(store().chatSessions[0].messages), texts(newest))
  mock.restoreAll()
})

test("a form gets the newest agents, but doesn't wait for them forever", async () => {
  start([agent("1")])
  saved.set(OLD_NAMES.agents, JSON.stringify([{ ...agent("1"), systemPrompt: "Changed on the phone." }]))
  await store().refreshAgents()
  assert.equal(store().agents[0].systemPrompt, "Changed on the phone.")

  mock.timers.enable({ apis: ["setTimeout"] })
  mock.method(browserData, "loadAgents", () => new Promise(() => {}))
  const refreshing = store().refreshAgents()
  mock.timers.tick(3_000)
  await refreshing
  assert.equal(store().agents.length, 1)
  mock.timers.reset()
  mock.restoreAll()
})
