import type { NextRequest } from "next/server"
import { z } from "zod"

import { getAdmin } from "@/lib/admin"
import { createAdminClient } from "@/lib/supabase/admin"

const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("invite"), email: z.email().max(254) }),
  z.object({ action: z.literal("allowance"), id: z.uuid(), cents: z.int().min(0).max(100_000) }),
  z.object({ action: z.literal("block"), id: z.uuid(), blocked: z.boolean() }),
  z.object({ action: z.literal("delete"), id: z.uuid(), email: z.string().max(254) }),
])

/** Supabase wants an end for every block. This one is 100 years away. */
const FOREVER = "876000h"

const refuse = (error: string, status = 400) => Response.json({ error }, { status })

/** What an admin can do with an account. Never shows or changes what is stored in it. */
export async function POST(request: NextRequest) {
  const me = await getAdmin()
  if (!me) return new Response(null, { status: 404 })

  const parsed = Body.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return refuse("Please check what you've entered.")

  const body = parsed.data
  const supabase = createAdminClient()
  const { admin } = supabase.auth

  const failed = (error: unknown) => {
    console.error("[Admin]", body.action, error)
    return refuse("That didn't work. Please try again.", 502)
  }

  if (body.action === "invite") {
    const { error } = await admin.inviteUserByEmail(body.email)

    if (error?.code === "email_exists") return refuse("This address already has an account.")
    if (error?.code === "over_email_send_rate_limit") {
      return refuse("The app has sent too many emails in the last hour. Please try again later.")
    }
    return error ? failed(error) : new Response(null, { status: 204 })
  }

  if (body.action === "allowance") {
    const { data, error } = await supabase
      .from("profiles")
      .update({ ai_allowance_cents: body.cents })
      .eq("id", body.id)
      .select("id")

    if (error) return failed(error)
    return data.length > 0 ? new Response(null, { status: 204 }) : refuse("This account isn't there any more.", 404)
  }

  if (body.id === me.id) return refuse("You can't block or delete your own account here.")

  if (body.action === "block") {
    const { error } = await admin.updateUserById(body.id, { ban_duration: body.blocked ? FOREVER : "none" })
    return error ? failed(error) : new Response(null, { status: 204 })
  }

  const { data, error } = await admin.getUserById(body.id)
  if (error) return error.status === 404 ? refuse("This account isn't there any more.", 404) : failed(error)
  if (data.user.email?.toLowerCase() !== body.email.trim().toLowerCase()) {
    return refuse("This isn't the email address of the account.")
  }

  const attempt = await admin.deleteUser(body.id)
  // If something was saved at the same moment, the first try can fail.
  const result = attempt.error ? await admin.deleteUser(body.id) : attempt
  return result.error ? failed(result.error) : new Response(null, { status: 204 })
}
