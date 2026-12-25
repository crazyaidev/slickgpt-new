// Signing up and in, straight from the browser to Supabase. Supabase limits the attempts per internet address, so
// if they went through our server, everyone would share one limit.
import type { AuthError } from "@supabase/supabase-js"

import { saveProfile, type ProfileChanges } from "./data/profile"
import { PlainError, readError } from "./errors"
import { createClient } from "./supabase/client"

export const PASSWORD_LENGTH = 8
export const CODE_LENGTH = 8

/** Supabase sends one email a minute per address. If it refuses another one for that reason, the last one still counts. */
const justSent = (error: AuthError) =>
  error.code === "over_email_send_rate_limit" && error.message.includes("only request this after")

const HERE = "http://app.invalid"

/** Only addresses inside this app, so that a link can't send people somewhere else after they sign in. */
export const safePath = (path: unknown) =>
  typeof path === "string" && path.startsWith("/") && URL.parse(path, HERE)?.origin === HERE ? path : "/"

/** Loads the page anew, so that nothing of another person stays in memory. */
export function goTo(path: string): Promise<never> {
  window.location.assign(path)
  return new Promise(() => {})
}

/** Returns false if the email address has never been confirmed. A new code is then on its way. */
export async function signIn(email: string, password: string) {
  const { auth } = createClient()
  const { error } = await auth.signInWithPassword({ email, password })

  if (error?.code === "email_not_confirmed") {
    await sendCode("signup", email)
    return false
  }
  if (error) throw error

  return true
}

/**
 * Says nothing if the address already has an account, because our screens never show who has one.
 * Supabase then sends no email.
 */
export async function signUp(email: string, password: string, displayName: string) {
  const { error } = await createClient().auth.signUp({
    email,
    password,
    options: { data: { display_name: displayName } },
  })

  if (error && error.code !== "user_already_exists" && !justSent(error)) throw error
}

export type CodeFor = "signup" | "recovery"

export async function sendCode(purpose: CodeFor, email: string) {
  const { auth } = createClient()
  const { error } =
    purpose === "signup" ? await auth.resend({ type: "signup", email }) : await auth.resetPasswordForEmail(email)

  if (error && !justSent(error)) throw error
}

/** From here on, this browser is signed in. */
export async function enterCode(purpose: CodeFor, email: string, code: string) {
  const { error } = await createClient().auth.verifyOtp({ email, token: code.replace(/\D/g, ""), type: purpose })

  if (error) throw error
}

/**
 * The last step after a code.
 *
 * It saves the password also after a sign-up. Otherwise Supabase keeps the password of whoever typed this address
 * first: a stranger could register your address with their own password, wait until you confirm it, and get in.
 *
 * Then it signs in again, because a session that began with a code never asks for the current password. Anyone at that
 * open computer could change it.
 */
export async function finish(email: string, password: string, profile?: ProfileChanges) {
  const { auth } = createClient()
  const saved = await auth.updateUser({ password })

  if (saved.error?.code === "weak_password") throw saved.error
  if (saved.error && saved.error.code !== "same_password") {
    await auth.signOut({ scope: "local" })
    throw new PlainError(
      "Your email address is confirmed, but your password wasn't saved. Please choose “Forgot password” to set it.",
    )
  }

  if (profile) await saveProfile(profile)

  const { error } = await auth.signInWithPassword({ email, password })
  if (error) throw error
}

/** On this device only. Supabase would otherwise end the session everywhere. */
export async function signOut() {
  const { error } = await createClient().auth.signOut({ scope: "local" })

  if (error) throw error

  return goTo("/sign-in")
}

export async function signOutOthers() {
  const { error } = await createClient().auth.signOut({ scope: "others" })

  if (error) throw error
}

/** Before big changes, because somebody else could be sitting at an open computer. */
async function checkPassword(email: string, password: string) {
  const { error } = await createClient().auth.signInWithPassword({ email, password })

  if (error?.code === "invalid_credentials") throw new PlainError("The current password is wrong.")
  if (error) throw error
}

/** Supabase then ends the sessions on all other devices. */
export async function changePassword(current: string, password: string) {
  const { error } = await createClient().auth.updateUser({ password, current_password: current })

  if (error) throw error
}

/** Sends a code to the old and to the new address. Like signUp(), it says nothing if the new one is taken. */
export async function requestEmailChange(oldEmail: string, newEmail: string, password: string) {
  await checkPassword(oldEmail, password)

  const { error } = await createClient().auth.updateUser({ email: newEmail })

  if (error && error.code !== "email_exists" && !justSent(error)) throw error
}

export async function enterEmailChangeCode(email: string, code: string) {
  const { error } = await createClient().auth.verifyOtp({ email, token: code.replace(/\D/g, ""), type: "email_change" })

  if (error) throw error
}

export async function deleteAccount(email: string, password: string) {
  await checkPassword(email, password)

  const response = await fetch("/api/account", { method: "DELETE" })

  if (!response.ok) throw new PlainError(await readError(response))

  // The sign-in page notices that the account is gone, says so, and ends the session.
  return goTo("/sign-in")
}
