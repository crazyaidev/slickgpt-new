import { createHash } from "node:crypto"

/**
 * The test page only exists for people whose link carries one of the secret codes in the setting TRY_CODES
 * (separated by commas, at least 8 characters each). Without that setting there is no page.
 */
export const isInvited = (code: unknown): code is string =>
  typeof code === "string" &&
  code.length >= 8 &&
  (process.env.TRY_CODES ?? "").split(",").some((known) => known.trim() === code)

/** OpenAI gets this instead of the code itself. */
export const codeForOpenAI = (code: string) => createHash("sha256").update(code).digest("hex")
