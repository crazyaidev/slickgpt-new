"use client"

import { startTransition, useEffect } from "react"
import { useRouter } from "next/navigation"
import { RefreshCw } from "lucide-react"

import { Robot } from "@/components/game/robot"
import { Button } from "@/components/ui/button"

interface ErrorPageProps {
  error: Error
  reset: () => void
}

/** Instead of a page that couldn't be built, for example because the database didn't answer. */
export default function ErrorPage({ error, reset }: ErrorPageProps) {
  const router = useRouter()

  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <main className="board flex min-h-dvh flex-col items-center justify-center gap-5 px-6 py-12 text-center text-foreground">
      <Robot seed="error" className="size-24" />
      <h1 className="font-display text-3xl">This page didn&apos;t load</h1>
      <p className="max-w-sm font-semibold leading-6 text-muted-foreground">
        What you&apos;ve saved is still there. Please try again in a moment.
      </p>
      <Button
        size="lg"
        onClick={() =>
          startTransition(() => {
            router.refresh()
            reset()
          })
        }
      >
        <RefreshCw />
        Try again
      </Button>
    </main>
  )
}
