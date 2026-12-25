"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"

import { changeUser, isBlocked, toName, type User } from "@/components/admin/user-list"
import { Field, FormError, SubmitButton } from "@/components/auth/fields"
import { useSubmit } from "@/components/auth/use-submit"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { useToast } from "@/hooks/use-toast"

export function ManageUser({ user, isMe }: { user: User; isMe: boolean }) {
  const [open, setOpen] = useState(false)
  const [allowance, setAllowance] = useState(String(user.ai_allowance_cents / 100))
  const [typedEmail, setTypedEmail] = useState("")
  const { busy, error, submit } = useSubmit()
  const { toast } = useToast()
  const router = useRouter()
  const blocked = isBlocked(user)

  const change = (what: object, done: string) =>
    submit(async () => {
      await changeUser({ id: user.id, ...what })
      toast({ title: done, description: user.email })
      setOpen(false)
      router.refresh()
    })

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="rounded-2xl" aria-label={`Manage ${user.email}`}>
          Manage
        </Button>
      </DialogTrigger>
      <DialogContent className="wrap-anywhere max-h-[90dvh] overflow-y-auto rounded-[2rem]">
        <DialogHeader>
          <DialogTitle>{user.email}</DialogTitle>
          <DialogDescription>{toName(user)}</DialogDescription>
        </DialogHeader>

        <FormError>{error}</FormError>

        <form
          className="space-y-4"
          onSubmit={change({ action: "allowance", cents: Math.round(Number(allowance) * 100) }, "Limit saved")}
        >
          <Field
            label="AI per month, in dollars"
            type="number"
            min={0}
            max={1000}
            step={0.01}
            required
            value={allowance}
            onChange={setAllowance}
            hint="Counts at once, also for this month."
          />
          <SubmitButton busy={busy} variant="outline">
            Save limit
          </SubmitButton>
        </form>

        {isMe ? null : (
          <>
            <div className="space-y-2 border-t border-border/70 pt-5">
              <Button
                variant="outline"
                className="h-12 w-full rounded-2xl"
                disabled={busy}
                onClick={() => change({ action: "block", blocked: !blocked }, blocked ? "Unblocked" : "Blocked")()}
              >
                {blocked ? "Unblock" : "Block"}
              </Button>
              <p className="text-xs text-muted-foreground">
                {blocked
                  ? "Lets them in again. Everything they had stored is still there."
                  : "Shuts them out at once. Everything they have stored stays."}
              </p>
            </div>

            <form
              className="space-y-4 border-t border-border/70 pt-5"
              onSubmit={change({ action: "delete", email: typedEmail }, "Account deleted")}
            >
              <Field
                label="To delete this account, type its email address"
                autoComplete="off"
                required
                value={typedEmail}
                onChange={setTypedEmail}
                hint="Deletes everything in it too. Nobody can bring it back."
              />
              <SubmitButton busy={busy} variant="destructive">
                Delete account
              </SubmitButton>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
