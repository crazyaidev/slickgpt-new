import type { URLCitation, WebSearchSource } from "../types"

/** What an answer used, in tokens. The cached ones are part of the input and cost less. */
export interface Usage {
  input: number
  cached: number
  cacheWrites: number
  output: number
}

export interface Answer {
  text: string
  /** Every page a web search looked at. */
  sources: WebSearchSource[]
  /** The pages the answer refers to. */
  citations: URLCitation[]
  /** How often it searched the web. Each time costs extra. */
  searches: number
  /** True if the answer stopped before it was finished: too long, stopped by a filter, or the connection ended. */
  cutOff: boolean
  /** Missing if the connection ended too early. */
  usage?: Usage
}

interface OutputItem {
  type?: string
  action?: { type?: string; sources?: Array<{ url?: string }> }
  content?: Array<{ annotations?: Array<Partial<URLCitation>> }>
}

interface StreamEvent {
  type?: string
  delta?: string
  message?: string
  item?: OutputItem
  response?: {
    error?: { message?: string } | null
    usage?: {
      input_tokens?: number
      input_tokens_details?: { cached_tokens?: number; cache_write_tokens?: number }
      output_tokens?: number
    } | null
  }
}

const isWebAddress = (url: string | undefined): url is string =>
  /^https?:\/\//i.test(url ?? "")

const parseLine = (line: string): StreamEvent | null => {
  if (!line.startsWith("data:")) return null

  try {
    return JSON.parse(line.slice("data:".length)) as StreamEvent
  } catch {
    return null
  }
}

const collectLinks = (item: OutputItem, answer: Answer) => {
  if (item.type === "web_search_call" && item.action?.type === "search") answer.searches++

  for (const { url } of item.action?.sources ?? []) {
    if (isWebAddress(url) && !answer.sources.some((source) => source.url === url)) {
      answer.sources.push({ url })
    }
  }

  for (const { type, url, title, start_index = 0, end_index = 0 } of (item.content ?? []).flatMap(
    (part) => part.annotations ?? [],
  )) {
    if (
      type === "url_citation" &&
      isWebAddress(url) &&
      !answer.citations.some((citation) => citation.url === url)
    ) {
      answer.citations.push({ type, url, title: title || url, start_index, end_index })
    }
  }
}

/**
 * Reads an answer from OpenAI's Responses API while it arrives.
 * The network can cut the stream anywhere, even in the middle of a letter, so the unfinished end of each piece waits
 * for the next one.
 */
export async function readAnswer(
  body: ReadableStream<Uint8Array>,
  onText: (text: string) => void = () => {},
  /** Called whenever anything arrives, also while the model is still thinking or searching. */
  onPiece: () => void = () => {},
): Promise<Answer> {
  const answer: Answer = { text: "", sources: [], citations: [], searches: 0, cutOff: true }
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let unfinished = ""

  const addText = (text: string | undefined) => {
    if (!text) return
    answer.text += text
    onText(text)
  }

  const handle = (event: StreamEvent) => {
    const usage = event.response?.usage

    if (usage) {
      answer.usage = {
        input: usage.input_tokens ?? 0,
        cached: usage.input_tokens_details?.cached_tokens ?? 0,
        cacheWrites: usage.input_tokens_details?.cache_write_tokens ?? 0,
        output: usage.output_tokens ?? 0,
      }
    }

    switch (event.type) {
      case "response.output_text.delta":
      case "response.refusal.delta":
        addText(event.delta)
        break
      case "response.output_item.added":
        // Before a web search the model may say what it is about to do. The answer then starts as a new message.
        if (event.item?.type === "message" && answer.text) addText("\n\n")
        break
      case "response.output_item.done":
        if (event.item) collectLinks(event.item, answer)
        break
      case "response.completed":
        answer.cutOff = false
        break
      case "response.failed":
        throw new Error(event.response?.error?.message || "OpenAI couldn't finish this answer.")
      case "error":
        throw new Error(event.message || "OpenAI reported an error.")
    }
  }

  try {
    while (true) {
      const { done, value } = await reader.read()
      onPiece()
      const lines = (unfinished + (done ? decoder.decode() : decoder.decode(value, { stream: true }))).split("\n")
      unfinished = done ? "" : (lines.pop() ?? "")

      for (const line of lines) {
        const event = parseLine(line)
        if (event) handle(event)
      }

      if (done) return answer
    }
  } finally {
    // Ends the connection if something went wrong halfway.
    await reader.cancel().catch(() => {})
  }
}
