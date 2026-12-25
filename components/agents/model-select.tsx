"use client"

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { CHAT_MODELS } from "@/lib/ai/models"

interface ModelSelectProps {
  id?: string
  value: string
  onChange: (model: string) => void
  className?: string
}

export function ModelSelect({ id, value, onChange, className }: ModelSelectProps) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger id={id} className={className} aria-label="Model">
        <SelectValue placeholder="Select a model" />
      </SelectTrigger>
      <SelectContent>
        {CHAT_MODELS.map((model) => (
          <SelectItem key={model.id} value={model.id}>
            {model.id}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
