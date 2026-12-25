import { ACCOUNTS } from "./accounts"
import { createClient } from "./supabase/server"

/**
 * The signed-in person, if they are an admin. Everyone else gets null, and has to see "page not found".
 * This asks Supabase itself, every time. The session alone can't show that an admin was blocked or lost the role.
 */
export async function getAdmin() {
  if (!ACCOUNTS) return null

  const { data } = await (await createClient()).auth.getUser()

  // People can't change this field themselves. supabase/README.md says how someone gets the role.
  return data.user?.app_metadata.role === "admin" ? data.user : null
}
