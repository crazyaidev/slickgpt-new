"use client"

import { useState } from "react"

import { SettingsCard } from "@/components/account/settings-card"
import { FormError, SelectField, SubmitButton } from "@/components/auth/fields"
import { useSubmit } from "@/components/auth/use-submit"
import { useFreshAfterBack } from "@/components/practice/use-fresh-after-back"
import { useToast } from "@/hooks/use-toast"
import { savePracticeSettings, type PracticeSettings } from "@/lib/data/practice"
import { LANGUAGES } from "@/lib/practice/languages"
import { useStore } from "@/lib/store"

export function PracticeSettingsForm(saved: PracticeSettings) {
  const [daysAWeek, setDaysAWeek] = useState(String(saved.daysAWeek))
  const [language, setLanguage] = useState(saved.language ?? "")
  const [swapUsesMine, setSwapUsesMine] = useState(saved.swapUsesMine)
  const person = useStore((state) => state.account?.id)
  const { busy, error, submit } = useSubmit()
  const { toast } = useToast()

  useFreshAfterBack()

  return (
    <SettingsCard title="English practice">
      <form
        className="space-y-5"
        onSubmit={submit(async () => {
          if (!person) return
          await savePracticeSettings(person, { daysAWeek: Number(daysAWeek), language: language || null, swapUsesMine })
          toast({ title: "Practice settings saved" })
        })}
      >
        <SelectField
          label="How many days a week do you want to practice?"
          value={daysAWeek}
          onChange={setDaysAWeek}
          hint="Only for your own overview. Nothing happens if you skip a day."
        >
          {Array.from({ length: 7 }, (_, index) => String(index + 1)).map((days) => (
            <option key={days} value={days}>
              {days === "1" ? "1 day" : `${days} days`}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="Show hints and tips in my language too"
          value={language}
          onChange={setLanguage}
          required={false}
          hint="You'll get a button for it. The chats stay in English."
        >
          <option value="">No, only in English</option>
          {LANGUAGES.map(({ code, name, ownName }) => (
            <option key={code} value={code}>
              {ownName === name ? name : `${ownName} (${name})`}
            </option>
          ))}
        </SelectField>
        <label className="flex items-start gap-3 text-sm leading-6">
          <input
            type="checkbox"
            checked={swapUsesMine}
            onChange={(event) => setSwapUsesMine(event.target.checked)}
            className="mt-0.5 size-5 shrink-0 accent-sky-edge"
          />
          <span>In “Switch chairs”, one of my own earlier messages may be among the three.</span>
        </label>
        <FormError>{error}</FormError>
        <SubmitButton busy={busy} className="sm:w-auto sm:px-6">
          Save
        </SubmitButton>
      </form>
    </SettingsCard>
  )
}
