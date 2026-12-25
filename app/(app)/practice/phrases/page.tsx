import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { AppShell } from "@/components/app-shell"
import { PhraseBook } from "@/components/practice/phrase-book"
import { PracticeBack } from "@/components/practice/practice-back"
import { ACCOUNTS } from "@/lib/accounts"
import { PHRASES } from "@/lib/practice/content"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = { title: "Phrase book" }

export default async function PhrasesPage() {
  if (!ACCOUNTS) notFound()

  const { data, error } = await (await createClient()).from("practice_lines").select("text, status")
  if (error) throw new Error("The database doesn't answer.", { cause: error })

  return (
    <AppShell title="Phrase book" description="What people really write, sorted by moment." action={<PracticeBack />}>
      <PhraseBook
        {...PHRASES}
        kept={data.map((line) => line.text)}
        active={data.filter((line) => line.status === "active").length}
      />
    </AppShell>
  )
}
