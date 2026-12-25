import { after, type NextRequest } from "next/server"
import { z } from "zod"

import { ACCOUNTS } from "@/lib/accounts"
import { describeForUsers, getPerson, refuse, Refusal, reserve } from "@/lib/ai/allowance"
import { DEFAULT_CHAT_TITLE, titleFromQuestion, titleQuestion, toTitle } from "@/lib/chat-titles"
import { clean, fromMessage, toMessage } from "@/lib/data/rows"
import type { ChatEvent } from "@/lib/data/supabase"
import { loadMessageRows } from "@/lib/data/workspace"
import { describe } from "@/lib/errors"
import { createClient } from "@/lib/supabase/server"
import type { Message } from "@/lib/types"

/** In seconds. Long answers with a web search need a while. */
export const maxDuration = 300

const Body = z.object({
  agentId: z.uuid(),
  chatId: z.uuid(),
  /** The browser makes the ids, so that a message that is sent twice can be recognized. */
  message: z.object({ id: z.uuid(), content: z.string().trim().min(1).max(500_000) }),
  answerId: z.uuid(),
  webSearch: z.boolean(),
  /** The last message this person sees. Missing in a new chat. */
  last: z.uuid().optional(),
  replaces: z.uuid().optional(),
})

/** Sends events, one per line, for as long as somebody listens. */
function openStream() {
  const encoder = new TextEncoder()
  let listener: ReadableStreamDefaultController<Uint8Array> | undefined

  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      listener = controller
    },
    cancel() {
      listener = undefined
    },
  })

  return {
    send(event: ChatEvent) {
      try {
        listener?.enqueue(encoder.encode(`${JSON.stringify(event)}\n`))
      } catch {
        // They closed the tab. The answer is still finished and saved.
        listener = undefined
      }
    },
    close() {
      try {
        listener?.close()
      } catch {
        // It was closed already.
      }
    },
    response: () =>
      new Response(body, {
        headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store, no-transform" },
      }),
  }
}

/**
 * Reserves what the answer could cost, saves the question, asks the AI and saves the answer, in this order.
 * So a refusal never costs anyone a part of their chat, and closing the tab never costs them the answer.
 */
export async function POST(request: NextRequest) {
  if (!ACCOUNTS) return new Response(null, { status: 404 })

  try {
    const supabase = await createClient()
    const person = await getPerson(supabase)
    const parsed = Body.safeParse(await request.json().catch(() => null))
    if (!parsed.success) throw new Refusal("This message can't be sent. It may be too long.", 400)

    const { agentId, chatId, answerId, webSearch, last, replaces } = parsed.data
    const message: Message = {
      id: parsed.data.message.id,
      role: "user",
      content: clean(parsed.data.message.content),
      timestamp: new Date().toISOString(),
      webSearchUsed: webSearch,
    }

    const [agent, chat, rows] = await Promise.all([
      supabase.from("agents").select().eq("id", agentId).maybeSingle(),
      supabase.from("chat_sessions").select("agent_id").eq("id", chatId).maybeSingle(),
      loadMessageRows(supabase, chatId),
    ])

    if (agent.error || chat.error) throw agent.error ?? chat.error
    if (!agent.data || (chat.data && chat.data.agent_id !== agentId)) {
      throw new Refusal("This agent isn't there any more. Please load the page again.", 404)
    }

    const stream = openStream()
    const sentBefore = rows.findIndex((row) => row.id === message.id)

    if (sentBefore !== -1) {
      const answer = rows[sentBefore + 1]
      stream.send(
        answer?.role === "assistant" ? { answer: toMessage(answer) } : { error: "This message is already in the chat." },
      )
      stream.close()
      return stream.response()
    }

    // Without this, a chat that was deleted on another device would come back with only this message in it.
    if (last && !chat.data) throw new Refusal(describe({ message: "chat not found" }), 404)

    const replaced = rows.find((row) => row.id === replaces)
    if (replaces && !replaced) throw new Refusal(describe({ message: "chat has changed" }), 409)

    const turns = [...rows.filter((row) => !replaced || row.position < replaced.position).map(toMessage), message]
    const call = await reserve(person, "chat", {
      model: agent.data.model,
      instructions: agent.data.system_prompt,
      turns,
      webSearch: webSearch && agent.data.enable_web_search,
    })

    const { data: saved, error } = chat.data
      ? await supabase.rpc("add_message", {
          p_chat: chatId,
          p_message: fromMessage(message),
          p_replaces: replaces,
          p_last: last,
        })
      : await supabase.rpc("create_chat", {
          p_chat: { id: chatId, agent_id: agentId },
          p_messages: [fromMessage(message)],
        })

    if (error || saved === false) {
      await call.cancel()
      throw new Refusal(error ? describe(error) : "This chat is already there. Please load the page again.", 409)
    }

    const saveAnswer = async (answer: Message) => {
      const { data: position, error } = await supabase.rpc("add_message", {
        p_chat: chatId,
        p_message: fromMessage(answer),
        p_answers: message.id,
      })
      if (error) throw new Refusal(`This answer couldn't be saved. ${describe(error)}`, 500)
      if (position === null) throw new Refusal("The answer isn't saved, because its question is gone.", 409)
    }

    const answerAndSave = async () => {
      const answer: Message = { id: answerId, role: "assistant", content: "", timestamp: new Date().toISOString() }

      try {
        const { text, sources, citations, cutOff } = await call.ask((piece) => {
          answer.content += piece
          stream.send({ text: piece })
        })

        answer.content = text
        answer.webSearchUsed = sources.length + citations.length > 0
        if (citations.length > 0) answer.citations = citations
        if (sources.length > 0) answer.sources = sources
        if (cutOff) answer.cutOff = true

        await saveAnswer(answer)
        stream.send({ answer })
      } catch (error) {
        if (answer.content.trim() && !(error instanceof Refusal)) {
          await saveAnswer({ ...answer, cutOff: true }).catch(() => {})
        }
        stream.send({ error: describeForUsers(error) })
        return
      }

      if (turns.length > 1) return

      const title = await reserve(person, "title", titleQuestion(message.content, answer.content))
        .then((titleCall) => titleCall.ask())
        .then(({ text }) => toTitle(text, message.content))
        .catch(() => titleFromQuestion(message.content))

      if (title !== DEFAULT_CHAT_TITLE) {
        await supabase.from("chat_sessions").update({ title }).eq("id", chatId)
        stream.send({ title })
      }
    }

    const job = answerAndSave()
      .catch((error) => console.error("An answer got lost:", error))
      .finally(stream.close)

    // Without this, the server may stop as soon as somebody closes the tab.
    after(() => job)

    return stream.response()
  } catch (error) {
    return refuse(error)
  }
}
