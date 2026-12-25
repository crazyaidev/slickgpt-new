"use client"

import { useCallback } from "react"

import { useToast } from "@/hooks/use-toast"
import { describe } from "@/lib/errors"

/**
 * Runs something that saves or deletes. Says "done" only after it has worked, and what went wrong otherwise.
 * Returns whether it has worked.
 */
export function useSave() {
  const { toast } = useToast()

  return useCallback(
    async (action: () => Promise<void>, done?: { title: string; description: string }) => {
      try {
        await action()
        if (done) toast(done)
        return true
      } catch (error) {
        toast({ title: "Not saved", description: describe(error), variant: "destructive" })
        return false
      }
    },
    [toast],
  )
}
