import { useState, type FormEvent } from "react"

import { useToast } from "@/hooks/use-toast"
import { describe } from "@/lib/errors"

/** Runs what a form does: locks the button meanwhile, and shows what went wrong. */
export function useSubmit(onError?: (text: string) => void) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  const submit = (work: () => Promise<unknown>) => async (event?: FormEvent) => {
    event?.preventDefault()
    setBusy(true)
    setError("")

    try {
      await work()
    } catch (reason) {
      const text = describe(reason)
      setError(text)
      onError?.(text)
    } finally {
      setBusy(false)
    }
  }

  return { busy, error, submit }
}

/** The same for long pages, where a message at the top would be out of sight: it pops up at the edge of the screen. */
export function useSubmitWithToast() {
  const { toast } = useToast()
  const { busy, submit } = useSubmit((text) => toast({ description: text, variant: "destructive", duration: 8000 }))

  return { busy, submit }
}
