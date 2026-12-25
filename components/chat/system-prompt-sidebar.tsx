"use client"

import { useEffect, useState } from "react"
import { Save, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { useSave } from "@/hooks/use-save"
import { useStore } from "@/lib/store"

interface SystemPromptSidebarProps {
  isOpen: boolean
  onClose: () => void
}

export function SystemPromptSidebar({
  isOpen,
  onClose,
}: SystemPromptSidebarProps) {
  const { currentAgentId, agents, refreshAgents, updateAgent } = useStore()
  const save = useSave()
  const [systemPrompt, setSystemPrompt] = useState("")
  const [hasChanges, setHasChanges] = useState(false)
  const [isFresh, setIsFresh] = useState(false)

  const currentAgent = agents.find((agent) => agent.id === currentAgentId)

  useEffect(() => {
    if (!isOpen) return

    let isCurrent = true
    setIsFresh(false)
    void refreshAgents().then(() => {
      if (isCurrent) setIsFresh(true)
    })
    return () => {
      isCurrent = false
    }
  }, [isOpen, refreshAgents])

  useEffect(() => {
    if (currentAgent) {
      setSystemPrompt(currentAgent.systemPrompt || "")
      setHasChanges(false)
    }
  }, [currentAgent, isOpen])

  const handleSave = async () => {
    if (!currentAgentId) {
      return
    }

    const saved = await save(() => updateAgent(currentAgentId, { systemPrompt }), {
      title: "System prompt updated",
      description: "The assistant will use this configuration in the next response.",
    })

    if (saved) onClose()
  }

  if (!currentAgent || !isOpen) {
    return null
  }

  return (
    <>
      <button
        type="button"
        className="fixed inset-0 z-40 bg-[oklch(0.15_0.05_285/0.6)]"
        onClick={onClose}
        aria-label="Close prompt editor"
      />

      <aside className="fixed inset-y-0 right-0 z-50 flex w-full max-w-xl flex-col border-l-2 bg-card shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b-2 px-5 py-5">
          <div className="min-w-0">
            <h2 className="font-display text-2xl">System prompt</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Refine the role, constraints, and voice for{" "}
              <span className="font-extrabold text-foreground">
                {currentAgent.name}
              </span>
              .
            </p>
          </div>
          <Button
            size="icon"
            variant="ghost"
            onClick={onClose}
            aria-label="Close prompt editor"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          <p className="rounded-2xl bg-sky-soft p-4 text-sm leading-6 text-sky-ink">
            Keep the prompt focused on responsibilities, boundaries, and the
            kind of help this agent should provide.
          </p>

          <Textarea
            value={systemPrompt}
            onChange={(event) => {
              setSystemPrompt(event.target.value)
              setHasChanges(event.target.value !== (currentAgent.systemPrompt || ""))
            }}
            placeholder="Enter system prompt here..."
            disabled={!isFresh}
            className="mt-4 min-h-[60vh] font-mono text-sm"
          />
        </div>

        <div className="border-t-2 px-5 py-4">
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              variant="outline"
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={!hasChanges}
            >
              <Save className="h-4 w-4" />
              Save changes
            </Button>
          </div>
        </div>
      </aside>
    </>
  )
}
