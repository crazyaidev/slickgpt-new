// Switches accounts on for a test. Import this first, because lib/accounts.ts reads the settings when it's loaded.
Object.assign(process.env, {
  NEXT_PUBLIC_SUPABASE_URL: "http://supabase.test",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
  SUPABASE_SECRET_KEY: "sb_secret_test",
  OPENAI_API_KEY: "sk-test",
})
