"use client"

import { useState } from "react"
import {
  Check,
  Copy,
  Edit2,
  ExternalLink,
  Globe,
  Trash2,
} from "lucide-react"

import { MessageMarkdown } from "@/components/chat/message-markdown"
import { Tag } from "@/components/game/parts"
import { Robot } from "@/components/game/robot"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"
import type { Message } from "@/lib/types"
import { cn } from "@/lib/utils"

interface ChatMessageProps {
  message: Message
  agentId: string
  /** An edit that couldn't be saved. The message then opens with it. */
  unsavedText?: string
  onEdit?: (messageId: string, content: string) => void
  onDelete?: (messageId: string) => void
}

export function ChatMessage({
  message,
  agentId,
  unsavedText,
  onEdit,
  onDelete,
}: ChatMessageProps) {
  const isUser = message.role === "user"
  const [copied, setCopied] = useState(false)
  const [showSources, setShowSources] = useState(false)
  const [isEditing, setIsEditing] = useState(unsavedText !== undefined)
  const [editContent, setEditContent] = useState(unsavedText ?? message.content)
  const { toast } = useToast()

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content)
      setCopied(true)
      toast({
        title: "Copied",
        description: "The message is now in your clipboard.",
      })
      setTimeout(() => setCopied(false), 1800)
    } catch {
      toast({
        title: "Copy failed",
        description: "Please try again.",
        variant: "destructive",
      })
    }
  }

  const handleEdit = () => {
    if (isEditing) {
      const trimmedContent = editContent.trim()

      if (trimmedContent && trimmedContent !== message.content) {
        onEdit?.(message.id, trimmedContent)
      }

      setIsEditing(false)
      return
    }

    setEditContent(message.content)
    setIsEditing(true)
  }

  const handleCancelEdit = () => {
    setEditContent(message.content)
    setIsEditing(false)
  }

  return (
    <div className={cn("group w-full py-4", isUser && "flex justify-end")}>
      <div className={cn("min-w-0", isUser ? "max-w-[85%] sm:max-w-[78%]" : "w-full")}>
        <div
          className={cn(
            "mb-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground",
            isUser ? "justify-end" : "justify-start",
          )}
        >
          {isUser ? null : <Robot seed={agentId} className="size-9" />}
          <span className="font-extrabold text-foreground">
            {isUser ? "You" : "Assistant"}
          </span>

          {message.webSearchUsed ? (
            <Tag tone="sky">
              <Globe />
              Web
            </Tag>
          ) : null}

          {message.sources && message.sources.length > 0 ? (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs"
              onClick={() => setShowSources((current) => !current)}
            >
              {showSources ? "Hide" : "Show"} sources
            </Button>
          ) : null}
        </div>

        <div
          className={cn(
            "rounded-3xl px-5 py-4",
            isUser && !isEditing
              ? "on-color rounded-br-lg bg-sun shadow-[0_4px_0_0_var(--sun-edge)]"
              : "chunky rounded-tl-lg bg-card text-card-foreground",
          )}
        >
          {isEditing ? (
            <div className="space-y-3">
              <Textarea
                value={editContent}
                onChange={(event) => setEditContent(event.target.value)}
                className="min-h-[160px]"
                autoFocus
              />
              <div className="flex flex-wrap gap-2">
                <Button variant="mint" size="sm" onClick={handleEdit} disabled={!onEdit}>
                  Save
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleCancelEdit}
                >
                  Cancel
                </Button>
              </div>
              {onEdit ? null : (
                <p className="text-xs">You can save as soon as the answer below is finished.</p>
              )}
            </div>
          ) : message.content ? (
            <MessageMarkdown content={message.content} />
          ) : (
            <div className="flex items-center gap-2 py-2 text-muted-foreground">
              <div
                className="h-2 w-2 animate-bounce rounded-full bg-primary"
                style={{ animationDelay: "0ms" }}
              />
              <div
                className="h-2 w-2 animate-bounce rounded-full bg-primary"
                style={{ animationDelay: "150ms" }}
              />
              <div
                className="h-2 w-2 animate-bounce rounded-full bg-primary"
                style={{ animationDelay: "300ms" }}
              />
            </div>
          )}
        </div>

        {message.cutOff ? (
          <p className="mt-3 px-1 text-xs text-muted-foreground">
            This answer was cut off before it was finished.
          </p>
        ) : null}

        {showSources && message.sources && message.sources.length > 0 ? (
          <div className="mt-4 rounded-2xl border-2 bg-field p-4">
            <p className="font-display text-sm">
              Sources
            </p>
            <ul className="mt-3 space-y-2">
              {message.sources.map((source, index) => (
                <li key={`${source.url}-${index}`}>
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex max-w-full items-center gap-2 text-sm font-bold text-sky-ink hover:underline"
                  >
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">
                      {source.title || source.url}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {message.citations && message.citations.length > 0 ? (
          <details className="mt-4 rounded-2xl border-2 bg-field p-4 text-sm text-muted-foreground">
            <summary className="font-extrabold text-foreground">
              {message.citations.length} citation
              {message.citations.length === 1 ? "" : "s"}
            </summary>
            <ul className="mt-3 space-y-2">
              {message.citations.map((citation, index) => (
                <li key={`${citation.url}-${index}`}>
                  <a
                    href={citation.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-start gap-2 font-bold text-sky-ink hover:underline"
                  >
                    <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{citation.title}</span>
                  </a>
                </li>
              ))}
            </ul>
          </details>
        ) : null}

        {message.content && !isEditing ? (
          <div
            className={cn(
              "mt-3 flex flex-wrap gap-1 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100",
              isUser ? "justify-end" : "justify-start",
            )}
          >
            <Button
              variant="ghost"
              size="sm"
              className="h-8 text-xs"
              onClick={handleCopy}
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </>
              )}
            </Button>

            {onEdit ? (
              <Button
                variant="ghost"
                size="sm"
                className="h-8 text-xs"
                onClick={handleEdit}
              >
                <Edit2 className="h-3.5 w-3.5" />
                Edit
              </Button>
            ) : null}

            {onDelete ? (
              <Button
                variant="ghost"
                size="sm"
                className="h-8 text-xs hover:text-coral-ink"
                onClick={() => onDelete(message.id)}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  )
}
