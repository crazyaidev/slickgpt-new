"use client"

import { useState } from "react"

import { SettingsCard } from "@/components/account/settings-card"
import { CodeField, EmailField, FormError, PasswordField, SubmitButton } from "@/components/auth/fields"
import { useSubmit } from "@/components/auth/use-submit"
import { Button } from "@/components/ui/button"
import { enterEmailChangeCode, goTo, requestEmailChange, signIn } from "@/lib/auth"

/** Needs a code from both addresses, so that nobody can take an account over or give it away by mistake. */
export function EmailForm({ email }: { email: string }) {
  const [newEmail, setNewEmail] = useState("")
  const [password, setPassword] = useState("")
  const [sent, setSent] = useState(false)
  const [oldCode, setOldCode] = useState("")
  const [newCode, setNewCode] = useState("")
  const [oldAccepted, setOldAccepted] = useState(false)
  const [newAccepted, setNewAccepted] = useState(false)
  const { busy, error, submit } = useSubmit()

  if (!sent) {
    return (
      <SettingsCard title="Email" text={`You sign in with ${email}.`}>
        <form
          className="space-y-5"
          onSubmit={submit(async () => {
            await requestEmailChange(email, newEmail, password)
            setSent(true)
          })}
        >
          <EmailField label="New email" value={newEmail} onChange={setNewEmail} />
          <PasswordField label="Current password" value={password} onChange={setPassword} />
          <FormError>{error}</FormError>
          <SubmitButton busy={busy} className="sm:w-auto sm:px-6">
            Change email
          </SubmitButton>
        </form>
      </SettingsCard>
    )
  }

  return (
    <SettingsCard
      title="Check both mailboxes"
      text={`If ${newEmail} can be used, both addresses get a code within a minute. Until you enter both, you keep signing in with ${email}.`}
    >
      <form
        className="space-y-5"
        onSubmit={submit(async () => {
          // A code works only once. If a later step fails, only that step is tried again.
          if (!oldAccepted) await enterEmailChangeCode(email, oldCode)
          setOldAccepted(true)
          if (!newAccepted) await enterEmailChangeCode(newEmail, newCode)
          setNewAccepted(true)
          // A session that began with a code never asks for the current password. So this starts a normal one.
          await signIn(newEmail, password)
          await goTo("/settings")
        })}
      >
        <CodeField label={`Code sent to ${email}`} value={oldCode} onChange={setOldCode} disabled={oldAccepted} />
        <CodeField label={`Code sent to ${newEmail}`} value={newCode} onChange={setNewCode} disabled={newAccepted} />
        <FormError>{error}</FormError>
        <div className="flex flex-wrap gap-3">
          <SubmitButton busy={busy} className="sm:w-auto sm:px-6">
            Confirm
          </SubmitButton>
          <Button
            type="button"
            variant="ghost"
            className="h-12 rounded-2xl"
            disabled={busy || newAccepted}
            onClick={() => {
              setSent(false)
              setOldAccepted(false)
              setOldCode("")
              setNewCode("")
            }}
          >
            Back
          </Button>
        </div>
      </form>
    </SettingsCard>
  )
}
