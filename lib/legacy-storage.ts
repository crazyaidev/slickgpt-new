/** The names under which the app stores everything in the browser when there are no accounts. */
export const OLD_NAMES = {
  agents: "ai-agent-builder-agents",
  apiKeys: "ai-agent-builder-api-keys",
  chats: "ai-agent-builder-chats",
  openChats: "ai-agent-builder-chat-ui-state",
  knowledgeBases: "ai-agent-builder-knowledge-bases",
  documents: "ai-agent-builder-vector-documents",
} as const

/** Returns "empty" if there is nothing, or if it can't be read. */
export function read<T>(name: string, empty: T): T {
  try {
    return (JSON.parse(localStorage.getItem(name) ?? "null") as T | null) ?? empty
  } catch {
    return empty
  }
}
