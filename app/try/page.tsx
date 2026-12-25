import type { Metadata, Viewport } from "next"
import { notFound } from "next/navigation"

import { isInvited } from "./codes"
import { TryGame } from "./try-game"

// Step 2 of the plan: two test chats for five freelancers, without accounts. Deleted before the accounts open.

export const metadata: Metadata = {
  title: "Two chats with Dan",
  description: "A short test.",
  robots: { index: false, follow: false },
}

// On Android the page gets shorter when the keyboard opens, so the facts stay visible.
export const viewport: Viewport = { interactiveWidget: "resizes-content" }

interface TryPageProps {
  searchParams: Promise<{ code?: string | string[]; open?: string | string[] }>
}

export default async function TryPage({ searchParams }: TryPageProps) {
  const { code, open } = await searchParams

  if (!isInvited(code)) notFound()

  // With &open=both the second chat doesn't wait for the next day. That's for the owner's own tests.
  return <TryGame code={code} owner={open === "both"} />
}
