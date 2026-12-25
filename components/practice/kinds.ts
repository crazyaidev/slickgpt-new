import type { Tone } from "@/components/game/parts"
import type { SessionView } from "@/lib/practice/sessions"

/** What the kinds of chats are called, and their colors. */
export const KINDS: Record<SessionView["kind"], { name: string; tone: Tone }> = {
  story: { name: "Story", tone: "sun" },
  rescue: { name: "Rescue", tone: "coral" },
  ping: { name: "Quick message", tone: "sky" },
  swap: { name: "Switch chairs", tone: "grape" },
}
