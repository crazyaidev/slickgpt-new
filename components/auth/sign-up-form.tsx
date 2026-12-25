"use client"

import { useState } from "react"
import Link from "next/link"

import { AuthCard } from "@/components/auth/auth-card"
import { CodeForm } from "@/components/auth/code-form"
import {
  ConsentField,
  CountryField,
  EmailField,
  Field,
  FormError,
  NewPasswordField,
  SubmitButton,
} from "@/components/auth/fields"
import { useSubmit } from "@/components/auth/use-submit"
import { finish, goTo, signUp } from "@/lib/auth"
import { browserTimeZone } from "@/lib/data/profile"

export function SignUpForm() {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [country, setCountry] = useState("")
  const [accepted, setAccepted] = useState(false)
  const [sent, setSent] = useState(false)
  const { busy, error, submit } = useSubmit()

  if (sent) {
    return (
      <CodeForm
        purpose="signup"
        email={email}
        onBack={() => setSent(false)}
        onAccepted={async () => {
          await finish(email, password, {
            displayName: name.trim(),
            country,
            timeZone: browserTimeZone(),
            accepted: true,
          })
          await goTo("/")
        }}
      />
    )
  }

  return (
    <AuthCard
      title="Create account"
      footer={
        <>
          You already have one?{" "}
          <Link href="/sign-in" className="font-medium text-foreground underline underline-offset-4">
            Sign in
          </Link>
        </>
      }
    >
      <form
        className="space-y-5"
        onSubmit={submit(async () => {
          await signUp(email, password, name.trim())
          setSent(true)
        })}
      >
        <Field label="Name" autoComplete="name" required maxLength={80} value={name} onChange={setName} autoFocus />
        <EmailField value={email} onChange={setEmail} />
        <NewPasswordField value={password} onChange={setPassword} />
        <CountryField value={country} onChange={setCountry} />
        <ConsentField checked={accepted} onChange={setAccepted} />
        <FormError>{error}</FormError>
        <SubmitButton busy={busy}>Create account</SubmitButton>
      </form>
    </AuthCard>
  )
}
