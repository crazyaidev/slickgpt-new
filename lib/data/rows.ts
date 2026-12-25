// The database writes names like_this, the app likeThis.
import type { Database, Json } from "../supabase/database"
import type { Agent, ChatSession, KnowledgeBase, Message, VectorDocument } from "../types"

/** Removes the few things a database can't store: the character number zero, and halves of characters. */
export const clean = (text: string) => text.toWellFormed().replaceAll("\u0000", "")

type Tables = Database["public"]["Tables"]
type Row<Name extends keyof Tables> = Tables[Name]["Row"]

export const toAgent = (row: Row<"agents">): Agent => ({
  id: row.id,
  name: row.name,
  model: row.model,
  systemPrompt: row.system_prompt,
  knowledgeBaseId: row.knowledge_base_id,
  enableFileUpload: row.enable_file_upload,
  enableWebSearch: row.enable_web_search,
  temperature: row.temperature,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
})

/** Fields that are missing stay as they are in the database. */
export const fromAgent = (agent: Partial<Agent>) => ({
  name: agent.name && clean(agent.name),
  model: agent.model,
  system_prompt: agent.systemPrompt && clean(agent.systemPrompt),
  knowledge_base_id: agent.knowledgeBaseId,
  enable_file_upload: agent.enableFileUpload,
  enable_web_search: agent.enableWebSearch,
  temperature: agent.temperature,
})

export const toChat = (row: Row<"chat_sessions">): ChatSession => ({
  id: row.id,
  agentId: row.agent_id,
  title: row.title,
  messageCount: row.message_count,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
})

export const toMessage = (row: Row<"messages">): Message => ({
  id: row.id,
  role: row.role as Message["role"],
  content: row.content,
  timestamp: row.created_at,
  webSearchUsed: row.web_search_used,
  citations: (row.citations as Message["citations"] | null) ?? undefined,
  sources: (row.sources as Message["sources"] | null) ?? undefined,
  cutOff: row.cut_off || undefined,
})

/** Without an id, the database makes one. */
export const fromMessage = (message: Omit<Message, "id"> & { id?: string }): { [key: string]: Json | undefined } => ({
  id: message.id,
  role: message.role,
  content: clean(message.content),
  web_search_used: message.webSearchUsed,
  citations: message.citations as Json | undefined,
  sources: message.sources as Json | undefined,
  cut_off: message.cutOff,
  created_at: message.timestamp,
})

export const toKnowledgeBase = (row: Row<"knowledge_bases">): KnowledgeBase => ({
  id: row.id,
  name: row.name,
  description: row.description,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
})

export const toDocument = (row: Row<"documents">): VectorDocument => ({
  id: row.id,
  content: row.content,
  metadata: { source: row.source, type: row.source_type as "url" | "file", createdAt: row.created_at },
})

const PAGE = 1_000

interface Page<T> {
  data: T[] | null
  error: unknown
}

/**
 * Loads a list in pages, because Supabase returns 1,000 rows at most and doesn't say so when it leaves some out.
 * The list needs a fixed order.
 */
export async function everyRow<T>(load: (from: number, to: number) => PromiseLike<Page<T>>) {
  const rows: T[] = []

  while (true) {
    const { data, error } = await load(rows.length, rows.length + PAGE - 1)

    if (error || !data) throw error ?? new Error("The database returned nothing.")
    rows.push(...data)
    if (data.length < PAGE) return rows
  }
}
