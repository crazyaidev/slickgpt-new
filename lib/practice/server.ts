import { redirect } from "next/navigation"

import { createClient } from "../supabase/server"
import { loadOverview } from "./overview"

/** What every page of the English practice needs. */
export async function openPractice() {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  if (!data) redirect("/sign-in")

  const { sub, app_metadata } = data.claims
  return { supabase, overview: await loadOverview(supabase, { id: sub, isAdmin: app_metadata?.role === "admin" }) }
}
