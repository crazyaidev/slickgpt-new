"use client"

import { useEffect, useState } from "react"
import { Check, Eye, EyeOff, Key, KeyRound, Lock, Sparkles } from "lucide-react"

import { AppShell } from "@/components/app-shell"
import { Counter, Panel, PanelTitle, Tag, Tile } from "@/components/game/parts"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useToast } from "@/hooks/use-toast"
import { readApiKeys, saveApiKeys } from "@/lib/data/browser"

/** The settings while there are no accounts: everyone brings their own OpenAI key. */
export function ApiKeys() {
  const { toast } = useToast()

  const [openaiKey, setOpenaiKey] = useState("")
  const [pineconeKey, setPineconeKey] = useState("")
  const [webSearchKey, setWebSearchKey] = useState("")

  const [showOpenaiKey, setShowOpenaiKey] = useState(false)
  const [showPineconeKey, setShowPineconeKey] = useState(false)
  const [showWebSearchKey, setShowWebSearchKey] = useState(false)

  useEffect(() => {
    const keys = readApiKeys()
    setOpenaiKey(keys.openai)
    setPineconeKey(keys.pinecone)
    setWebSearchKey(keys.webSearch)
  }, [])

  const handleSave = () => {
    saveApiKeys({
      openai: openaiKey,
      pinecone: pineconeKey,
      webSearch: webSearchKey,
    })

    toast({
      title: "Settings saved",
      description: "Your workspace keys are updated and ready to use.",
    })
  }

  const configuredCount = [openaiKey, pineconeKey, webSearchKey].filter(Boolean)
    .length

  return (
    <AppShell
      title="Settings"
      description="Store the keys and defaults that power your workspace."
      action={
        <Button onClick={handleSave}>
          Save changes
        </Button>
      }
    >
      <div className="space-y-6">
        <Panel>
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <Tag tone="coral">
                <Sparkles />
                Before you start
              </Tag>
              <h2 className="mt-3 font-display text-2xl leading-tight md:text-3xl">
                One key opens every door: your OpenAI key.
              </h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Keys are stored in this browser only.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <Counter icon={KeyRound} tone="sun" value={configuredCount} label="Keys saved" />
              <Counter
                icon={Check}
                tone={openaiKey ? "mint" : "coral"}
                value={openaiKey ? "Ready" : "OpenAI"}
                label="Needed for every chat"
              />
              <Counter icon={Lock} tone="grape" value="Local" label="Kept in this browser" />
            </div>
          </div>
        </Panel>

        <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
          <div className="space-y-4">
            <KeyFieldCard
              title="OpenAI API key"
              description="Required for chats and for questions about your documents."
              href="https://platform.openai.com/api-keys"
              placeholder="sk-..."
              value={openaiKey}
              onChange={setOpenaiKey}
              showValue={showOpenaiKey}
              onToggleShow={() => setShowOpenaiKey((current) => !current)}
              isConfigured={Boolean(openaiKey)}
            />

            <KeyFieldCard
              title="Pinecone API key"
              description="Optional if you want an external vector database workflow."
              href="https://www.pinecone.io"
              placeholder="Enter Pinecone API key"
              value={pineconeKey}
              onChange={setPineconeKey}
              showValue={showPineconeKey}
              onToggleShow={() => setShowPineconeKey((current) => !current)}
              isConfigured={Boolean(pineconeKey)}
            />

            <KeyFieldCard
              title="Web search API key"
              description="Optional if you want a separate search provider in addition to OpenAI-backed browsing."
              placeholder="Enter web search API key"
              value={webSearchKey}
              onChange={setWebSearchKey}
              showValue={showWebSearchKey}
              onToggleShow={() => setShowWebSearchKey((current) => !current)}
              isConfigured={Boolean(webSearchKey)}
            />
          </div>

          <div className="space-y-4">
            <Panel>
              <Tile icon={Lock} tone="grape" />
              <PanelTitle className="mt-4">How this is stored</PanelTitle>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Your keys stay in this browser&apos;s storage. The app has no
                server that keeps them.
              </p>
            </Panel>

            <Panel>
              <PanelTitle>Recommended order</PanelTitle>
              <div className="mt-4 space-y-3">
                <div className="rounded-2xl border-2 bg-field p-4">
                  <p className="font-extrabold">1. Add OpenAI first</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Every assistant needs it to answer.
                  </p>
                </div>
                <div className="rounded-2xl border-2 bg-field p-4">
                  <p className="font-extrabold">2. Create an assistant</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Separate different workflows into dedicated prompts.
                  </p>
                </div>
                <div className="rounded-2xl border-2 bg-field p-4">
                  <p className="font-extrabold">3. Add knowledge when needed</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Bring in portfolio pieces, notes, or reference docs later.
                  </p>
                </div>
              </div>
            </Panel>
          </div>
        </div>
      </div>
    </AppShell>
  )
}

interface KeyFieldCardProps {
  title: string
  description: string
  href?: string
  placeholder: string
  value: string
  onChange: (value: string) => void
  showValue: boolean
  onToggleShow: () => void
  isConfigured: boolean
}

function KeyFieldCard({
  title,
  description,
  href,
  placeholder,
  value,
  onChange,
  showValue,
  onToggleShow,
  isConfigured,
}: KeyFieldCardProps) {
  return (
    <Panel>
      <div className="flex items-start gap-4">
        <Tile icon={Key} tone={isConfigured ? "mint" : "sun"} />
        <div className="min-w-0 flex-1">
          <PanelTitle>{title}</PanelTitle>
          <p className="mt-1 max-w-xl text-sm leading-6 text-muted-foreground">
            {description}{" "}
            {href ? (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="font-extrabold text-sky-ink hover:underline"
              >
                Learn more
              </a>
            ) : null}
          </p>
        </div>

        {isConfigured ? (
          <Tag tone="mint">
            <Check />
            Configured
          </Tag>
        ) : null}
      </div>

      <div className="mt-4 flex gap-3">
        <div className="relative flex-1">
          <Input
            type={showValue ? "text" : "password"}
            placeholder={placeholder}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            className="h-12 pr-14"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="absolute right-2 top-1/2 size-9 -translate-y-1/2 rounded-xl"
            onClick={onToggleShow}
            aria-label={showValue ? "Hide key" : "Show key"}
          >
            {showValue ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </Button>
        </div>
      </div>
    </Panel>
  )
}
