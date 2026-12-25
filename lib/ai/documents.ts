import type { VectorDocument } from "../types"
import { DEFAULT_MODEL } from "./models"
import type { Question } from "./run"

/** Only the oldest documents are read for a question. There is no real search in them yet. */
export const DOCUMENTS_PER_QUESTION = 3

export const documentQuestion = (
  documents: Array<Pick<VectorDocument, "content">>,
  question: string,
): Omit<Question, "apiKey"> => ({
  model: DEFAULT_MODEL,
  instructions:
    "You are a helpful assistant. Use the provided context to answer questions. If the context doesn't contain relevant information, say so.",
  turns: [
    {
      role: "user",
      content: `Context:\n${documents.map(({ content }) => content).join("\n\n")}\n\nQuestion: ${question}`,
    },
  ],
})
