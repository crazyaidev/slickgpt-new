import { currentModel } from "../ai/models"
import type { Supabase } from "../supabase/server"
import { everyRow, toAgent, toChat, toKnowledgeBase, toMessage } from "./rows"
import type { Account, OpenChats, Workspace } from "./types"

export const loadAgents = async (supabase: Supabase) =>
  (await everyRow((from, to) => supabase.from("agents").select().order("created_at").order("id").range(from, to)))
    .map(toAgent)
    .map((agent) => ({ ...agent, model: currentModel(agent.model).id }))

/** Everything the app shows at the start. The messages follow when a chat is opened. */
export async function loadWorkspace(supabase: Supabase, account: Account, open: Partial<OpenChats>): Promise<Workspace> {
  const [agents, chats, knowledgeBases] = await Promise.all([
    loadAgents(supabase),
    everyRow((from, to) =>
      supabase.from("chat_sessions").select().order("updated_at", { ascending: false }).order("id").range(from, to),
    ),
    everyRow((from, to) => supabase.from("knowledge_bases").select().order("created_at").order("id").range(from, to)),
  ])

  return {
    agents,
    chats: chats.map(toChat),
    knowledgeBases: knowledgeBases.map(toKnowledgeBase),
    open: { agentId: open.agentId ?? null, chatIds: open.chatIds ?? {} },
    account,
  }
}

/** A chat in its order, as the database has it. */
export const loadMessageRows = (supabase: Supabase, chatId: string) =>
  everyRow((from, to) => supabase.from("messages").select().eq("chat_id", chatId).order("position").range(from, to))

export const loadMessages = async (supabase: Supabase, chatId: string) =>
  (await loadMessageRows(supabase, chatId)).map(toMessage)
