import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { AppShell } from "@/components/app-shell"
import { LineList } from "@/components/practice/line-list"
import { PracticeBack } from "@/components/practice/practice-back"
import { ACCOUNTS } from "@/lib/accounts"
import { nameOfMove } from "@/lib/practice/content"
import { loadComparisons } from "@/lib/practice/overview"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = { title: "My lines" }

export default async function LinesPage() {
  if (!ACCOUNTS) notFound()

  const supabase = await createClient()
  const [{ data, error }, comparisons] = await Promise.all([
    supabase.from("practice_lines").select().order("created_at", { ascending: false }),
    loadComparisons(supabase),
  ])
  if (error) throw new Error("The database doesn't answer.", { cause: error })

  return (
    <AppShell title="My lines" description="Lines you want to have ready when it counts." action={<PracticeBack />}>
      <LineList saved={data.map((line) => ({ ...line, skill: nameOfMove(line.move) }))} comparisons={comparisons} />
    </AppShell>
  )
}
