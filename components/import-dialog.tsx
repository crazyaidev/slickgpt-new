"use client"

import { useEffect, useState } from "react"
import { Download } from "lucide-react"

import { FormError } from "@/components/auth/fields"
import { useSubmit } from "@/components/auth/use-submit"
import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Progress } from "@/components/ui/progress"
import { goTo } from "@/lib/auth"
import type { Account } from "@/lib/data/types"
import { copyOldData, describeOldData, forgetOldData, moveOldData, type Skipped } from "@/lib/import"
import { createClient } from "@/lib/supabase/client"
import { download } from "@/lib/utils"

/** Holds the session in which somebody said "Not now". At the next sign-in it asks again. */
const NOT_NOW = "import-not-now"

/** Offers to move what is still in this browser from the time before there were accounts. */
export function ImportDialog({ account }: { account: Account }) {
  const [found, setFound] = useState("")
  const [session, setSession] = useState("")
  const [progress, setProgress] = useState<number>()
  const [skipped, setSkipped] = useState<Skipped[]>()
  const { busy, error, submit } = useSubmit()

  useEffect(() => {
    const ask = async () => {
      const oldData = describeOldData()
      if (!oldData) return forget()

      const { data } = await createClient().auth.getClaims()
      const current = data?.claims.session_id ?? ""
      setSession(current)
      if (localStorage.getItem(NOT_NOW) !== current) setFound(oldData)
    }

    void ask()
  }, [])

  const forget = () => {
    forgetOldData()
    localStorage.removeItem(NOT_NOW)
    setFound("")
  }

  const copy = (
    <Button variant="ghost" className="rounded-2xl" onClick={() => download("old-data.json", copyOldData())}>
      <Download className="h-4 w-4" />
      Download a copy
    </Button>
  )

  if (skipped) {
    return (
      <AlertDialog open>
        <AlertDialogContent className="wrap-anywhere max-h-[90dvh] overflow-y-auto rounded-[2rem]">
          <AlertDialogHeader>
            <AlertDialogTitle>{skipped.length > 0 ? "Not everything could be moved" : "Everything is moved"}</AlertDialogTitle>
            <AlertDialogDescription>
              {skipped.length > 0
                ? "The rest is in your account now. These are still in this browser:"
                : `Your old data is now in ${account.email}, and no longer in this browser.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {skipped.length > 0 ? (
            <ul className="max-h-60 list-disc space-y-1 overflow-y-auto pl-5 text-sm">
              {skipped.map(({ name, reason }, index) => (
                <li key={index}>
                  {name[0].toUpperCase() + name.slice(1)}: {reason}
                </li>
              ))}
            </ul>
          ) : null}
          <div className="flex flex-wrap justify-end gap-2">
            {skipped.length > 0 ? copy : null}
            <Button className="rounded-2xl px-6" onClick={() => void goTo("/")}>
              Continue
            </Button>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    )
  }

  return (
    <AlertDialog open={found !== ""}>
      <AlertDialogContent className="wrap-anywhere max-h-[90dvh] overflow-y-auto rounded-[2rem]">
        <AlertDialogHeader>
          <AlertDialogTitle>Move your old data?</AlertDialogTitle>
          <AlertDialogDescription>
            We found {found} in this browser. Move everything into {account.email}?
          </AlertDialogDescription>
        </AlertDialogHeader>

        <FormError>{error}</FormError>

        {busy ? (
          <div className="space-y-2 text-sm text-muted-foreground">
            <Progress value={progress ?? 0} aria-label="Moving" />
            <p>Please keep this page open until it&apos;s done.</p>
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                className="h-12 flex-1 rounded-2xl"
                onClick={() =>
                  submit(async () => {
                    setSkipped(await moveOldData(createClient(), account.id, setProgress))
                    localStorage.removeItem(NOT_NOW)
                  })()
                }
              >
                Move everything
              </Button>
              <Button
                variant="outline"
                className="h-12 flex-1 rounded-2xl"
                onClick={() => {
                  localStorage.setItem(NOT_NOW, session)
                  setFound("")
                }}
              >
                Not now
              </Button>
            </div>
            <div className="flex flex-wrap justify-center gap-2 border-t border-border/70 pt-4">
              {copy}
              <Button
                variant="ghost"
                className="rounded-2xl text-destructive hover:text-destructive"
                onClick={() => {
                  if (confirm("Delete all of it from this browser? It isn't in any account, so it'd be gone for good.")) forget()
                }}
              >
                Not mine, delete everything
              </Button>
            </div>
          </>
        )}
      </AlertDialogContent>
    </AlertDialog>
  )
}
