// Every OpenAI model name in this app is in this file, with what it costs.
// Prices are US dollars per million tokens, from OpenAI's model pages on 24 December 2026.
// OpenAI announces here when it switches a model off: https://developers.openai.com/api/docs/deprecations

import type { Usage } from "./read-answer"

export interface ChatModel {
  id: string
  /** Shown below the model box. */
  hint: string
  /** The lowest thinking level this model accepts. Hidden thinking is paid for and uses up maxOutputTokens. */
  lowestEffort: "none" | "low"
  maxOutputTokens: number
  price: { input: number; cachedInput: number; cacheWrite: number; output: number }
}

const luna: ChatModel = {
  id: "gpt-6-luna",
  hint: "Fast and cheap. Good enough for most chats.",
  lowestEffort: "none",
  maxOutputTokens: 8_000,
  price: { input: 0.1, cachedInput: 0.01, cacheWrite: 0.125, output: 0.5 },
}

const terra: ChatModel = {
  id: "gpt-6.1-terra",
  hint: "Writes better. Costs about 10 times as much as Luna.",
  lowestEffort: "none",
  maxOutputTokens: 8_000,
  price: { input: 1, cachedInput: 0.05, cacheWrite: 1.25, output: 5 },
}

const sol: ChatModel = {
  id: "gpt-6.2-sol",
  hint: "For hard questions. Thinks before it answers. Costs at least 20 times as much as Luna.",
  lowestEffort: "low",
  maxOutputTokens: 8_000,
  price: { input: 2, cachedInput: 0.1, cacheWrite: 2.5, output: 10 },
}

export const CHAT_MODELS: ChatModel[] = [luna, terra, sol]
export const DEFAULT_MODEL = luna.id
/** Plays the clients in the English practice and reads the messages. After a change, run `pnpm check:practice`. */
export const PRACTICE_MODEL = terra.id

/** On top of the tokens, for each search. The text a search brings back counts as input. */
export const WEB_SEARCH_PRICE = 0.01
/** How often one answer may search the web. */
export const MAX_SEARCHES = 3

/** With more input tokens than this, the whole request costs more. */
export const LONG_REQUEST = { overTokens: 272_000, inputFactor: 2, outputFactor: 1.5 }

/** In US dollars, without web searches. */
export function costOf(model: string, { input, cached, cacheWrites, output }: Usage) {
  const { price } = currentModel(model)
  const long = input > LONG_REQUEST.overTokens
  const inputCost =
    (input - cached - cacheWrites) * price.input + cached * price.cachedInput + cacheWrites * price.cacheWrite

  return (
    (inputCost * (long ? LONG_REQUEST.inputFactor : 1) +
      output * price.output * (long ? LONG_REQUEST.outputFactor : 1)) /
    1_000_000
  )
}

/**
 * Finds the current model for any stored name, because OpenAI switches old models off.
 * The first rule that fits counts.
 */
export function currentModel(name: string | null | undefined): ChatModel {
  const id = (name ?? "").trim().toLowerCase()

  if (id.includes("sol") || id.includes("astra")) return sol
  if (id.includes("terra")) return terra
  if (id.includes("luna") || id.includes("nano")) return luna
  if (/^(gpt-4o|gpt-4\.1|gpt-3\.5|chatgpt-4o)/.test(id)) return luna
  if (/^(gpt-5|o\d)/.test(id) && id.includes("mini")) return terra
  if (/^(gpt-5|gpt-4|o\d)/.test(id)) return sol

  return luna
}
