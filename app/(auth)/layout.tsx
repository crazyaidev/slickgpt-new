import type { ReactNode } from "react"
import { notFound } from "next/navigation"
import { Bot } from "lucide-react"

import { ACCOUNTS } from "@/lib/accounts"

export default function AuthLayout({ children }: { children: ReactNode }) {
  if (!ACCOUNTS) notFound()

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-background px-4 py-10">
      <div className="mb-8 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
          <Bot className="h-5 w-5 text-primary-foreground" />
        </div>
        <span className="text-lg font-semibold">SlickGPT</span>
      </div>
      <div className="w-full max-w-md">{children}</div>
    </main>
  )
}
