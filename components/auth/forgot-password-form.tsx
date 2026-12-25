"use client"

import { useState } from "react"
import Link from "next/link"

import { AuthCard } from "@/components/auth/auth-card"
import { CodeForm } from "@/components/auth/code-form"
import { EmailField, FormError, NewPasswordField, SubmitButton } from "@/components/auth/fields"
import { useSubmit } from "@/components/auth/use-submit"
import { finish, goTo, sendCode } from "@/lib/auth"

/** Email, then code, then a new password. People who were invited start here too. */
export function ForgotPasswordForm() {
  const [step, setStep] = useState<"email" | "code" | "password">("email")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const { busy, error, submit } = useSubmit()

  if (step === "code") {
    return (
      <CodeForm
        purpose="recovery"
        email={email}
        onBack={() => setStep("email")}
        onAccepted={async () => setStep("password")}
      />
    )
  }

  if (step === "password") {
    return (
      <AuthCard title="Choose a new password">
        <form
          className="space-y-5"
          onSubmit={submit(async () => {
            await finish(email, password)
            await goTo("/")
          })}
        >
          <input type="hidden" name="email" autoComplete="username" value={email} readOnly />
          <NewPasswordField label="New password" value={password} onChange={setPassword} autoFocus />
          <FormError>{error}</FormError>
          <SubmitButton busy={busy}>Save and sign in</SubmitButton>
        </form>
      </AuthCard>
    )
  }

  return (
    <AuthCard
      title="Set a new password"
      text="Enter your email address, and we'll send you a code. Were you invited? Then use the address that got the invitation."
      footer={
        <Link href="/sign-in" className="font-medium text-foreground underline underline-offset-4">
          Back to sign in
        </Link>
      }
    >
      <form
        className="space-y-5"
        onSubmit={submit(async () => {
          await sendCode("recovery", email)
          setStep("code")
        })}
      >
        <EmailField value={email} onChange={setEmail} autoFocus />
        <FormError>{error}</FormError>
        <SubmitButton busy={busy}>Send the code</SubmitButton>
      </form>
    </AuthCard>
  )
}
