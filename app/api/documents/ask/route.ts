import type { NextRequest } from "next/server"
import { z } from "zod"

import { ACCOUNTS } from "@/lib/accounts"
import { getPerson, refuse, Refusal, reserve } from "@/lib/ai/allowance"
import { documentQuestion, DOCUMENTS_PER_QUESTION } from "@/lib/ai/documents"
import { createClient } from "@/lib/supabase/server"

export const maxDuration = 120

const Body = z.object({ question: z.string().trim().min(1).max(20_000) })

/** Answers a question from the person's own documents. */
export async function POST(request: NextRequest) {
  if (!ACCOUNTS) return new Response(null, { status: 404 })

  try {
    const supabase = await createClient()
    const person = await getPerson(supabase)
    const body = Body.safeParse(await request.json().catch(() => null))
    if (!body.success) throw new Refusal("Please ask a question that isn't too long.", 400)

    const { data: documents, error } = await supabase
      .from("documents")
      .select("content")
      .order("created_at")
      .order("id")
      .limit(DOCUMENTS_PER_QUESTION)

    if (error) throw error
    if (documents.length === 0) throw new Refusal("Add a document first.", 400)

    const call = await reserve(person, "documents", documentQuestion(documents, body.data.question))
    const { text, cutOff } = await call.ask()

    return Response.json({ text, cutOff })
  } catch (error) {
    return refuse(error)
  }
}
