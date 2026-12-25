import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { SignInForm } from "@/components/auth/sign-in-form"
import { safePath } from "@/lib/auth"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = { title: "Sign in" }

interface SignInPageProps {
  searchParams: Promise<{ next?: string }>
}

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const next = safePath((await searchParams).next)
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()

  if (!data) return <SignInForm next={next} />

  const { data: profile, error } = await supabase.from("profiles").select("id").maybeSingle()

  if (profile) redirect(next)

  // The browser still holds a session, but the database refuses everything to a blocked account, and a deleted one has
  // no profile. The address says nothing about it, because then anyone could sign people out with a link.
  const ended = !error ? "deleted" : error.message === "blocked" ? "blocked" : undefined

  return <SignInForm next={next} ended={ended} />
}
