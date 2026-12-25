"use client"

import { useEffect, useState } from "react"

import { AuthCard } from "@/components/auth/auth-card"
import { CodeField, FormError, SubmitButton } from "@/components/auth/fields"
import { useSubmit } from "@/components/auth/use-submit"
import { Button } from "@/components/ui/button"
import { enterCode, sendCode, type CodeFor } from "@/lib/auth"

const WAIT_SECONDS = 60

interface CodeFormProps {
  purpose: CodeFor
  email: string
  /** Called once the code is accepted. */
  onAccepted: () => Promise<unknown>
  onBack: () => void
}

/** The box for the code from the email. */
export function CodeForm({ purpose, email, onAccepted, onBack }: CodeFormProps) {
  const [code, setCode] = useState("")
  const [accepted, setAccepted] = useState(false)
  const [wait, setWait] = useState(WAIT_SECONDS)
  const { busy, error, submit } = useSubmit()

  useEffect(() => {
    if (wait === 0) return
    const timer = setTimeout(() => setWait(wait - 1), 1000)
    return () => clearTimeout(timer)
  }, [wait])

  const send = submit(async () => {
    // A code works only once. If a later step fails, that step alone is tried again.
    if (!accepted) await enterCode(purpose, email, code)
    setAccepted(true)
    await onAccepted()
  })

  const sendAgain = submit(async () => {
    await sendCode(purpose, email)
    setWait(WAIT_SECONDS)
  })

  return (
    <AuthCard
      title="Check your email"
      text={
        <>
          If everything is right, <span className="font-medium text-foreground">{email}</span> gets an email with a code
          within a minute. {purpose === "signup" ? "If you already have an account, sign in or reset your password." : null}
        </>
      }
      footer={
        <Button variant="link" onClick={onBack} disabled={busy}>
          Use another email address
        </Button>
      }
    >
      <form onSubmit={send} className="space-y-5">
        <CodeField value={code} onChange={setCode} autoFocus disabled={accepted} />
        <FormError>{error}</FormError>
        <SubmitButton busy={busy}>Continue</SubmitButton>
        <Button
          type="button"
          variant="ghost"
          className="w-full rounded-2xl"
          disabled={busy || accepted || wait > 0}
          onClick={() => sendAgain()}
        >
          {wait > 0 ? `No email? Ask for a new code in ${wait} s` : "Send a new code"}
        </Button>
      </form>
    </AuthCard>
  )
}
