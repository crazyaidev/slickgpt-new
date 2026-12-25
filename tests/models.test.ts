import assert from "node:assert/strict"
import { test } from "node:test"

import { CHAT_MODELS, costOf, currentModel, DEFAULT_MODEL, LONG_REQUEST } from "../lib/ai/models"

const LUNA = "gpt-6-luna"
const TERRA = "gpt-6.1-terra"
const SOL = "gpt-6.2-sol"

test("the models we offer stay what they are", () => {
  for (const model of CHAT_MODELS) assert.equal(currentModel(model.id), model)
  assert.equal(currentModel(DEFAULT_MODEL).id, LUNA)
})

test("every old name gets a current model", () => {
  const expected: Record<string, string> = {
    // The 16 names the app used to offer
    "gpt-5": SOL,
    "gpt-5.2": SOL,
    "gpt-5.2-pro": SOL,
    "gpt-5.1": SOL,
    "gpt-5-mini": TERRA,
    "gpt-4.1": LUNA,
    "gpt-4.1-mini": LUNA,
    "gpt-4o": LUNA,
    "gpt-4o-mini": LUNA,
    o3: SOL,
    "o3-mini": TERRA,
    "o1-preview": SOL,
    "o1-mini": TERRA,
    "gpt-4-turbo": SOL,
    "gpt-4": SOL,
    "gpt-3.5-turbo": LUNA,
    // Names people could pick from OpenAI's full list
    "gpt-5.6-sol": SOL,
    "gpt-6.3-astra": SOL,
    "gpt-5.6-terra": TERRA,
    "gpt-5.4-nano": LUNA,
    "gpt-5.4-mini": TERRA,
    "o4-mini": TERRA,
    "chatgpt-4o-latest": LUNA,
    "gpt-4o-2024-08-06": LUNA,
    "gpt-4o-search-preview": LUNA,
    "GPT-4O": LUNA,
    "gpt-realtime": LUNA,
  }

  for (const [old, current] of Object.entries(expected)) {
    assert.equal(currentModel(old).id, current, old)
  }
})

test("what an answer costs", () => {
  const million = 1_000_000
  const nothing = { input: 0, cached: 0, cacheWrites: 0, output: 0 }
  const cost = (usage: object) => Math.round(costOf(TERRA, { ...nothing, ...usage }) * 1e6) / 1e6

  assert.equal(cost({}), 0)
  assert.equal(cost({ output: million }), 5)
  assert.equal(cost({ input: 100_000 }), 0.1)
  // Text that OpenAI still remembers is cheaper, and remembering it costs a little more.
  assert.equal(cost({ input: 100_000, cached: 100_000 }), 0.005)
  assert.equal(cost({ input: 100_000, cacheWrites: 100_000 }), 0.125)
  // A very long request costs more as a whole.
  assert.equal(cost({ input: LONG_REQUEST.overTokens, output: 1_000 }), 0.277)
  assert.equal(cost({ input: LONG_REQUEST.overTokens + 1_000, output: 1_000 }), 0.5535)
})

test("a missing name gets the default model", () => {
  for (const name of [undefined, null, "", "  ", "something else"]) {
    assert.equal(currentModel(name).id, DEFAULT_MODEL)
  }
})
