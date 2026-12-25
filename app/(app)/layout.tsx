import type { ReactNode } from "react"
import { redirect } from "next/navigation"

import { WorkspaceLoader } from "@/components/workspace-loader"
import { ACCOUNTS } from "@/lib/accounts"
import type { OpenChats } from "@/lib/data/types"
import { loadWorkspace } from "@/lib/data/workspace"
import { createClient } from "@/lib/supabase/server"

/** Checks once who is asking, and loads what all pages in here need. */
export default async function AppLayout({ children }: { children: ReactNode }) {
  if (!ACCOUNTS) return <WorkspaceLoader>{children}</WorkspaceLoader>

  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()

  if (!data) redirect("/sign-in")

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("country, accepted_at, ui_state")
    .maybeSingle()

  if (error && error.message !== "blocked") throw new Error("The database doesn't answer.", { cause: error })
  // The account is blocked or deleted. The sign-in page says so.
  if (!profile) redirect("/sign-in")
  if (!profile.country || !profile.accepted_at) redirect("/welcome")

  const { sub, email = "", app_metadata } = data.claims
  const account = { id: sub, email, isAdmin: app_metadata?.role === "admin" }
  const workspace = await loadWorkspace(supabase, account, profile.ui_state as Partial<OpenChats>)

  return <WorkspaceLoader workspace={workspace}>{children}</WorkspaceLoader>
}
