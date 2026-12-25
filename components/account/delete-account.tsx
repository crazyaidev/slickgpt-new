"use client"

import { useState } from "react"

import { SettingsCard } from "@/components/account/settings-card"
import { FormError, PasswordField, SubmitButton } from "@/components/auth/fields"
import { useSubmit } from "@/components/auth/use-submit"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { deleteAccount } from "@/lib/auth"

export function DeleteAccount({ email }: { email: string }) {
  const [password, setPassword] = useState("")
  const { busy, error, submit } = useSubmit()

  return (
    <SettingsCard title="Delete account" text="Deletes your account with all agents, chats and documents.">
      <Dialog>
        <DialogTrigger asChild>
          <Button variant="destructive" className="h-12 rounded-2xl px-6">
            Delete my account
          </Button>
        </DialogTrigger>
        <DialogContent className="rounded-[2rem]">
          <DialogHeader>
            <DialogTitle>Delete your account?</DialogTitle>
            <DialogDescription>
              Your agents, chats and documents go with it, and nobody can bring them back. If you want to keep a copy,
              download your data first.
            </DialogDescription>
          </DialogHeader>
          <form className="space-y-5" onSubmit={submit(() => deleteAccount(email, password))}>
            <PasswordField label="Your password" value={password} onChange={setPassword} />
            <FormError>{error}</FormError>
            <SubmitButton busy={busy} variant="destructive">
              Delete everything
            </SubmitButton>
          </form>
        </DialogContent>
      </Dialog>
    </SettingsCard>
  )
}
