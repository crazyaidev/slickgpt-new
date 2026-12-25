// Moves what the app kept in this browser, before there were accounts, into the account of the person who is signed in.
import { z } from "zod"

import { currentModel } from "./ai/models"
import { DEFAULT_CHAT_TITLE } from "./chat-titles"
import { data as dataLayer } from "./data"
import { clean, everyRow, fromMessage } from "./data/rows"
import { describe, PlainError } from "./errors"
import { OLD_NAMES, read } from "./legacy-storage"
import type { Supabase } from "./supabase/server"

const text = z.string().transform(clean)
const nameUpTo = (longest: number, otherwise: string) =>
  text.transform((name) => name.trim().slice(0, longest).toWellFormed() || otherwise).catch(otherwise)
const time = z
  .string()
  .refine((value) => !Number.isNaN(Date.parse(value)))
  .catch(() => new Date().toISOString())

// "catch" repairs what isn't important. An item is only refused if it lacks something that can't be made up.
const OldKnowledgeBase = z.object({
  id: z.string(),
  name: nameUpTo(120, "Knowledge base"),
  description: text.catch(""),
  createdAt: time,
})

const OldAgent = z.object({
  id: z.string(),
  name: nameUpTo(200, "Agent"),
  model: z.string().catch(""),
  systemPrompt: text,
  knowledgeBaseId: z.string().nullable().catch(null),
  enableFileUpload: z.boolean().catch(false),
  enableWebSearch: z.boolean().catch(false),
  temperature: z.number().min(0).max(2).catch(0.7),
  createdAt: time,
})

const OldDocument = z.object({
  id: z.string(),
  content: text,
  metadata: z.object({ source: text, type: z.enum(["url", "file"]).catch("file"), createdAt: time }),
  knowledgeBaseId: z.string().nullable().catch(null),
})

const Link = z.object({ url: text, title: text.optional() })
const Citation = Link.required().extend({
  type: z.literal("url_citation"),
  start_index: z.number(),
  end_index: z.number(),
})

const OldChat = z.object({
  id: z.string(),
  agentId: z.string(),
  title: text.catch(DEFAULT_CHAT_TITLE),
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant", "system"]),
        content: text,
        timestamp: time,
        webSearchUsed: z.boolean().optional().catch(undefined),
        citations: z.array(Citation).max(1_000).optional().catch(undefined),
        sources: z.array(Link).max(1_000).optional().catch(undefined),
        cutOff: z.boolean().optional().catch(undefined),
      }),
    )
    .max(50_000),
  createdAt: time,
  updatedAt: time,
})

type Item = Record<string, unknown>

const listOf = (value: unknown) =>
  Array.isArray(value) ? value.filter((item): item is Item => typeof item === "object" && item !== null) : []

/** In the order in which they have to be moved: a chat needs its agent. */
const KINDS = ["knowledgeBases", "agents", "documents", "chats"] as const
type Kind = (typeof KINDS)[number]

const LABELS: Record<Kind, [one: string, many: string]> = {
  knowledgeBases: ["knowledge base", "knowledge bases"],
  agents: ["agent", "agents"],
  documents: ["document", "documents"],
  chats: ["chat", "chats"],
}

function readOldData(): Record<Kind, Item[]> {
  const bases = listOf(read(OLD_NAMES.knowledgeBases, []))

  return {
    knowledgeBases: bases.map(({ documents: _documents, ...base }) => base),
    agents: listOf(read(OLD_NAMES.agents, [])),
    documents: [
      ...listOf(read(OLD_NAMES.documents, [])),
      ...bases.flatMap((base) => listOf(base.documents).map((item) => ({ ...item, knowledgeBaseId: base.id }))),
    ],
    // Older versions made an empty chat whenever someone opened an agent.
    chats: listOf(read(OLD_NAMES.chats, [])).filter(({ messages }) => !Array.isArray(messages) || messages.length > 0),
  }
}

/** Such as "4 agents and 32 chats". Empty if there is nothing to move. */
export function describeOldData() {
  const old = readOldData()
  const parts = KINDS.filter((kind) => old[kind].length > 0).map(
    (kind) => `${old[kind].length} ${LABELS[kind][old[kind].length === 1 ? 0 : 1]}`,
  )
  return new Intl.ListFormat("en-US").format(parts)
}

/** For the person's own files. */
export const copyOldData = () => JSON.stringify(readOldData(), null, 2)

export function forgetOldData() {
  for (const name of Object.values(OLD_NAMES)) localStorage.removeItem(name)
}

/**
 * Always the same new id for the same person and item, so moving twice makes no doubles. Two people who share a
 * computer get different ones.
 */
async function newId(userId: string, kind: Kind, oldId: unknown) {
  const source = new TextEncoder().encode(`${userId}/${kind}/${String(oldId)}`)
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", source)).slice(0, 16)
  // These bits say: a UUID with a content of our own.
  bytes[6] = (bytes[6] & 0x0f) | 0x80
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("")
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})/, "$1-$2-$3-$4-")
}

