import type { ReactNode } from "react"
import { notFound } from "next/navigation"

import { Logo } from "@/components/game/logo"
import { ACCOUNTS } from "@/lib/accounts"

export default function AuthLayout({ children }: { children: ReactNode }) {
  if (!ACCOUNTS) notFound()

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      <Logo className="mb-8" />
      <div className="w-full max-w-md">{children}</div>
    </main>
  )
}
