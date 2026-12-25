import type { NextRequest } from "next/server"
import { z } from "zod"

import { ACCOUNTS } from "@/lib/accounts"
import { getPerson, refuse, Refusal, reserve } from "@/lib/ai/allowance"
import { findLanguage } from "@/lib/practice/languages"
import { LONGEST_MESSAGE, sayItPlainly } from "@/lib/practice/play"
import {
  goBack,
  keepLine,
  loadSession,
  nameKiller,
  pick,
  reportUnfair,
  sendMessage,
  showHint,
  skip,
  startSession,
  turnAround,
} from "@/lib/practice/sessions"
import { createClient } from "@/lib/supabase/server"

/** In seconds. One message needs three answers from the AI. */
export const maxDuration = 60

const Text = z.string().trim().min(1).max(LONGEST_MESSAGE)
const Turn = z.int().min(1).max(12)
const id = z.uuid()

/** Every step of a chat in the English practice. */
const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("start"), episode: z.string().max(60) }),
  z.object({ action: z.literal("load"), id }),
  z.object({
    action: z.literal("message"),
    id,
    take: z.union([z.literal(1), z.literal(2)]),
    turn: Turn,
    text: Text,
    hunch: z.int().min(0).max(3).optional(),
  }),
  z.object({ action: z.literal("flip"), id }),
  z.object({ action: z.literal("back"), id, turn: Turn }),
  z.object({ action: z.literal("skip"), id }),
  z.object({ action: z.literal("killer"), id, message: z.int().min(0).max(20).nullable() }),
  z.object({ action: z.literal("pick"), id, message: z.int().min(0).max(2) }),
  z.object({ action: z.literal("hint"), id, step: z.int().min(1).max(3) }),
  z.object({ action: z.literal("keep"), id, text: Text }),
  z.object({ action: z.literal("report"), id, message: z.int().min(0).max(12), note: z.string().max(500) }),
  z.object({ action: z.literal("plain"), text: Text, translate: z.boolean() }),
])

export async function POST(request: NextRequest) {
  if (!ACCOUNTS) return new Response(null, { status: 404 })

  try {
    const supabase = await createClient()
    const person = await getPerson(supabase)
    const parsed = Body.safeParse(await request.json().catch(() => null))
    if (!parsed.success) throw new Refusal("The app sent something the server doesn't understand. Please load the page again.", 400)

    const body = parsed.data

    switch (body.action) {
      case "start": {
        const { data } = await supabase.auth.getClaims()
        const isAdmin = data?.claims.app_metadata?.role === "admin"
        return Response.json(await startSession(supabase, person, isAdmin, body.episode))
      }
      case "load":
        return Response.json(await loadSession(supabase, body.id))
      case "message":
        return Response.json(await sendMessage(supabase, person, body.id, body))
      case "flip":
        return Response.json(await turnAround(supabase, person, body.id))
      case "back":
        return Response.json(await goBack(supabase, body.id, body.turn))
      case "skip":
        return Response.json(await skip(supabase, person, body.id))
      case "killer":
        return Response.json(await nameKiller(supabase, body.id, body.message))
      case "pick":
        return Response.json(await pick(supabase, person, body.id, body.message))
      case "hint":
        return Response.json(await showHint(supabase, body.id, body.step))
      case "keep":
        return Response.json(await keepLine(supabase, person, body.id, body.text))
      case "report":
        await reportUnfair(supabase, body.id, body.message, body.note)
        return new Response(null, { status: 204 })
      case "plain": {
        const { data } = body.translate
          ? await supabase.from("practice_profiles").select("native_language").maybeSingle()
          : { data: null }
        const { meaning } = await sayItPlainly(
          body.text,
          async (question) => (await reserve(person, "practice", question)).ask(),
          findLanguage(data?.native_language)?.name,
        )
        return Response.json({ meaning })
      }
    }
  } catch (error) {
    return refuse(error)
  }
}
