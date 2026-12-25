import { createClient } from "../supabase/client"

export interface ProfileChanges {
  displayName?: string
  country?: string
  timeZone?: string
  /** They ticked: "I'm 18 or older and accept the privacy page." */
  accepted?: true
}

export async function saveProfile({ displayName, country, timeZone, accepted }: ProfileChanges) {
  const supabase = createClient()
  const { data } = await supabase.auth.getClaims()

  const { error } = await supabase
    .from("profiles")
    .update({
      display_name: displayName,
      country,
      time_zone: timeZone,
      accepted_at: accepted && new Date().toISOString(),
    })
    .eq("id", data?.claims.sub ?? "")
    // An update that isn't allowed gives no error, it just changes nothing. "single" makes it one.
    .select("id")
    .single()

  if (error) throw error
}

export const browserTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"
