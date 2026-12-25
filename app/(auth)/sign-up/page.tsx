import type { Metadata } from "next"
import Link from "next/link"

import { AuthCard } from "@/components/auth/auth-card"
import { SignUpForm } from "@/components/auth/sign-up-form"
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/accounts"

export const metadata: Metadata = { title: "Create account" }

/** Whether strangers may sign up is a switch in Supabase ("Allow new users to sign up"). */
const isOpen = () =>
  fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_KEY }, cache: "no-store" })
    .then((response) => response.json())
    .then((settings: { disable_signup?: boolean }) => !settings.disable_signup)
    // If it is closed after all, the form says so when it is sent.
    .catch(() => true)

export default async function SignUpPage() {
  if (await isOpen()) return <SignUpForm />

  return (
    <AuthCard title="By invitation only" text="At the moment you can only join if someone has invited you.">
      <p className="text-sm leading-6">
        You have an invitation?{" "}
        <Link href="/forgot-password" className="font-medium underline underline-offset-4">
          Set your password
        </Link>{" "}
        with the email address that was invited. You already have an account?{" "}
        <Link href="/sign-in" className="font-medium underline underline-offset-4">
          Sign in
        </Link>
      </p>
    </AuthCard>
  )
}
