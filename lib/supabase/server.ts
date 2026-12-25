import { createServerClient } from "@supabase/ssr"
import type { SupabaseClient } from "@supabase/supabase-js"
import { cookies } from "next/headers"

import { SUPABASE_KEY, SUPABASE_URL } from "../accounts"
import type { Database } from "./database"

export type Supabase = SupabaseClient<Database>

/** For one request, as the person who sent it. The database only shows and changes this person's rows. */
export async function createClient(): Promise<Supabase> {
  const store = await cookies()

  return createServerClient<Database>(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (changed) => {
        try {
          for (const { name, value, options } of changed) store.set(name, value, options)
        } catch {
          // Pages can't set cookies. For them, proxy.ts has already renewed the session.
        }
      },
    },
  })
}
