import { ACCOUNTS } from "@/lib/accounts"
import { createAdminClient } from "@/lib/supabase/admin"
import { createClient } from "@/lib/supabase/server"

const FIVE_MINUTES = 5 * 60_000

/** Deletes the account of the person who asks, and with it everything they have stored. */
export async function DELETE() {
  if (!ACCOUNTS) return new Response(null, { status: 404 })

  // This asks Supabase itself. The session alone can't show that someone was blocked or signed out.
  const { data } = await (await createClient()).auth.getUser()
  const signedInAt = Date.parse(data.user?.last_sign_in_at ?? "")

  if (!data.user) return Response.json({ error: "Please sign in first." }, { status: 401 })
  if (!(Date.now() - signedInAt < FIVE_MINUTES)) {
    return Response.json({ error: "Please enter your password again." }, { status: 403 })
  }

  const { admin } = createAdminClient().auth
  const attempt = await admin.deleteUser(data.user.id)
  // If something was saved at the same moment, the first try can fail.
  const { error } = attempt.error ? await admin.deleteUser(data.user.id) : attempt

  if (error) {
    console.error("An account couldn't be deleted:", error)
    return Response.json({ error: "That didn't work. Please try again in a minute." }, { status: 500 })
  }

  return new Response(null, { status: 204 })
}
