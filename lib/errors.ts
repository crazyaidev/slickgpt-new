/** An error whose text can be shown as it is. */
export class PlainError extends Error {}

const BLOCKED = "This account is blocked. Please write to the person who gave you access."

/** By Supabase's error codes. */
const BY_CODE: Record<string, string> = {
  invalid_credentials: "The email address or the password is wrong.",
  user_banned: BLOCKED,
  signup_disabled: "At the moment you can only join by invitation.",
  otp_expired: "This code is wrong or too old. Check it, or ask for a new one.",
  weak_password: "This password is too short or too easy to guess. Please choose another one.",
  current_password_required: "Please enter your current password.",
  current_password_invalid: "The current password is wrong.",
  same_password: "That is already your password.",
  email_address_invalid: "Please check the email address.",
  validation_failed: "Please check the email address.",
  over_email_send_rate_limit: "The app has sent too many emails in the last hour. Please try again later.",
  over_request_rate_limit: "Too many tries. Please wait a few minutes.",
}

const BY_TEXT: Array<[RegExp, string]> = [
  [/too_long/, "This text is too long to save. Please shorten it or split it up."],
  [/daily_write_limit/, "You've saved as much as you can in one day (25 MB). Please go on tomorrow."],
  [/^blocked$/, BLOCKED],
  [/^chat not found$/, "This chat isn't there any more."],
  [
    /^chat has changed$/,
    "This chat went on somewhere else in the meantime. Now you see its newest state. Please check it, then try again.",
  ],
  [/JWT|session/i, "You're no longer signed in. Please load the page again and sign in."],
  [/fetch|network|load failed/i, "There is no connection. Check your internet, then try again."],
  [/quota|storage/i, "This browser has no space left for the app. Please delete a few old chats."],
]

/** What went wrong, in words that help. */
export function describe(error: unknown) {
  if (error instanceof PlainError) return error.message

  const { code = "", message = "" } = (error ?? {}) as { code?: string; message?: string }
  const known = BY_CODE[code] ?? BY_TEXT.find(([pattern]) => pattern.test(message))?.[1]

  if (!known) console.error("Not expected:", error)
  return known ?? "That didn't work. Please try again in a moment."
}

/** What one of our own routes says about a request that it refused. */
export async function readError(response: Response) {
  const body = (await response.json().catch(() => null)) as { error?: string } | null
  return body?.error ?? "The app doesn't answer at the moment. Please try again."
}
