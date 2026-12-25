import assert from "node:assert/strict"
import { beforeEach, test } from "node:test"

import { describeOldData, forgetOldData, moveOldData } from "../lib/import"
import { OLD_NAMES } from "../lib/legacy-storage"
import type { Supabase } from "../lib/supabase/server"

const saved = new Map<string, string>()
Object.assign(globalThis, {
  localStorage: {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => void saved.set(key, value),
    removeItem: (key: string) => void saved.delete(key),
  },
})

interface Row {
  id: string
  [column: string]: unknown
}

/** A database that only knows what the import needs. "online" says whether the next request gets through. */
const makeDatabase = (online: (isWriting: boolean) => boolean = () => true) => {
  const tables: Record<string, Map<string, Row>> = {}
  const rows = (table: string) => (tables[table] ??= new Map())
  const reply = <T>(isWriting: boolean, work: () => T) =>
    Promise.resolve(online(isWriting) ? { data: work(), error: null } : { data: null, error: { message: "TypeError: Failed to fetch" } })
  const add = (table: string, row: Row) => rows(table).has(row.id) || rows(table).set(row.id, row)

  const supabase = {
    from: (table: string) => ({
      upsert: (row: Row) => reply(true, () => add(table, row)),
      select: () => ({ order: () => ({ range: () => reply(false, () => [...rows(table).values()]) }) }),
    }),
    rpc: (_name: string, { p_chat, p_messages }: { p_chat: Row; p_messages: object[] }) =>
      reply(true, () => add("chat_sessions", { ...p_chat, messages: p_messages })),
  }
  return { supabase: supabase as unknown as Supabase, all: (table: string) => [...rows(table).values()] }
}

const agent = (id: string, more: object = {}) => ({ id, name: `Agent ${id}`, model: "gpt-4o", systemPrompt: "Help.", ...more })
const chat = (id: string, agentId: string, ...messages: object[]) => ({ id, agentId, title: `Chat ${id}`, messages })
const hello = { role: "user", content: "Hello" }
const keep = (data: { agents?: object[]; chats?: object[]; knowledgeBases?: object[] }) => {
  for (const [name, list] of Object.entries(data)) saved.set(OLD_NAMES[name as "agents"], JSON.stringify(list))
}
const move = (supabase: Supabase, user = "ana") => moveOldData(supabase, user, () => {})

beforeEach(() => saved.clear())

test("says what there is, without the empty chats of older versions", () => {
  assert.equal(describeOldData(), "")
  keep({ agents: [agent("a")], chats: [chat("1", "a", hello), chat("2", "a", hello), chat("3", "a")] })
  assert.equal(describeOldData(), "1 agent and 2 chats")
  forgetOldData()
  assert.equal(saved.size, 0)
})

test("moves everything, repairs small things, and empties the browser", async () => {
  const { supabase, all } = makeDatabase()
  const inBase = { id: "d", content: "Text", metadata: { source: "a.txt", type: "file" } }
  keep({
    agents: [agent("a", { name: "x".repeat(300), temperature: 7, knowledgeBaseId: "k" })],
    chats: [chat("1", "a", { role: "user", content: "a\u0000b" })],
    knowledgeBases: [{ id: "k", name: "Base", documents: [inBase] }],
  })
  assert.deepEqual(await move(supabase), [])

  const [movedAgent] = all("agents")
  assert.equal((movedAgent.name as string).length, 200)
  assert.equal(movedAgent.temperature, 0.7)
  assert.equal(movedAgent.model, "gpt-6-luna")
  assert.equal(movedAgent.knowledge_base_id, all("knowledge_bases")[0].id)
  assert.equal(all("documents")[0].knowledge_base_id, all("knowledge_bases")[0].id)
  assert.equal(all("chat_sessions")[0].agent_id, movedAgent.id)
  assert.equal((all("chat_sessions")[0].messages as Array<{ content: string }>)[0].content, "ab")
  assert.equal(saved.size, 0)
})

test("what can't be moved is named and stays, together with the chats of a broken agent", async () => {
  const { supabase, all } = makeDatabase()
  keep({ agents: [agent("a"), { id: "b", name: "Broken" }], chats: [chat("1", "a", hello), chat("2", "b", hello)] })

  assert.deepEqual(await move(supabase), [
    { name: "agent “Broken”", reason: "It's damaged." },
    { name: "chat “Chat 2”", reason: "Its agent isn't there." },
  ])
  assert.equal(all("chat_sessions").length, 1)
  assert.equal(describeOldData(), "1 agent and 1 chat")
})

test("moving twice makes no doubles, and two people get their own copies", async () => {
  const { supabase, all } = makeDatabase()
  const data = { agents: [agent("a")], chats: [chat("1", "a", hello)] }

  for (const user of ["ana", "ana", "ben"]) {
    keep(data)
    await move(supabase, user)
  }
  assert.equal(all("agents").length, 2)
  assert.equal(all("chat_sessions").length, 2)
})

test("if the connection drops, nothing is removed here, and a second try brings the rest", async () => {
  let isBroken = true
  const { supabase, all } = makeDatabase(() => !isBroken || all("chat_sessions").length === 0)
  keep({ agents: [agent("a")], chats: [chat("1", "a", hello), chat("2", "a", hello), chat("3", "a", hello)] })

  await assert.rejects(move(supabase))
  assert.equal(all("chat_sessions").length, 1)
  assert.equal(describeOldData(), "1 agent and 3 chats")

  isBroken = false
  assert.deepEqual(await move(supabase), [])
  assert.equal(all("chat_sessions").length, 3)
  assert.equal(saved.size, 0)
})

test("if the connection is only gone for a moment, a second try still finds the agents that have arrived", async () => {
  let isBroken = true
  const { supabase, all } = makeDatabase((isWriting) => !isBroken || !isWriting || all("agents").length === 0)
  const base = { id: "k", name: "Base", documents: [{ id: "d", content: "Text", metadata: { source: "a.txt" } }] }
  keep({ agents: [agent("a")], chats: [chat("1", "a", hello), chat("2", "a", hello)], knowledgeBases: [base] })

  assert.equal((await move(supabase)).length, 3)
  assert.equal(describeOldData(), "1 document and 2 chats")

  isBroken = false
  assert.deepEqual(await move(supabase), [])
  assert.equal(all("chat_sessions").length, 2)
  assert.equal(all("documents")[0].knowledge_base_id, all("knowledge_bases")[0].id)
})
