import { DEFAULT_MODEL } from "./ai/models"
import type { Question } from "./ai/run"

export const DEFAULT_CHAT_TITLE = "New Chat"

const LONGEST_FALLBACK = { words: 9, letters: 60 }
const LONGEST_TITLE = { words: 4, letters: 32 }

const INSTRUCTIONS = [
  "You generate navigation labels for saved chats.",
  "Read the user's initial request and the assistant's first complete reply.",
  "Return the shortest simple title that still identifies the topic and outcome.",
  "Use 2 to 4 words when possible.",
  "Do not copy the user's prompt verbatim unless it is already a short plain topic.",
  "Prefer a distilled topic label with a tiny outcome hint.",
  "Avoid punctuation, quotes, filler words, and sentence fragments.",
  "Return only the title text.",
].join(" ")

const toPlainText = (text: string) =>
  text
    .replace(/\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/[`*_>#-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()

/** What to ask the AI for a title. The beginning of a long text says enough about its topic. */
export const titleQuestion = (question: string, answer: string): Omit<Question, "apiKey"> => ({
  model: DEFAULT_MODEL,
  instructions: INSTRUCTIONS,
  turns: [
    {
      role: "user",
      content: `Initial user request:\n${toPlainText(question).slice(0, 4_000)}\n\nInitial assistant reply:\n${toPlainText(answer).slice(0, 4_000)}`,
    },
  ],
  maxOutputTokens: 100,
})

/** The AI's answer, made short enough for the list. Falls back to the first words of the question. */
export function toTitle(answer: string, question: string) {
  const title = toPlainText(answer.split(/\r?\n/u)[0] ?? "")
    .replace(/^[\s"',:;.!?-]+|[\s"',:;.!?-]+$/g, "")
    .split(" ")
    .slice(0, LONGEST_TITLE.words)
    .join(" ")
    .slice(0, LONGEST_TITLE.letters)
    .replace(/[\s,:;.!?-]+$/, "")

  return title || titleFromQuestion(question)
}

/** For when the AI can't be asked: the first words of the question, without "Can you help me to". */
export function titleFromQuestion(question: string) {
  const text = toPlainText(question)
  const core =
    text
      .replace(/^(please\s+)?(?:can|could|would|will)\s+you\s+/i, "")
      .replace(/^(please\s+)?help\s+me\s+(?:to\s+)?/i, "")
      .replace(/^(please\s+)?i\s+need\s+(?:you\s+to\s+)?/i, "")
      .replace(/^(please\s+)?let'?s\s+/i, "")
      .trim() || text
  const sentence = core.split(/(?:[.!?](?:\s|$)|\s-\s|\s\|\s)/)[0]?.trim() || core
  const start = sentence.split(" ").slice(0, LONGEST_FALLBACK.words).join(" ")
  const title = start
    .slice(0, LONGEST_FALLBACK.letters)
    .replace(/[,:;.!?-]+$/, "")
    .trim()

  if (!title) return DEFAULT_CHAT_TITLE
  return sentence.length > start.length || start.length > LONGEST_FALLBACK.letters ? `${title}...` : title
}
