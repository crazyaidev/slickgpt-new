"use client"

import { useEffect, useState, type ReactNode } from "react"
import dynamic from "next/dynamic"
import { Loader2 } from "lucide-react"

import { ACCOUNTS } from "@/lib/accounts"
import { goTo } from "@/lib/auth"
import { loadFromBrowser } from "@/lib/data/browser"
import type { Workspace } from "@/lib/data/types"
import { OLD_NAMES } from "@/lib/legacy-storage"
import { useStore } from "@/lib/store"
import { createClient } from "@/lib/supabase/client"

/** Only loaded where it's needed, because it brings a lot of code. */
const ImportDialog = dynamic(() => import("@/components/import-dialog").then((module) => module.ImportDialog))

interface WorkspaceLoaderProps {
  /** What the server has loaded. Missing while there are no accounts: everything is then in this browser. */
  workspace?: Workspace
  children: ReactNode
}

/** Hands the first data to the store. */
export function WorkspaceLoader({ workspace, children }: WorkspaceLoaderProps) {
  const loaded = useStore((state) => state.loaded)
  const [hasOldData, setHasOldData] = useState(false)

  useEffect(() => {
    useStore.getState().start(workspace ?? loadFromBrowser())
    // Only the first data counts. After that, the store knows more than the server did.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (ACCOUNTS) {
      // Nothing uses the old keys any more, so they shouldn't lie around.
      localStorage.removeItem(OLD_NAMES.apiKeys)
      setHasOldData(Object.values(OLD_NAMES).some((name) => localStorage.getItem(name)))

      // This also hears what happens in other tabs.
      const { data } = createClient().auth.onAuthStateChange((event, session) => {
        if (event === "SIGNED_OUT") return void goTo("/sign-in")
        // Somebody else signed in there. What is saved here would now go into their account.
        if (session && session.user.id !== useStore.getState().account?.id) void goTo("/")
      })
      return () => data.subscription.unsubscribe()
    }

    // Shows what another tab has saved.
    const reload = ({ key }: StorageEvent) => {
      if (useStore.getState().answeringChatId) return

      // Only what has changed, because open forms start again when the agents are replaced.
      if (key === OLD_NAMES.agents) useStore.setState({ agents: loadFromBrowser().agents })
      if (key === OLD_NAMES.chats) useStore.setState({ chatSessions: loadFromBrowser().chats })
    }
    window.addEventListener("storage", reload)
    return () => window.removeEventListener("storage", reload)
  }, [])

  if (ACCOUNTS && !loaded) {
    return (
      <div className="flex h-dvh items-center justify-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" aria-label="Loading" />
      </div>
    )
  }

  return (
    <>
      {children}
      {hasOldData && workspace?.account ? <ImportDialog account={workspace.account} /> : null}
    </>
  )
}
