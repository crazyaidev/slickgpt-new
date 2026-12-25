// With accounts, the owner's OpenAI key pays for everybody. So everyone has a monthly allowance, and every question
// to the AI goes through reserve(). Only for the server.
import { createHash } from "node:crypto"

import { createAdminClient } from "../supabase/admin"
import type { Supabase } from "../supabase/server"
import { hasAI } from "./countries"
import { DOCUMENTS_PER_QUESTION } from "./documents"
import { costOf, currentModel, LONG_REQUEST, MAX_SEARCHES, WEB_SEARCH_PRICE } from "./models"
import type { Answer } from "./read-answer"
import { askOpenAI, OpenAIError, type Question } from "./run"

/** The request is refused, with a text that can be shown. */
export class Refusal extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

export interface Person {
  id: string
  allowanceCents: number
  timeZone: string
}

export const thisMonth = () => `${new Date().toISOString().slice(0, 7)}-01`

/** Who is asking, and whether they may use the AI. */
export async function getPerson(supabase: Supabase): Promise<Person> {
  const { data } = await supabase.auth.getClaims()
  if (!data) throw new Refusal("Please sign in first.", 401)

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, country, accepted_at, ai_allowance_cents, time_zone")
    .maybeSingle()

  if (error && error.message !== "blocked") throw error
  if (!profile) throw new Refusal("This account is blocked. Please write to the person who gave you access.", 403)
  if (!profile.accepted_at || !profile.country) {
    throw new Refusal("Please load the page again and answer the two questions first.", 403)
  }
  if (!hasAI(profile.country)) {
    throw new Refusal("OpenAI doesn't offer its services in your country, so the AI is switched off for you.", 403)
  }

  return { id: profile.id, allowanceCents: profile.ai_allowance_cents, timeZone: profile.time_zone }
}

/**
 * The most tokens this can have: one for every byte. English has one for about every four, but in "1,2,3" every sign is
 * one, and someone could send such texts on purpose.
 */
const countTokens = ({ instructions, turns }: Pick<Question, "instructions" | "turns">) =>
  turns.reduce((sum, turn) => sum + Buffer.byteLength(turn.content) + 20, Buffer.byteLength(instructions))

/** OpenAI reads at most this much of what its searches find. */
const SEARCH_TOKENS = 128_000

const toMicros = (dollars: number) => Math.ceil(dollars * 1_000_000)

/** The most this question can cost, in millionths of a dollar. */
export function highestCost(question: Omit<Question, "apiKey">) {
  const input = countTokens(question) + (question.webSearch ? SEARCH_TOKENS : 0)
  const output = question.maxOutputTokens ?? currentModel(question.model).maxOutputTokens
  const searches = question.webSearch ? MAX_SEARCHES * WEB_SEARCH_PRICE : 0

  return toMicros(costOf(question.model, { input, cached: 0, cacheWrites: input, output }) + searches)
}

const realCost = (model: string, { usage, searches }: Answer) =>
  usage && toMicros(costOf(model, usage) + searches * WEB_SEARCH_PRICE)

const CENT = 10_000
const inCents = (cents: number) => (cents === 1 ? "1 cent" : `${cents} cents`)

const describeShortage = (needed: number, left: number) => {
  const has = left >= CENT ? inCents(Math.floor(left / CENT)) : left > 0 ? "less than 1 cent" : "nothing"
  return `This answer could cost up to ${inCents(Math.ceil(needed / CENT))}, and you have ${has} left this month. On the 1st it starts again.`
}

/** OpenAI gets this instead of the account's id. If someone breaks its rules, it can block this person only. */
const codeFor = (person: Person) => createHash("sha256").update(person.id).digest("hex")

/**
 * Sets aside the most this question could cost. Without that, someone could send a hundred questions at once and
 * spend far more than the allowance before the first one is counted.
 */
export async function reserve(
  person: Person,
  purpose: "chat" | "title" | "documents" | "practice",
  question: Omit<Question, "apiKey" | "person" | "onText">,
) {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) throw new Error("The setting OPENAI_API_KEY is missing.")

  if (countTokens(question) > LONG_REQUEST.overTokens) {
    throw new Refusal(
      purpose === "documents"
        ? `For each question, the app reads your ${DOCUMENTS_PER_QUESTION} oldest documents. Together they're too long, so please delete one of them.`
        : "This is too long for one question. Please start a new chat, or shorten the text.",
      413,
    )
  }

  const admin = createAdminClient()
  const needed = highestCost(question)
  const { data: call, error } = await admin.rpc("ai_reserve", {
    p_user: person.id,
    p_micros: needed,
    p_purpose: purpose,
  })

  if (error) throw error
  if (!call) {
    const { data: usage } = await admin
      .from("ai_usage")
      .select("micros")
      .eq("user_id", person.id)
      .eq("month", thisMonth())
      .maybeSingle()

    throw new Refusal(describeShortage(needed, person.allowanceCents * CENT - (usage?.micros ?? 0)), 402)
  }

  const settle = async (cost: number) => {
    const { error } = await admin.rpc("ai_settle", { p_call: call, p_cost: cost })
    if (error) console.error("An AI call couldn't be settled:", call, error.message)
  }

  return {
    /** The question isn't asked after all. */
    cancel: () => settle(0),

    /** Asks, and then counts what it really cost. If nobody knows that, the full reservation counts. */
    async ask(onText?: (text: string) => void): Promise<Answer> {
      try {
        const answer = await askOpenAI({ ...question, apiKey, person: codeFor(person), onText })
        const cost = realCost(question.model, answer)
        if (cost !== undefined) await settle(cost)
        return answer
      } catch (error) {
        if (error instanceof OpenAIError && error.isFree) await settle(0)
        throw error
      }
    },
  }
}

/** For people who don't own the key. The real reason goes into the server's log. */
export function describeForUsers(error: unknown) {
  if (error instanceof Refusal) return error.message

  console.error("The AI didn't answer:", error)
  return error instanceof OpenAIError && error.isBusy
    ? "Too many people are asking something at the moment. Please try again in a minute."
    : "The AI doesn't answer at the moment. Please try again."
}

export const refuse = (error: unknown) =>
  Response.json({ error: describeForUsers(error) }, { status: error instanceof Refusal ? error.status : 502 })
