import { AccountSettings } from "@/components/account/account-settings"
import { ApiKeys } from "@/components/api-keys"
import { ACCOUNTS } from "@/lib/accounts"
import { thisMonth } from "@/lib/ai/allowance"
import { createClient } from "@/lib/supabase/server"

export default async function SettingsPage() {
  if (!ACCOUNTS) return <ApiKeys />

  const supabase = await createClient()
  const [profile, usage, practice] = await Promise.all([
    supabase.from("profiles").select("display_name, country, time_zone, ai_allowance_cents").single(),
    supabase.from("ai_usage").select("micros").eq("month", thisMonth()).maybeSingle(),
    supabase.from("practice_profiles").select("days_a_week, native_language, swap_uses_mine").maybeSingle(),
  ])

  if (profile.error || usage.error || practice.error) {
    throw new Error("The database doesn't answer.", { cause: profile.error ?? usage.error ?? practice.error })
  }

  const { display_name, country, time_zone, ai_allowance_cents } = profile.data

  return (
    <AccountSettings
      profile={{ name: display_name, country: country ?? "", timeZone: time_zone }}
      usedThisMonth={(usage.data?.micros ?? 0) / 1_000_000}
      allowance={ai_allowance_cents / 100}
      practice={{
        daysAWeek: practice.data?.days_a_week ?? 3,
        language: practice.data?.native_language ?? null,
        swapUsesMine: practice.data?.swap_uses_mine ?? true,
      }}
    />
  )
}
