// With accounts: the browser reads and writes its own rows in Supabase, and our server asks the AI.
import { describe, PlainError, readError } from "../errors"
import { limitSilence } from "../silence"
import { createClient } from "../supabase/client"
import type { Message } from "../types"
import { clean, everyRow, fromAgent, toDocument } from "./rows"
import { AskError, type Data, type Question } from "./types"
import { loadAgents, loadMessages } from "./workspace"

/** What /api/chat sends, one per line. */
export type ChatEvent = { text: string } | { answer: Message } | { title: string } | { error: string }

/** An update or delete that the access rules refuse gives no error, it just changes nothing. */
function check({ error, count }: { error: unknown; count: number | null }) {
  if (error) throw error
  if (count === 0) throw new PlainError("This isn't there any more. Please load the page again.")
}

const counted = { count: "exact" } as const

/** Calls onEvent for every line. The network can cut the stream anywhere, so an unfinished line waits for its end. */
async function readEvents(body: ReadableStream<Uint8Array>, heard: () => void, onEvent: (event: ChatEvent) => void) {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let unfinished = ""

  while (true) {
    const { done, value } = await reader.read()
    heard()
    if (done) return

    const lines = (unfinished + decoder.decode(value, { stream: true })).split("\n")
    unfinished = lines.pop() ?? ""
    for (const line of lines) onEvent(JSON.parse(line) as ChatEvent)
  }
}

/**
 * After a lost connection. The server finishes the answer and saves it, also when nobody listens any more.
 * Returns the answer, null if the question is there without an answer, and undefined if the question isn't there.
 */
async function findAnswer({ chatId, message }: Question, isSaved: boolean) {
  for (const seconds of [1, 3, 6, 12, 24]) {
    await new Promise((resolve) => setTimeout(resolve, seconds * 1_000))

    const messages = await loadMessages(createClient(), chatId).catch(() => null)

    if (messages) {
      const index = messages.findIndex(({ id }) => id === message.id)
      if (index === -1) return undefined
      const next = messages[index + 1]
      if (next?.role === "assistant") return next
      isSaved = true
    } else if (!isSaved && seconds > 1) {
      // There is still no connection, so the question can't have left either.
      return undefined
    }
  }

  return null
}

/** Longer than our server waits for OpenAI, because it then says that there's no answer. */
const LONGEST_SILENCE_MS = 120_000

const LOST = "The connection was lost. Please check your internet."

export const supabaseData: Data = {
  loadAgents: () => loadAgents(createClient()),

  async addAgent(agent) {
    const { name, model, system_prompt, ...rest } = fromAgent(agent)
    const { error } = await createClient()
      .from("agents")
      .insert({ ...rest, id: agent.id, name: name ?? "", model: model ?? "", system_prompt: system_prompt ?? "" })
    if (error) throw error
  },

  async updateAgent(id, changes) {
    check(await createClient().from("agents").update(fromAgent(changes), counted).eq("id", id))
  },

  async deleteAgent(id) {
    check(await createClient().from("agents").delete(counted).eq("id", id))
  },

  loadMessages: (chatId) => loadMessages(createClient(), chatId),

  async updateMessage(_chatId, messageId, content) {
    check(await createClient().from("messages").update({ content: clean(content) }, counted).eq("id", messageId))
  },

  async deleteMessage(_chatId, messageId) {
    check(await createClient().from("messages").delete(counted).eq("id", messageId))
  },

  async deleteMessagesFrom(chatId, messageId, last) {
    const { error } = await createClient().rpc("cut_chat", { p_chat: chatId, p_from: messageId, p_last: last })
    if (error) throw error
  },

  async deleteChat(id) {
    check(await createClient().from("chat_sessions").delete(counted).eq("id", id))
  },

  async searchChats(agentId, text) {
    const { data, error } = await createClient().rpc("search_chats", { p_agent_id: agentId, p_query: text })
    if (error) throw error
    return data
  },

  async saveOpenChats(open) {
    const supabase = createClient()
    const { data } = await supabase.auth.getClaims()
    if (data) await supabase.from("profiles").update({ ui_state: { ...open } }).eq("id", data.claims.sub)
  },

  async loadDocuments() {
    const rows = await everyRow((from, to) =>
      createClient().from("documents").select().order("created_at").order("id").range(from, to),
    )
    return rows.map(toDocument)
  },

  async addDocument({ id, content, metadata }) {
    const { error } = await createClient()
      .from("documents")
      .insert({ id, content: clean(content), source: clean(metadata.source), source_type: metadata.type })
    if (error) throw error
  },

  async deleteDocument(id) {
    check(await createClient().from("documents").delete(counted).eq("id", id))
  },

  async ask(question, { onText, onTitle }) {
    if (navigator.onLine === false) throw new AskError(LOST, false)

    const { agent, chatId, message, answerId, webSearch, last, replaces } = question
    const { signal, heard, stop } = limitSilence(LONGEST_SILENCE_MS)
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal,
      body: JSON.stringify({
        agentId: agent.id,
        chatId,
        message: { id: message.id, content: message.content },
        answerId,
        webSearch,
        last,
        replaces,
      }),
    }).catch(() => null)

    if (response && !response.ok) {
      stop()
      throw new AskError(await readError(response), false)
    }

    return new Promise<Message>((resolve, reject) => {
      const listen = async () => {
        let settled = false

        try {
          if (!response?.body) throw new Error(LOST)

          await readEvents(response.body, heard, (event) => {
            if ("text" in event) onText(event.text)
            if ("title" in event) onTitle(event.title)
            if ("answer" in event) resolve(event.answer)
            if ("error" in event) reject(new AskError(event.error, true))
            settled ||= "answer" in event || "error" in event
          })

          if (!settled) throw new Error(LOST)
        } catch {
          if (settled) return

          // Our server saves the question before it begins to answer.
          const answer = await findAnswer(question, response !== null)
          if (answer) resolve(answer)
          else reject(new AskError(LOST, answer === null))
        } finally {
          stop()
        }
      }

      void listen()
    })
  },

  async askDocuments(question) {
    const response = await fetch("/api/documents/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question }),
    }).catch((error: unknown) => {
      throw new PlainError(describe(error))
    })

    if (!response.ok) throw new PlainError(await readError(response))
    return (await response.json()) as { text: string; cutOff: boolean }
  },
}
