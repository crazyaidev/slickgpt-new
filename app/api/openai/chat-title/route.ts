import { NextResponse, type NextRequest } from "next/server"

import { askOpenAI } from "@/lib/ai/run"
import { titleFromQuestion, titleQuestion, toTitle } from "@/lib/chat-titles"

/** Only used while there are no accounts. With accounts, /api/chat makes the title. */
export async function POST(request: NextRequest) {
  const apiKey = request.headers.get("x-api-key")

  if (!apiKey?.startsWith("sk-")) {
    return NextResponse.json({ error: "Invalid or missing API key" }, { status: 401 })
  }

  const body = (await request.json().catch(() => null)) as { question?: unknown; answer?: unknown } | null
  const { question, answer } = body ?? {}

  if (typeof question !== "string" || typeof answer !== "string" || !question.trim() || !answer.trim()) {
    return NextResponse.json({ error: "Both the question and the answer are required." }, { status: 400 })
  }

  try {
    const { text } = await askOpenAI({ apiKey, ...titleQuestion(question, answer) })
    return NextResponse.json({ title: toTitle(text, question) })
  } catch (error) {
    console.warn("Using the first words of the question as the title:", (error as Error).message)
    return NextResponse.json({ title: titleFromQuestion(question) })
  }
}
