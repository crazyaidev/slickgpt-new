"use client"

import { useState } from "react"

import { AuthCard } from "@/components/auth/auth-card"
import { ConsentField, CountryField, Field, FormError, SubmitButton } from "@/components/auth/fields"
import { useSubmit } from "@/components/auth/use-submit"
import { Button } from "@/components/ui/button"
import { goTo, signOut } from "@/lib/auth"
import { browserTimeZone, saveProfile } from "@/lib/data/profile"

export function WelcomeForm(known: { name: string; country: string }) {
  const [name, setName] = useState(known.name)
  const [country, setCountry] = useState(known.country)
  const [accepted, setAccepted] = useState(false)
  const { busy, error, submit } = useSubmit()

  return (
    <AuthCard
      title="Welcome"
      text="Two things before you start."
      footer={
        <Button variant="link" disabled={busy} onClick={() => submit(signOut)()}>
          Sign out
        </Button>
      }
    >
      <form
        className="space-y-5"
        onSubmit={submit(async () => {
          await saveProfile({ displayName: name.trim(), country, timeZone: browserTimeZone(), accepted: true })
          await goTo("/")
        })}
      >
        <Field label="Name" autoComplete="name" required maxLength={80} value={name} onChange={setName} />
        <CountryField value={country} onChange={setCountry} />
        <ConsentField checked={accepted} onChange={setAccepted} />
        <FormError>{error}</FormError>
        <SubmitButton busy={busy}>Start</SubmitButton>
      </form>
    </AuthCard>
  )
}
