"use client"

import type React from "react"

import { useState } from "react"
import { ArrowUp, FileUp, Globe, Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { useStore } from "@/lib/store"

interface ChatInputProps {
  /** Returns false if the message couldn't be sent. */
  onSend: (message: string, webSearchEnabled?: boolean) => Promise<boolean>
  isLoading: boolean
}

export function ChatInput({ onSend, isLoading }: ChatInputProps) {
  const [input, setInput] = useState("")
  const [webSearchEnabled, setWebSearchEnabled] = useState(false)
  const { currentAgentId, agents } = useStore()

  const currentAgent = agents.find((agent) => agent.id === currentAgentId)
  const hasFileUpload = currentAgent?.enableFileUpload
  const hasWebSearch = currentAgent?.enableWebSearch

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()

    const message = input.trim()

    if (!message || isLoading) {
      return
    }

    setInput("")

    if (!(await onSend(message, webSearchEnabled && hasWebSearch))) {
      setInput(message)
    }
  }

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault()
      handleSubmit(event)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mx-auto w-full max-w-3xl">
      <div className="overflow-hidden rounded-3xl border-2 border-input bg-field transition-[border-color,box-shadow] focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/35">
        <Textarea
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={`Ask ${currentAgent?.name || "your agent"} anything`}
          className="min-h-[88px] max-h-[240px] resize-none border-0 bg-transparent px-5 py-4 text-[15px] focus-visible:ring-0 md:text-[15px]"
          disabled={isLoading}
        />

        <div className="flex flex-wrap items-center justify-between gap-3 px-4 pb-3.5 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            {hasWebSearch ? (
              <Button
                type="button"
                variant={webSearchEnabled ? "sky" : "ghost"}
                aria-pressed={webSearchEnabled}
                onClick={() => setWebSearchEnabled((current) => !current)}
              >
                <Globe className="h-4 w-4" />
                Web
              </Button>
            ) : null}

            {hasFileUpload ? (
              <Button
                type="button"
                variant="ghost"
                disabled
              >
                <FileUp className="h-4 w-4" />
                Attach
              </Button>
            ) : null}
          </div>

          <Button
            type="submit"
            size="icon"
            aria-label="Send"
            disabled={!input.trim() || isLoading}
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ArrowUp className="size-5" strokeWidth={3} />
            )}
          </Button>
        </div>
      </div>
    </form>
  )
}
