"use client"

import { useState } from "react"

import { SettingsCard } from "@/components/account/settings-card"
import { FormError, NewPasswordField, PasswordField, SubmitButton } from "@/components/auth/fields"
import { useSubmit } from "@/components/auth/use-submit"
import { useToast } from "@/hooks/use-toast"
import { changePassword } from "@/lib/auth"

export function PasswordForm({ email }: { email: string }) {
  const [current, setCurrent] = useState("")
  const [password, setPassword] = useState("")
  const { busy, error, submit } = useSubmit()
  const { toast } = useToast()

  return (
    <SettingsCard title="Password" text="A new password also signs you out of all other devices.">
      <form
        className="space-y-5"
        onSubmit={submit(async () => {
          await changePassword(current, password)
          setCurrent("")
          setPassword("")
          toast({ title: "Password changed" })
        })}
      >
        {/* So that password managers know which account this is. */}
        <input type="hidden" name="email" autoComplete="username" value={email} readOnly />
        <PasswordField label="Current password" value={current} onChange={setCurrent} />
        <NewPasswordField label="New password" value={password} onChange={setPassword} />
        <FormError>{error}</FormError>
        <SubmitButton busy={busy} className="sm:w-auto sm:px-6">
          Change password
        </SubmitButton>
      </form>
    </SettingsCard>
  )
}
