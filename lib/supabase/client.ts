import { createBrowserClient } from "@supabase/ssr"

import { SUPABASE_KEY, SUPABASE_URL } from "../accounts"
import type { Database } from "./database"

/**
 * For the browser. Returns the same client every time.
 * Call it inside effects and event handlers: at the top of a file it breaks the build when the settings are missing.
 */
export const createClient = () => createBrowserClient<Database>(SUPABASE_URL, SUPABASE_KEY)
