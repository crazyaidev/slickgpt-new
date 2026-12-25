import { Suspense } from "react"

import { Dashboard } from "@/components/dashboard"
import { WaitingCard, WaitingCardPlaceholder } from "@/components/practice/waiting-card"
import { ACCOUNTS } from "@/lib/accounts"

export default function DashboardPage() {
  if (!ACCOUNTS) return <Dashboard />

  return (
    <Dashboard
      practice={
        <Suspense fallback={<WaitingCardPlaceholder />}>
          <WaitingCard />
        </Suspense>
      }
    />
  )
}
