"use client"

import { useState } from "react"
import { ModelSelect } from "@/components/agents/model-select"
import { Tag } from "@/components/game/parts"
import { Robot } from "@/components/game/robot"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Slider } from "@/components/ui/slider"
import { Plus, Sparkles } from "lucide-react"
import { useStore } from "@/lib/store"
import { useSave } from "@/hooks/use-save"
import { useToast } from "@/hooks/use-toast"
import { currentModel, DEFAULT_MODEL } from "@/lib/ai/models"
import type { Agent } from "@/lib/types"

export function CreateAgentDialog() {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")
  const [model, setModel] = useState(DEFAULT_MODEL)
  const [systemPrompt, setSystemPrompt] = useState(
    "You are an expert Upwork freelancer. Help create professional cover letters and proposals tailored to job descriptions. Be concise, professional, and highlight relevant experience.",
  )
  const [knowledgeBaseId, setKnowledgeBaseId] = useState<string | null>(null)
  const [enableWebSearch, setEnableWebSearch] = useState(false)
  const [enableFileUpload, setEnableFileUpload] = useState(false)
  const [temperature, setTemperature] = useState(0.7)
  const [isSaving, setIsSaving] = useState(false)

  const { addAgent, knowledgeBases } = useStore()
  const { toast } = useToast()
  const save = useSave()

  const handleCreate = async () => {
    if (!name.trim()) {
      toast({
        title: "Name required",
        description: "Please enter a name for your agent.",
        variant: "destructive",
      })
      return
    }

    if (!systemPrompt.trim()) {
      toast({
        title: "System prompt required",
        description: "Please enter a system prompt for your agent.",
        variant: "destructive",
      })
      return
    }

    const newAgent: Agent = {
      id: crypto.randomUUID(),
      name,
      model,
      systemPrompt,
      knowledgeBaseId,
      enableWebSearch,
      enableFileUpload,
      temperature,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    setIsSaving(true)
    const saved = await save(() => addAgent(newAgent), {
      title: "Agent created!",
      description: `${name} has been created successfully.`,
    })
    setIsSaving(false)

    // The form then stays filled in.
    if (!saved) return

    // Reset form
    setName("")
    setModel(DEFAULT_MODEL)
    setSystemPrompt(
      "You are an expert Upwork freelancer. Help create professional cover letters and proposals tailored to job descriptions. Be concise, professional, and highlight relevant experience.",
    )
    setKnowledgeBaseId(null)
    setEnableWebSearch(false)
    setEnableFileUpload(false)
    setTemperature(0.7)
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="h-4 w-4" />
          Create Agent
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] gap-0 overflow-y-auto p-0 sm:max-w-2xl">
        <DialogHeader className="flex-row items-center gap-4 border-b-2 px-6 py-6 text-left">
          <Robot seed={name.trim() || "new"} className="size-16" />
          <div className="min-w-0 space-y-1.5">
            <Tag tone="sky">
              <Sparkles />
              New assistant
            </Tag>
            <DialogTitle className="text-2xl">Create a new assistant</DialogTitle>
            <DialogDescription>
              Build a focused assistant with its own prompt, tools, and knowledge.
            </DialogDescription>
          </div>
        </DialogHeader>

        <div className="space-y-6 px-6 py-6">
          <div className="space-y-2">
            <Label htmlFor="agent-name">Freelancer Name</Label>
            <Input
              id="agent-name"
              placeholder="e.g., John - Full Stack Developer"
              maxLength={200}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="model">OpenAI Model</Label>
            <ModelSelect
              id="model"
              value={model}
              onChange={setModel}
              className="w-full"
            />
            <p className="text-xs text-muted-foreground">{currentModel(model).hint}</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="system-prompt">System Prompt</Label>
            <Textarea
              id="system-prompt"
              placeholder="Define this freelancer's expertise, style, and approach..."
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              rows={6}
            />
            <p className="text-xs text-muted-foreground">
              Define this agent&apos;s personality, expertise, and how they should respond to clients.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="temperature">Temperature: {temperature.toFixed(1)}</Label>
            <Slider
              id="temperature"
              min={0}
              max={2}
              step={0.1}
              value={[temperature]}
              onValueChange={(values) => setTemperature(values[0])}
            />
            <p className="text-xs text-muted-foreground">
              Controls randomness. Lower is more focused, higher is more creative.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="knowledge-base">Knowledge Base (Optional)</Label>
            <Select
              value={knowledgeBaseId || "none"}
              onValueChange={(v) => setKnowledgeBaseId(v === "none" ? null : v)}
            >
              <SelectTrigger id="knowledge-base" className="w-full">
                <SelectValue placeholder="Select a knowledge base" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No knowledge base</SelectItem>
                {knowledgeBases.map((kb) => (
                  <SelectItem key={kb.id} value={kb.id}>
                    {kb.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Link a knowledge base containing portfolio, past work, or reference materials for this freelancer.
            </p>
          </div>

          <div className="space-y-4 rounded-2xl border-2 bg-field p-4">
            <div className="flex items-center justify-between gap-4">
              <div className="space-y-0.5">
                <Label htmlFor="enable-file-upload">Enable File Upload</Label>
                <p className="text-sm text-muted-foreground">Allow uploading files in chat (coming soon)</p>
              </div>
              <Switch id="enable-file-upload" checked={enableFileUpload} onCheckedChange={setEnableFileUpload} />
            </div>

            <div className="flex items-center justify-between gap-4">
              <div className="space-y-0.5">
                <Label htmlFor="enable-web-search">Enable Web Search</Label>
                <p className="text-sm text-muted-foreground">Adds a Web button to the chat. OpenAI charges about 1 cent per search.</p>
              </div>
              <Switch id="enable-web-search" checked={enableWebSearch} onCheckedChange={setEnableWebSearch} />
            </div>
          </div>
        </div>

        <DialogFooter className="border-t-2 px-6 py-5">
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleCreate} disabled={isSaving}>
            Create Agent
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
