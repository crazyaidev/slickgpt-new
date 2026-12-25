import type { Supabase } from "../supabase/server"
import { everyRow } from "./rows"

/** Every table with something about the person, and the columns that put its rows in order. */
const TABLES = {
  profiles: ["id"],
  ai_usage: ["month"],
  agents: ["id"],
  chat_sessions: ["id"],
  messages: ["chat_id", "position"],
  knowledge_bases: ["id"],
  documents: ["id"],
  practice_profiles: ["user_id"],
  practice_sessions: ["id"],
  practice_turns: ["session_id", "take", "turn"],
  practice_lines: ["id"],
  practice_reports: ["id"],
} as const

/** Everything the app has stored about the signed-in person. */
export async function loadEverything(supabase: Supabase) {
  const tables = Object.entries(TABLES) as Array<[keyof typeof TABLES, readonly string[]]>

  return Object.fromEntries(
    await Promise.all(
      tables.map(async ([table, order]) => {
        const rows = await everyRow<object>((from, to) =>
          order.reduce((query, column) => query.order(column), supabase.from(table).select()).range(from, to),
        )
        return [table, rows] as const
      }),
    ),
  )
}
