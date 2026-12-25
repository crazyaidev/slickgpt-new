import type { Metadata, Viewport } from "next"
import { notFound } from "next/navigation"

import { PlayScreen } from "@/components/practice/play-screen"
import { ACCOUNTS } from "@/lib/accounts"
import { findChat } from "@/lib/practice/content"
import { describeChat, findSession } from "@/lib/practice/overview"
import { openPractice } from "@/lib/practice/server"
import { loadSession } from "@/lib/practice/sessions"

interface PageProps {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const story = findChat((await params).id)
  return { title: story ? `${story.client.name}: ${story.chat.title}` : "English practice" }
}

// On Android the page gets shorter when the keyboard opens, so the job stays visible.
export const viewport: Viewport = { interactiveWidget: "resizes-content" }

export default async function PlayPage({ params }: PageProps) {
  if (!ACCOUNTS) notFound()

  const { id: episode } = await params
  const { supabase, overview } = await openPractice()
  const about = describeChat(episode, overview.history)
  if (!about) notFound()

  const session = findSession(episode, overview)

  return (
    <PlayScreen
      key={episode}
      about={about}
      saved={session ? await loadSession(supabase, session) : null}
      next={overview.waiting.find((waiting) => waiting.episode !== episode)}
      more={overview.ping?.episode === episode ? undefined : overview.ping}
      language={overview.language}
    />
  )
}
