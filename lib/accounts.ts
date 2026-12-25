/**
 * Accounts are on as soon as the app knows its Supabase project. Without these two settings it works as it always did:
 * everything stays in the browser, and people bring their own OpenAI key.
 *
 * Once everyone has an account, the old way can go: search for ACCOUNTS, and delete lib/data/browser.ts,
 * components/api-keys.tsx and app/api/openai.
 */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? ""

export const ACCOUNTS = Boolean(SUPABASE_URL && SUPABASE_KEY)
