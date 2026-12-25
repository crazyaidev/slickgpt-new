import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { PracticeReports } from "@/components/admin/practice-reports"
import { getAdmin } from "@/lib/admin"
import { findChat } from "@/lib/practice/content"
import { createAdminClient } from "@/lib/supabase/admin"

export const metadata: Metadata = { title: "Practice reports" }

const PER_PAGE = 50
/** The app sends less. But people could also write to the table without the app. */
const LONGEST_LINE = 600

/** Quick messages have no title of their own. What the client wrote, or the job, shows which one it was. */
function describeChat(episode: string | null) {
  const story = findChat(episode ?? "")
  if (!story) return { chat: "A chat that isn't there any more" }

  const { client, chat } = story
  return {
    chat: `${client.name}: ${chat.title}`,
    about: chat.kind === "ping" ? chat.opening.join(" / ") || chat.briefing.job : undefined,
  }
}

export default async function PracticeReportsPage() {
  if (!(await getAdmin())) notFound()

  const supabase = createAdminClient()
  const [reports, numbers] = await Promise.all([
    supabase
      .from("practice_reports")
      .select("id, episode_id, message, client_line, labels, note, created_at", { count: "exact" })
      .is("verdict", null)
      .order("created_at")
      .limit(PER_PAGE),
    supabase.rpc("admin_practice_numbers").single(),
  ])
  if (reports.error || numbers.error) {
    throw new Error("The database doesn't answer.", { cause: reports.error ?? numbers.error })
  }

  return (
    <PracticeReports
      reports={reports.data.map(({ episode_id, client_line, ...report }) => ({
        ...report,
        ...describeChat(episode_id),
        clientLine: client_line?.slice(0, LONGEST_LINE),
      }))}
      total={reports.count ?? 0}
      numbers={numbers.data}
    />
  )
}
