import { useState, type FormEvent } from "react"

import { describe } from "@/lib/errors"

/** Runs what a form does: locks the button meanwhile, and shows what went wrong. */
export function useSubmit() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  const submit = (work: () => Promise<unknown>) => async (event?: FormEvent) => {
    event?.preventDefault()
    setBusy(true)
    setError("")

    try {
      await work()
    } catch (reason) {
      setError(describe(reason))
    } finally {
      setBusy(false)
    }
  }

  return { busy, error, submit }
}
