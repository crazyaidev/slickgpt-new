"use client"

import { useRouter } from "next/navigation"
import { CalendarCheck, Flag, Repeat, Timer, Users } from "lucide-react"

import { AppShell } from "@/components/app-shell"
import { useSubmitWithToast } from "@/components/auth/use-submit"
import { Counter, EmptyState, Panel, Tag } from "@/components/game/parts"
import { Button } from "@/components/ui/button"
import { PlainError, readError } from "@/lib/errors"
import type { Database, Json } from "@/lib/supabase/database"

interface Report {
  id: string
  chat: string
  /** What a quick message was about. */
  about?: string
  message: string
  clientLine?: string
  labels: Json
  note: string | null
  created_at: string
}

interface PracticeReportsProps {
  /** The ones that nobody has read, oldest first. */
  reports: Report[]
  total: number
  numbers: Database["public"]["Functions"]["admin_practice_numbers"]["Returns"][number]
}

/** What the AI took a message for: "tone: blunt", "job: true" and so on. Cut, because anything could stand in the table. */
const toList = (labels: Json) =>
  labels && typeof labels === "object" && !Array.isArray(labels)
    ? Object.entries(labels)
        .slice(0, 12)
        .map(([name, value]) => `${name}: ${typeof value === "object" ? "…" : value}`.slice(0, 80))
    : []

export function PracticeReports({ reports, total, numbers }: PracticeReportsProps) {
  const { busy, submit } = useSubmitWithToast()
  const router = useRouter()

  const judge = (id: string, verdict: "fair" | "unfair") =>
    submit(async () => {
      const response = await fetch("/api/admin/practice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, verdict }),
      })
      if (!response.ok) throw new PlainError(await readError(response))
      router.refresh()
    })

  return (
    <AppShell
      title="Practice reports"
      description="Messages that people sent you with “That's unfair”. Never whole chats."
      contentClassName="max-w-5xl space-y-6"
    >
      <Panel className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Counter icon={Users} tone="mint" value={numbers.practised_this_week} label="Practiced this week" />
        <Counter icon={Repeat} tone="sky" value={numbers.opened_third_chat} label="Opened a third story" />
        <Counter icon={CalendarCheck} tone="sun" value={numbers.still_there_in_week_5} label="Still there after 4 weeks" />
        <Counter icon={Timer} tone="grape" value={numbers.minutes_per_chat ?? "–"} label="Minutes per story" />
      </Panel>

      {reports.length === 0 ? (
        <EmptyState icon={Flag} tone="mint" title="Nothing to read">
          When somebody taps “That&apos;s unfair” after a chat, their message shows up here.
        </EmptyState>
      ) : (
        <>
          <p className="text-sm font-bold text-muted-foreground">
            {total === 1 ? "1 message" : `${total} messages`} to read{total > reports.length ? `, the oldest ${reports.length} first` : ""}
          </p>
          <ul className="space-y-5">
            {reports.map((report) => (
              <li key={report.id} className="chunky wrap-anywhere space-y-4 rounded-3xl bg-card p-5">
                <p className="flex flex-wrap items-center justify-between gap-2 text-sm font-bold text-muted-foreground">
                  {report.chat}
                  <span>{new Date(report.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
                </p>
                {report.about ? <p className="text-sm font-semibold leading-6">{report.about}</p> : null}
                <p className="text-lg font-extrabold leading-7">{report.message}</p>
                {report.clientLine ? (
                  <p className="text-sm font-semibold leading-6">The client about it: {report.clientLine}</p>
                ) : null}
                {report.note ? (
                  <p className="rounded-2xl bg-sun-soft px-4 py-3 text-sm font-bold leading-6 text-sun-ink">
                    What they meant: {report.note}
                  </p>
                ) : null}
                <div className="flex flex-wrap gap-2">
                  {toList(report.labels).map((label, index) => (
                    <Tag key={index} tone="grape">
                      {label}
                    </Tag>
                  ))}
                </div>
                <div className="flex flex-wrap gap-3 border-t-2 border-dashed pt-4">
                  <Button variant="mint" disabled={busy} onClick={judge(report.id, "fair")}>
                    The game was fair
                  </Button>
                  <Button variant="coral" disabled={busy} onClick={judge(report.id, "unfair")}>
                    The game was unfair
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </AppShell>
  )
}
