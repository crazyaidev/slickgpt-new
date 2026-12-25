import { createClient } from "@supabase/supabase-js"

import { SUPABASE_URL } from "../accounts"
import type { Database } from "./database"

/**
 * With the secret key, the database shows and changes everybody's rows. Used in three places only: the AI allowance,
 * the admin page and deleting an account. Each of them has to check first who is asking.
 */
export function createAdminClient() {
  const key = process.env.SUPABASE_SECRET_KEY

  if (!key) throw new Error("The setting SUPABASE_SECRET_KEY is missing.")

  return createClient<Database>(SUPABASE_URL, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
}
