"use client"

import { useState } from "react"
import { Bot, Search } from "lucide-react"

import { CreateAgentDialog } from "@/components/agents/create-agent-dialog"
import { AgentCard } from "@/components/agents/agent-card"
import { AppShell } from "@/components/app-shell"
import { EmptyState } from "@/components/game/parts"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useStore } from "@/lib/store"

export default function AgentsPage() {
  const { agents, knowledgeBases } = useStore()
  const [searchQuery, setSearchQuery] = useState("")

  const normalizedQuery = searchQuery.trim().toLowerCase()
  const knowledgeBaseNames = new Map(
    knowledgeBases.map((knowledgeBase) => [knowledgeBase.id, knowledgeBase.name]),
  )
  const filteredAgents = agents.filter((agent) => {
    if (!normalizedQuery) {
      return true
    }

    const knowledgeBaseName = agent.knowledgeBaseId
      ? knowledgeBaseNames.get(agent.knowledgeBaseId) ?? ""
      : ""

    const searchText = [
      agent.name,
      agent.model,
      agent.systemPrompt,
      knowledgeBaseName,
      agent.enableWebSearch ? "web search" : "",
      agent.enableFileUpload ? "file upload" : "",
    ]
      .join(" ")
      .toLowerCase()

    return searchText.includes(normalizedQuery)
  })

  return (
    <AppShell
      title="Agents"
      description="Create focused assistants with their own prompts, models, and tools."
      action={<CreateAgentDialog />}
      contentClassName="max-w-[96rem]"
    >
      <div className="space-y-6">
        {agents.length > 0 ? (
          <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-sm font-bold text-muted-foreground">
              {normalizedQuery
                ? `Showing ${filteredAgents.length} of ${agents.length} agents`
                : `${agents.length} agent${agents.length === 1 ? "" : "s"}`}
            </div>

            <div className="relative w-full sm:max-w-sm">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search agents by name, model, or prompt"
                className="pl-10"
                aria-label="Search agents"
              />
            </div>
          </section>
        ) : null}

        {agents.length === 0 ? (
          <EmptyState icon={Bot} title="No agents yet" action={<CreateAgentDialog />}>
            Create your first AI agent to get started.
          </EmptyState>
        ) : filteredAgents.length === 0 ? (
          <EmptyState
            icon={Search}
            title="No agents found"
            action={
              <Button variant="outline" onClick={() => setSearchQuery("")}>
                Clear search
              </Button>
            }
          >
            Try a different search term or clear the current filter.
          </EmptyState>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {filteredAgents.map((agent) => (
              <AgentCard key={agent.id} agent={agent} />
            ))}
          </div>
        )}
      </div>
    </AppShell>
  )
}
