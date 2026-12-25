"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, Save, Sparkles } from "lucide-react"

import { ModelSelect } from "@/components/agents/model-select"
import { AppShell } from "@/components/app-shell"
import { Panel, Tag } from "@/components/game/parts"
import { Robot } from "@/components/game/robot"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { useSave } from "@/hooks/use-save"
import { useToast } from "@/hooks/use-toast"
import { currentModel, DEFAULT_MODEL } from "@/lib/ai/models"
import { useStore } from "@/lib/store"
import type { Agent } from "@/lib/types"

export default function EditAgentPage() {
  const router = useRouter()
  const params = useParams()
  const agentId = params?.id as string
  const { loaded, agents, refreshAgents, updateAgent, knowledgeBases } = useStore()
  const { toast } = useToast()
  const save = useSave()

  const [isFresh, setIsFresh] = useState(false)
  const [agent, setAgent] = useState<Agent | null>(null)
  const [name, setName] = useState("")
  const [model, setModel] = useState(DEFAULT_MODEL)
  const [systemPrompt, setSystemPrompt] = useState("")
  const [knowledgeBaseId, setKnowledgeBaseId] = useState<string | null>(null)
  const [enableWebSearch, setEnableWebSearch] = useState(false)
  const [enableFileUpload, setEnableFileUpload] = useState(false)
  const [temperature, setTemperature] = useState(0.7)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (loaded) void refreshAgents().then(() => setIsFresh(true))
  }, [loaded, refreshAgents])

  useEffect(() => {
    if (isFresh) {
      const foundAgent = agents.find((item) => item.id === agentId)

      if (!foundAgent) {
        toast({
          title: "Assistant not found",
          description: "The requested assistant could not be found.",
          variant: "destructive",
        })
        router.push("/agents")
        return
      }

      setAgent(foundAgent)
      setName(foundAgent.name)
      setModel(foundAgent.model)
      setSystemPrompt(foundAgent.systemPrompt)
      setKnowledgeBaseId(foundAgent.knowledgeBaseId)
      setEnableWebSearch(foundAgent.enableWebSearch || false)
      setEnableFileUpload(foundAgent.enableFileUpload || false)
      setTemperature(foundAgent.temperature ?? 0.7)
    }
  }, [isFresh, agents, agentId, router, toast])

  const handleSave = async () => {
    if (!agent) return

    if (!name.trim()) {
      toast({
        title: "Name required",
        description: "Please enter a name for your assistant.",
        variant: "destructive",
      })
      return
    }

    if (!systemPrompt.trim()) {
      toast({
        title: "Prompt required",
        description: "Please enter a system prompt for your assistant.",
        variant: "destructive",
      })
      return
    }

    const form = { name, model, systemPrompt, knowledgeBaseId, enableWebSearch, enableFileUpload, temperature }
    // Only what was changed here. Another device may have changed the rest in the meantime.
    const changes = Object.fromEntries(
      Object.entries(form).filter(([field, value]) => value !== agent[field as keyof typeof form]),
    )

    if (Object.keys(changes).length === 0) return router.push("/agents")

    setIsSaving(true)

    const saved = await save(() => updateAgent(agentId, changes), {
      title: "Assistant updated",
      description: `${name} is ready with the latest configuration.`,
    })

    setIsSaving(false)
    if (saved) router.push("/agents")
  }

  if (!agent) {
    return (
      <AppShell title="Edit assistant" description="Loading assistant details...">
        <Panel>
          <p className="text-sm text-muted-foreground">Loading assistant details...</p>
        </Panel>
      </AppShell>
    )
  }

  return (
    <AppShell
      title={`Edit ${agent.name}`}
      description="Refine the prompt, tools, and defaults that shape every reply."
      action={
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => router.push("/agents")}
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only sm:not-sr-only">Back</span>
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            <Save className="h-4 w-4" />
            {isSaving ? "Saving..." : "Save changes"}
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        <Panel>
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex max-w-2xl items-center gap-5">
              <Robot seed={agent.id} className="size-20 sm:size-24" />
              <div>
                <Tag tone="sky">
                  <Sparkles />
                  Assistant tuning
                </Tag>
                <h2 className="mt-2 font-display text-2xl leading-tight md:text-3xl">
                  Keep the assistant focused on one job.
                </h2>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  The clearer the instructions and boundaries, the more consistent
                  the chat experience will feel.
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <SummaryTile label="Model" value={model} />
              <SummaryTile
                label="Knowledge"
                value={knowledgeBaseId ? "Connected" : "None"}
              />
              <SummaryTile
                label="Temperature"
                value={temperature.toFixed(1)}
              />
            </div>
          </div>
        </Panel>

        <div className="grid gap-6 xl:grid-cols-[0.85fr_1.15fr]">
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Basics</CardTitle>
                <CardDescription>
                  Name the assistant and choose which model powers it.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <p className="text-sm font-extrabold">Assistant name</p>
                  <Input
                    placeholder="My AI assistant"
                    maxLength={200}
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    className="w-full"
                  />
                </div>

                <div className="space-y-2">
                  <p className="text-sm font-extrabold">OpenAI model</p>
                  <ModelSelect
                    value={model}
                    onChange={setModel}
                    className="w-full"
                  />
                  <p className="text-xs text-muted-foreground">
                    {currentModel(model).hint}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Capabilities</CardTitle>
                <CardDescription>
                  Add optional context and turn on extra tools.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <p className="text-sm font-extrabold">Knowledge base</p>
                  <Select
                    value={knowledgeBaseId || "none"}
                    onValueChange={(value) =>
                      setKnowledgeBaseId(value === "none" ? null : value)
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select a knowledge base" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No knowledge base</SelectItem>
                      {knowledgeBases.map((knowledgeBase) => (
                        <SelectItem key={knowledgeBase.id} value={knowledgeBase.id}>
                          {knowledgeBase.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-4 rounded-2xl border-2 bg-field p-4">
                  <ToolToggle
                    title="Enable file upload"
                    description="Prepare the assistant for attachment-aware chat workflows."
                    checked={enableFileUpload}
                    onCheckedChange={setEnableFileUpload}
                  />
                  <ToolToggle
                    title="Enable web search"
                    description="Let the assistant reach for fresh information during chat."
                    checked={enableWebSearch}
                    onCheckedChange={setEnableWebSearch}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Response style</CardTitle>
                <CardDescription>
                  Lower temperatures stay tighter. Higher temperatures explore more.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between text-sm font-extrabold">
                  <span>Temperature</span>
                  <span>{temperature.toFixed(1)}</span>
                </div>
                <Slider
                  min={0}
                  max={2}
                  step={0.1}
                  value={[temperature]}
                  onValueChange={(values) => setTemperature(values[0])}
                />
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>System prompt</CardTitle>
              <CardDescription>
                This prompt sets the assistant's voice, constraints, and default
                behavior in chat.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea
                value={systemPrompt}
                onChange={(event) => setSystemPrompt(event.target.value)}
                placeholder="You are a helpful assistant that..."
                rows={24}
                className="min-h-[520px] font-mono text-sm"
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  )
}

function SummaryTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border-2 bg-field p-4">
      <p className="text-xs font-bold text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-lg leading-tight">{value}</p>
    </div>
  )
}

function ToolToggle({
  title,
  description,
  checked,
  onCheckedChange,
}: {
  title: string
  description: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="space-y-1">
        <p className="text-sm font-extrabold">{title}</p>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  )
}
