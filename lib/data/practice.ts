// What the browser changes in the English practice by itself: drafts, settings and the kept lines.
import { newLine } from "../practice/rules"
import { createClient } from "../supabase/client"
import type { Database } from "../supabase/database"

export type KeptLine = Database["public"]["Tables"]["practice_lines"]["Row"]

/** Typed, but not sent yet. Losing a draft is no reason for an error message. */
export async function saveDraft(sessionId: string, draft: string) {
  await createClient().from("practice_sessions").update({ draft }).eq("id", sessionId).eq("status", "active")
}

export interface PracticeSettings {
  daysAWeek: number
  /** A code from lib/practice/languages.ts. */
  language: string | null
  swapUsesMine: boolean
}

export async function savePracticeSettings(person: string, { daysAWeek, language, swapUsesMine }: PracticeSettings) {
  const { error } = await createClient()
    .from("practice_profiles")
    .upsert({ user_id: person, days_a_week: daysAWeek, native_language: language, swap_uses_mine: swapUsesMine })

  if (error) throw error
}

async function changeLine(id: string, changes: Partial<KeptLine>) {
  const { data, error } = await createClient().from("practice_lines").update(changes).eq("id", id).select().single()

  if (error) throw error
  return data
}

/** Out of the way, but not lost. */
export const putAside = (line: KeptLine) => changeLine(line.id, { status: "parked" })

/** Back into practice, from the start. The dots stay. */
export const takeBack = (line: KeptLine) =>
  changeLine(line.id, { status: "active", step: 0, misses: 0, due_at: new Date(newLine(Date.now()).dueAt).toISOString() })

export const markAsUsed = (line: KeptLine) => changeLine(line.id, { used_for_real: Math.min(line.used_for_real + 1, 9999) })

export async function deleteLine(id: string) {
  const { error } = await createClient().from("practice_lines").delete().eq("id", id)

  if (error) throw error
}

/** A line from the phrase book. Returns false if it's in the collection already. */
export async function addPhrase(text: string, move: string) {
  const { error } = await createClient().from("practice_lines").insert({ text, example: text, move, source: "own" })

  if (error && error.code !== "23505") throw error
  return !error
}
