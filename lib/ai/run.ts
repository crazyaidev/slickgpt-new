// The only code in this app that asks an OpenAI model something.
import { limitSilence } from "../silence"
import { currentModel, MAX_SEARCHES } from "./models"
import { readAnswer, type Answer } from "./read-answer"

export const LONGEST_SILENCE_MS = 90_000

/** A form that the model fills in. Its answer is JSON with exactly these fields. */
export interface Form {
  name: string
  schema: object
}

export interface Question {
  apiKey: string
  model: string
  instructions: string
  turns: Array<{ role: "user" | "assistant" | "system"; content: string }>
  webSearch?: boolean
  maxOutputTokens?: number
  form?: Form
  /** A code for the person who asks. If someone breaks OpenAI's rules, OpenAI can block this person instead of the key. */
  person?: string
  /** Ends the call if nothing has arrived for this long. */
  maxSilenceMs?: number
  /** Called for each new piece of the answer. */
  onText?: (text: string) => void
}

/** OpenAI didn't answer, or not to the end. */
export class OpenAIError extends Error {
  /** OpenAI never started an answer, so it charges nothing. */
  readonly isFree: boolean
  /** Too many questions at the moment. Asking again later can work. */
  readonly isBusy: boolean

  /** The message is written for the owner of the key. */
  constructor(message: string, isFree: boolean, isBusy = false) {
    super(message)
    this.isFree = isFree
    this.isBusy = isBusy
  }
}

export function buildRequest({
  model,
  instructions,
  turns,
  webSearch,
  maxOutputTokens,
  form,
  person,
}: Question) {
  const { id, lowestEffort, maxOutputTokens: longestAnswer } = currentModel(model)

  return {
    model: id,
    instructions,
    // An empty message is a bubble that still waits for its answer.
    input: turns
      .filter((turn) => turn.content.trim())
      .map(({ role, content }) => ({ role, content })),
    // Searching needs a little thinking, for example to decide what to search for.
    reasoning: { effort: webSearch ? "low" : lowestEffort },
    max_output_tokens: maxOutputTokens ?? longestAnswer,
    stream: true,
    // Otherwise OpenAI keeps every answer for at least 30 days.
    store: false,
    ...(person ? { safety_identifier: person } : {}),
    ...(form ? { text: { format: { type: "json_schema", strict: true, ...form } } } : {}),
    ...(webSearch
      ? {
          tools: [{ type: "web_search" }],
          max_tool_calls: MAX_SEARCHES,
          include: ["web_search_call.action.sources"],
        }
      : {}),
  }
}

const toError = async (response: Response) => {
  const error = await response
    .json()
    .then((body) => body?.error as { code?: string; message?: string } | undefined)
    .catch(() => undefined)

  if (response.status === 401) {
    return new OpenAIError("OpenAI doesn't accept this API key. Please check it in Settings.", true)
  }

  if (error?.code === "insufficient_quota") {
    return new OpenAIError(
      "Your OpenAI account has no credit left. Add some on OpenAI's website, then try again.",
      true,
    )
  }

  if (response.status === 429) {
    return new OpenAIError(
      "Too many questions at once for your OpenAI account. Wait a minute, then try again.",
      true,
      true,
    )
  }

  return new OpenAIError(error?.message || `OpenAI answered with error ${response.status}.`, true)
}

const LOST_CONNECTION = "The connection to OpenAI was lost. Check your internet connection, then try again."

export async function askOpenAI(question: Question): Promise<Answer> {
  const { signal, heard, stop } = limitSilence(question.maxSilenceMs ?? LONGEST_SILENCE_MS)
  let hasStarted = false

  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${question.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(buildRequest(question)),
      signal,
    })

    if (!response.ok || !response.body) {
      throw await toError(response)
    }

    hasStarted = true

    const answer = await readAnswer(response.body, question.onText, heard)

    if (!answer.text.trim()) {
      throw new Error("The answer came back empty. Please try again.")
    }

    return answer
  } catch (error) {
    if (error instanceof OpenAIError) throw error

    // fetch reports every network problem as a TypeError.
    const isLost = signal.aborted || error instanceof TypeError
    throw new OpenAIError(isLost ? LOST_CONNECTION : (error as Error).message, !hasStarted && !signal.aborted)
  } finally {
    stop()
  }
}
