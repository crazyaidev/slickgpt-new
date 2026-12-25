import type { NextRequest } from "next/server"
import { z } from "zod"

import { getAdmin } from "@/lib/admin"
import { createAdminClient } from "@/lib/supabase/admin"

const Body = z.object({ id: z.uuid(), verdict: z.enum(["fair", "unfair"]) })

const refuse = (error: string, status: number) => Response.json({ error }, { status })

/** An admin has read what somebody sent with "That's unfair". */
export async function POST(request: NextRequest) {
  if (!(await getAdmin())) return new Response(null, { status: 404 })

  const parsed = Body.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return refuse("The app sent something the server doesn't understand. Please load the page again.", 400)

  const { id, verdict } = parsed.data
  const { error } = await createAdminClient().from("practice_reports").update({ verdict }).eq("id", id)

  if (error) {
    console.error("[Admin] practice report", error)
    return refuse("That didn't work. Please try again.", 502)
  }
  return new Response(null, { status: 204 })
}
