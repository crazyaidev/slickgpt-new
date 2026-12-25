"use client"

import { useEffect, useState } from "react"
import Link from "next/link"

import { AuthCard } from "@/components/auth/auth-card"
import { CodeForm } from "@/components/auth/code-form"
import { EmailField, FormError, PasswordField, SubmitButton } from "@/components/auth/fields"
import { useSubmit } from "@/components/auth/use-submit"
import { finish, goTo, signIn } from "@/lib/auth"
import { describe } from "@/lib/errors"
import { createClient } from "@/lib/supabase/client"

interface SignInFormProps {
  next: string
  /** What has happened to the account that is still signed in here. */
  ended?: "blocked" | "deleted"
}

export function SignInForm({ next, ended }: SignInFormProps) {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [needsCode, setNeedsCode] = useState(false)
  const { busy, error, submit } = useSubmit()

  useEffect(() => {
    if (ended) void createClient().auth.signOut({ scope: "local" })
  }, [ended])

  if (needsCode) {
    return (
      <CodeForm
        purpose="signup"
        email={email}
        onBack={() => setNeedsCode(false)}
        onAccepted={async () => {
          await finish(email, password)
          await goTo(next)
        }}
      />
    )
  }

  return (
    <AuthCard
      title="Sign in"
      text={ended === "deleted" ? "Your account is deleted, with everything in it." : undefined}
      footer={
        <>
          New here?{" "}
          <Link href="/sign-up" className="font-medium text-foreground underline underline-offset-4">
            Create an account
          </Link>
        </>
      }
    >
      <form
        className="space-y-5"
        onSubmit={submit(async () => {
          if (await signIn(email, password)) await goTo(next)
          setNeedsCode(true)
        })}
      >
        <EmailField value={email} onChange={setEmail} autoFocus />
        <PasswordField value={password} onChange={setPassword} />
        <FormError>{error || (ended === "blocked" && !email ? describe({ code: "user_banned" }) : "")}</FormError>
        <SubmitButton busy={busy}>Sign in</SubmitButton>
        <p className="text-center text-sm">
          <Link href="/forgot-password" className="text-muted-foreground underline underline-offset-4">
            Forgot password?
          </Link>
        </p>
      </form>
    </AuthCard>
  )
}
