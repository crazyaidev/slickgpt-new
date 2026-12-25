"use client"

import type { ReactNode } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowRight, Bot, Database, KeyRound, MessageSquare, Plus } from "lucide-react"

import { AppShell } from "@/components/app-shell"
import { CreateAgentDialog } from "@/components/agents/create-agent-dialog"
import { Counter, Panel, PanelTitle, Tag, Tile } from "@/components/game/parts"
import { Robot } from "@/components/game/robot"
import { Button } from "@/components/ui/button"
import { ACCOUNTS } from "@/lib/accounts"
import { byLatest, useStore } from "@/lib/store"
import { cn } from "@/lib/utils"

const row =
  "flex w-full items-center gap-3 rounded-2xl border-2 bg-field p-3 text-left outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring"

/** "practice" is the card of the English practice. It comes from the server, a moment later than the rest. */
export function Dashboard({ practice }: { practice?: ReactNode }) {
  const router = useRouter()
  const { agents, chatSessions, setCurrentAgentId, setCurrentChatId } = useStore()

  const recentChats = [...chatSessions].sort(byLatest).slice(0, 5)
  const activeKnowledgeConnections = agents.filter((agent) => agent.knowledgeBaseId).length

  const openChat = (agentId: string, chatId?: string) => {
    if (chatId) setCurrentChatId(chatId)
    else setCurrentAgentId(agentId)
    router.push("/chat")
  }

  return (
    <AppShell
      title="Dashboard"
      description="Pick your next move: practice, chat, or train your assistants."
      action={<CreateAgentDialog />}
    >
      <div className="space-y-6">
        <section className={cn("grid gap-6", practice && "xl:grid-cols-2")}>
          {practice}

          <Panel className="flex flex-col justify-between gap-6">
            <div className="flex items-start gap-4">
              <Robot seed={agents[0]?.id ?? "SlickGPT"} className="size-20 motion-safe:animate-bob" />
              <div className="min-w-0">
                <Tag tone="sky">Your team</Tag>
                <h2 className="mt-2 font-display text-2xl leading-tight md:text-3xl">
                  {agents.length > 0 ? "Your assistants are ready" : "Build your first assistant"}
                </h2>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Each one has its own job, its own instructions and its own chats.
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <Counter icon={Bot} tone="sky" value={agents.length} label="Assistants" />
              <Counter icon={MessageSquare} tone="sun" value={chatSessions.length} label="Chats" />
              <Counter icon={Database} tone="grape" value={activeKnowledgeConnections} label="With knowledge" />
            </div>

            <div className="flex flex-wrap gap-3">
              <Button
                size="lg"
                variant={practice ? "sky" : "default"}
                onClick={() => {
                  if (agents.length > 0) {
                    openChat(agents[0].id)
                    return
                  }

                  router.push("/agents")
                }}
              >
                <MessageSquare />
                Start chatting
              </Button>
              <Button variant="outline" size="lg" asChild>
                <Link href="/agents">
                  Manage assistants
                  <ArrowRight />
                </Link>
              </Button>
            </div>
          </Panel>
        </section>

        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Panel>
            <div className="mb-5 flex items-center justify-between gap-3">
              <PanelTitle>Recent conversations</PanelTitle>
              <Button variant="ghost" asChild>
                <Link href="/chat">Open chat</Link>
              </Button>
            </div>

            {recentChats.length > 0 ? (
              <div className="space-y-3">
                {recentChats.map((session) => {
                  const agent = agents.find((item) => item.id === session.agentId)

                  return (
                    <button
                      key={session.id}
                      type="button"
                      onClick={() => openChat(session.agentId, session.id)}
                      className={row}
                    >
                      <Tile icon={MessageSquare} tone="sun" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-extrabold">{session.title || "New chat"}</p>
                        <p className="mt-0.5 truncate text-sm text-muted-foreground">
                          {agent?.name ?? "Assistant"} · {session.messageCount} messages
                        </p>
                      </div>
                    </button>
                  )
                })}
              </div>
            ) : (
              <p className="rounded-2xl border-2 border-dashed p-6 text-sm text-muted-foreground">
                Start a conversation and it will show up here.
              </p>
            )}
          </Panel>

          <Panel>
            <div className="mb-5 flex items-center justify-between gap-3">
              <PanelTitle>Your assistants</PanelTitle>
              <Button variant="ghost" asChild>
                <Link href="/agents">See all</Link>
              </Button>
            </div>

            {agents.length > 0 ? (
              <div className="space-y-3">
                {agents.slice(0, 5).map((agent) => (
                  <button key={agent.id} type="button" onClick={() => openChat(agent.id)} className={row}>
                    <Robot seed={agent.id} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-extrabold">{agent.name}</p>
                      <p className="mt-0.5 truncate text-sm text-muted-foreground">{agent.model}</p>
                    </div>
                    <ArrowRight className="size-4 text-muted-foreground" />
                  </button>
                ))}
              </div>
            ) : (
              <p className="rounded-2xl border-2 border-dashed p-6 text-sm text-muted-foreground">
                No assistants yet. Create one, and you can chat with it here.
              </p>
            )}
          </Panel>
        </section>

        <Panel>
          <PanelTitle>Next steps</PanelTitle>
          <div className={cn("mt-4 grid gap-3 md:grid-cols-2", ACCOUNTS || "xl:grid-cols-3")}>
            {ACCOUNTS ? null : (
              <Link href="/settings" className={row}>
                <Tile icon={KeyRound} tone="coral" />
                <span className="min-w-0">
                  <span className="block font-extrabold">Add your OpenAI key</span>
                  <span className="block text-sm text-muted-foreground">Every chat needs it.</span>
                </span>
              </Link>
            )}

            <Link href="/rag" className={row}>
              <Tile icon={Database} tone="grape" />
              <span className="min-w-0">
                <span className="block font-extrabold">Add knowledge</span>
                <span className="block text-sm text-muted-foreground">
                  Save your portfolio, notes and sources, then ask about them.
                </span>
              </span>
            </Link>

            <Link href="/agents" className={row}>
              <Tile icon={Plus} tone="sky" />
              <span className="min-w-0">
                <span className="block font-extrabold">Grow your team</span>
                <span className="block text-sm text-muted-foreground">
                  One assistant for each kind of work, client or voice.
                </span>
              </span>
            </Link>
          </div>
        </Panel>
      </div>
    </AppShell>
  )
}
