"use client"

import { useState } from "react"
import { Download, LogOut } from "lucide-react"

import { DeleteAccount } from "@/components/account/delete-account"
import { EmailForm } from "@/components/account/email-form"
import { PasswordForm } from "@/components/account/password-form"
import { SettingsCard } from "@/components/account/settings-card"
import { AppShell } from "@/components/app-shell"
import { CountryField, Field, FormError, SelectField, SubmitButton } from "@/components/auth/fields"
import { useSubmit } from "@/components/auth/use-submit"
import { PracticeSettingsForm } from "@/components/practice/practice-settings"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { useToast } from "@/hooks/use-toast"
import { signOutOthers } from "@/lib/auth"
import { loadEverything } from "@/lib/data/export"
import type { PracticeSettings } from "@/lib/data/practice"
import { saveProfile } from "@/lib/data/profile"
import { useStore } from "@/lib/store"
import { createClient } from "@/lib/supabase/client"
import { download, inDollars } from "@/lib/utils"

interface Profile {
  name: string
  country: string
  timeZone: string
}

interface AccountSettingsProps {
  profile: Profile
  /** In dollars. */
  usedThisMonth: number
  allowance: number
  practice: PracticeSettings
}

export function AccountSettings({ profile, usedThisMonth, allowance, practice }: AccountSettingsProps) {
  const email = useStore((state) => state.account?.email ?? "")

  return (
    <AppShell title="Settings" description="Your account and your data.">
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <div className="space-y-6">
          <ProfileForm {...profile} />
          <PracticeSettingsForm {...practice} />
          <EmailForm email={email} />
          <PasswordForm email={email} />
        </div>
        <div className="space-y-6">
          <SettingsCard title="AI this month" text="On the 1st it starts again.">
            <p className="font-display text-3xl">
              {inDollars(usedThisMonth)}{" "}
              <span className="font-sans text-base font-bold text-muted-foreground">of {inDollars(allowance)}</span>
            </p>
            <Progress className="mt-3" value={usedThisMonth} max={allowance || 1} aria-label="Used this month" />
          </SettingsCard>
          <YourData />
          <OtherDevices />
          <DeleteAccount email={email} />
        </div>
      </div>
    </AppShell>
  )
}

function ProfileForm(saved: Profile) {
  const [name, setName] = useState(saved.name)
  const [country, setCountry] = useState(saved.country)
  const [timeZone, setTimeZone] = useState(saved.timeZone)
  const { busy, error, submit } = useSubmit()
  const { toast } = useToast()
  const timeZones = [...new Set([...Intl.supportedValuesOf("timeZone"), "UTC", saved.timeZone])].sort()

  return (
    <SettingsCard title="Profile">
      <form
        className="space-y-5"
        onSubmit={submit(async () => {
          await saveProfile({ displayName: name.trim(), country, timeZone })
          toast({ title: "Profile saved" })
        })}
      >
        <Field label="Name" autoComplete="name" required maxLength={80} value={name} onChange={setName} />
        <CountryField value={country} onChange={setCountry} />
        <SelectField label="Time zone" value={timeZone} onChange={setTimeZone}>
          {timeZones.map((zone) => (
            <option key={zone} value={zone}>
              {zone.replaceAll("_", " ")}
            </option>
          ))}
        </SelectField>
        <FormError>{error}</FormError>
        <SubmitButton busy={busy} className="sm:w-auto sm:px-6">
          Save
        </SubmitButton>
      </form>
    </SettingsCard>
  )
}

function YourData() {
  const { busy, error, submit } = useSubmit()

  return (
    <SettingsCard title="Your data" text="Everything the app has stored about you, in one file.">
      <div className="space-y-5">
        <FormError>{error}</FormError>
        <Button
          variant="outline"
          size="lg"
          disabled={busy}
          onClick={() =>
            submit(async () => download("my-data.json", JSON.stringify(await loadEverything(createClient()), null, 2)))()
          }
        >
          <Download className="h-4 w-4" />
          Download my data
        </Button>
      </div>
    </SettingsCard>
  )
}

function OtherDevices() {
  const { busy, error, submit } = useSubmit()
  const { toast } = useToast()

  return (
    <SettingsCard
      title="Other devices"
      text="Forgot to sign out somewhere? This does it for you. Where the app is open right now, it can take up to an hour."
    >
      <div className="space-y-5">
        <FormError>{error}</FormError>
        <Button
          variant="outline"
          size="lg"
          disabled={busy}
          onClick={() =>
            submit(async () => {
              await signOutOthers()
              toast({ title: "Signed out of all other devices" })
            })()
          }
        >
          <LogOut className="h-4 w-4" />
          Sign out of other devices
        </Button>
      </div>
    </SettingsCard>
  )
}