const nameOf = (kind: Kind, { name, title, metadata }: Item) => {
  const known = [name, title, (metadata as Item | undefined)?.source].find((value) => typeof value === "string" && value)
  return `${LABELS[kind][0]} “${String(known ?? "without a name").slice(0, 80)}”`
}

export interface Skipped {
  name: string
  reason: string
}

const SKIP_EXISTING = { onConflict: "id", ignoreDuplicates: true }

/** The ids of everything in the account. */
async function findSaved(supabase: Supabase) {
  const ids = new Set<string>()

  for (const table of ["knowledge_bases", "agents", "documents", "chat_sessions"] as const) {
    const rows = await everyRow((from, to) => supabase.from(table).select("id").order("id").range(from, to))
    for (const { id } of rows) ids.add(id)
  }

  return ids
}

/** Moves what it can, and removes only what has arrived from the browser. Returns the rest. */
export async function moveOldData(supabase: Supabase, userId: string, onProgress: (share: number) => void) {
  const old = readOldData()
  const total = KINDS.reduce((sum, kind) => sum + old[kind].length, 0)
  // An earlier try may have moved a part already, such as the agents that the chats here belong to.
  const saved = await findSaved(supabase)
  const reasons = new Map<Item, string>()
  let done = 0

  const move = async (kind: Kind, save: (item: Item, id: string) => PromiseLike<{ error: unknown }>) => {
    for (const item of old[kind]) {
      const id = await newId(userId, kind, item.id)

      try {
        const { error } = await save(item, id)
        if (error) throw error
        saved.add(id)
      } catch (error) {
        reasons.set(item, error instanceof z.ZodError ? "It's damaged." : describe(error))
      }

      onProgress(++done / total)
    }
  }

  /** The new id of what an item belongs to, if that has been moved. */
  const linkTo = async (kind: Kind, oldId: unknown) => {
    const id = await newId(userId, kind, oldId)
    return saved.has(id) ? id : null
  }

  await move("knowledgeBases", async (item, id) => {
    const { name, description, createdAt } = OldKnowledgeBase.parse(item)
    return supabase.from("knowledge_bases").upsert({ id, name, description, created_at: createdAt }, SKIP_EXISTING)
  })

  await move("agents", async (item, id) => {
    const agent = OldAgent.parse(item)
    const row = {
      id,
      name: agent.name,
      model: currentModel(agent.model).id,
      system_prompt: agent.systemPrompt,
      knowledge_base_id: await linkTo("knowledgeBases", agent.knowledgeBaseId),
      enable_file_upload: agent.enableFileUpload,
      enable_web_search: agent.enableWebSearch,
      temperature: agent.temperature,
      created_at: agent.createdAt,
    }
    return supabase.from("agents").upsert(row, SKIP_EXISTING)
  })

  await move("documents", async (item, id) => {
    const { content, metadata, knowledgeBaseId } = OldDocument.parse(item)
    const row = {
      id,
      knowledge_base_id: await linkTo("knowledgeBases", knowledgeBaseId),
      source: metadata.source,
      source_type: metadata.type,
      content,
      created_at: metadata.createdAt,
    }
    return supabase.from("documents").upsert(row, SKIP_EXISTING)
  })

  // A chat arrives with all its messages or not at all.
  await move("chats", async (item, id) => {
    const { agentId, title, messages, createdAt, updatedAt } = OldChat.parse(item)
    const agent = await linkTo("agents", agentId)
    if (!agent) throw new PlainError("Its agent isn't there.")

    return supabase.rpc("create_chat", {
      p_chat: { id, agent_id: agent, title, created_at: createdAt, updated_at: updatedAt },
      p_messages: messages.map(fromMessage),
    })
  })

  const arrived = await findSaved(supabase)

  const open = read<{ currentAgentId?: string; currentChatIdsByAgent?: Record<string, string> }>(OLD_NAMES.openChats, {})
  const chatIds: Record<string, string> = {}
  for (const [oldAgent, oldChat] of Object.entries(open.currentChatIdsByAgent ?? {})) {
    const [agent, chat] = await Promise.all([linkTo("agents", oldAgent), linkTo("chats", oldChat)])
    if (agent && chat) chatIds[agent] = chat
  }
  const openAgent = await linkTo("agents", open.currentAgentId)
  if (openAgent) await dataLayer.saveOpenChats({ agentId: openAgent, chatIds })
  localStorage.removeItem(OLD_NAMES.openChats)

  const skipped: Skipped[] = []
  for (const kind of KINDS) {
    const left: Item[] = []
    for (const item of old[kind]) if (!arrived.has(await newId(userId, kind, item.id))) left.push(item)

    if (left.length > 0) localStorage.setItem(OLD_NAMES[kind], JSON.stringify(left))
    else localStorage.removeItem(OLD_NAMES[kind])

    skipped.push(...left.map((item) => ({ name: nameOf(kind, item), reason: reasons.get(item) ?? "It didn't arrive." })))
  }
  return skipped
}
