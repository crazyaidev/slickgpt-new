import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { WelcomeForm } from "@/components/auth/welcome-form"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = { title: "Welcome" }

/** Asks for what an account needs and an invitation can't bring along. */
export default async function WelcomePage() {
  const supabase = await createClient()
  const { data: session } = await supabase.auth.getClaims()

  if (!session) redirect("/sign-in")

  const { data: profile } = await supabase.from("profiles").select("display_name, country, accepted_at").maybeSingle()

  if (!profile) redirect("/sign-in")
  if (profile.country && profile.accepted_at) redirect("/")

  return <WelcomeForm name={profile.display_name} country={profile.country ?? ""} />
}
