// The old way, for as long as there are no accounts: everything is in this browser's storage, and the browser asks
// OpenAI itself, with the person's own key.
import { documentQuestion, DOCUMENTS_PER_QUESTION } from "../ai/documents"
import { currentModel } from "../ai/models"
import { askOpenAI } from "../ai/run"
import { DEFAULT_CHAT_TITLE, titleFromQuestion } from "../chat-titles"
import { describe, PlainError } from "../errors"
import { OLD_NAMES, read } from "../legacy-storage"
import type { Agent, ChatSession, KnowledgeBase, Message, VectorDocument } from "../types"
import { AskError, type Data, type Workspace } from "./types"

type StoredChat = Omit<ChatSession, "messageCount" | "messages"> & { messages: Message[] }

export interface ApiKeys {
  openai: string
  pinecone: string
  webSearch: string
}

const NO_KEYS: ApiKeys = { openai: "", pinecone: "", webSearch: "" }

const write = (name: string, value: unknown) => localStorage.setItem(name, JSON.stringify(value))

export const readApiKeys = () => ({ ...NO_KEYS, ...read<Partial<ApiKeys>>(OLD_NAMES.apiKeys, {}) })
export const saveApiKeys = (keys: ApiKeys) => write(OLD_NAMES.apiKeys, keys)

const readAgents = () => read<Agent[]>(OLD_NAMES.agents, [])
const readChats = () => read<StoredChat[]>(OLD_NAMES.chats, [])
const readDocuments = () => read<VectorDocument[]>(OLD_NAMES.documents, [])

const changeChat = (id: string, change: (chat: StoredChat) => Partial<StoredChat>) =>
  write(
    OLD_NAMES.chats,
    readChats().map((chat) => (chat.id === id ? { ...chat, ...change(chat) } : chat)),
  )

const now = () => new Date().toISOString()

const before = (messages: Message[], messageId: string | undefined) => {
  const index = messages.findIndex((message) => message.id === messageId)
  return index === -1 ? messages : messages.slice(0, index)
}

const keyOrError = () => {
  const { openai } = readApiKeys()
  if (!openai) throw new PlainError("Please add your OpenAI API key in Settings.")
  return openai
}

export function loadFromBrowser(): Workspace {
  const stored = readAgents()
  const agents = stored.map((agent) => ({ ...agent, model: currentModel(agent.model).id }))
  const open = read<{ currentAgentId?: string; currentChatIdsByAgent?: Record<string, string> }>(
    OLD_NAMES.openChats,
    {},
  )

  if (agents.some((agent, index) => agent.model !== stored[index].model)) write(OLD_NAMES.agents, agents)

  return {
    agents,
    // Older versions made an empty chat whenever someone opened an agent.
    chats: readChats()
      .filter((chat) => chat.messages.length > 0)
      .map(({ id, agentId, title, messages, createdAt, updatedAt }) => ({
        id,
        agentId,
        title,
        messages,
        messageCount: messages.length,
        createdAt,
        updatedAt,
      })),
    knowledgeBases: read<KnowledgeBase[]>(OLD_NAMES.knowledgeBases, []),
    open: { agentId: open.currentAgentId ?? null, chatIds: open.currentChatIdsByAgent ?? {} },
  }
}

/** Asks for a title in the background. Without an answer, the first words of the question have to do. */
async function makeTitle(apiKey: string, question: string, answer: string) {
  try {
    const response = await fetch("/api/openai/chat-title", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": apiKey },
      body: JSON.stringify({ question, answer }),
    })
    const { title } = (await response.json()) as { title?: string }
    return title || titleFromQuestion(question)
  } catch {
    return titleFromQuestion(question)
  }
}

export const browserData: Data = {
  async loadAgents() {
    return loadFromBrowser().agents
  },

  async addAgent(agent) {
    write(OLD_NAMES.agents, [...readAgents(), agent])
  },

  async updateAgent(id, changes) {
    write(
      OLD_NAMES.agents,
      readAgents().map((agent) => (agent.id === id ? { ...agent, ...changes } : agent)),
    )
  },

  async deleteAgent(id) {
    write(
      OLD_NAMES.agents,
      readAgents().filter((agent) => agent.id !== id),
    )
    write(
      OLD_NAMES.chats,
      readChats().filter((chat) => chat.agentId !== id),
    )
  },

  async loadMessages(chatId) {
    return readChats().find((chat) => chat.id === chatId)?.messages ?? []
  },

  async updateMessage(chatId, messageId, content) {
    changeChat(chatId, ({ messages }) => ({
      messages: messages.map((message) => (message.id === messageId ? { ...message, content } : message)),
      updatedAt: now(),
    }))
  },

  async deleteMessage(chatId, messageId) {
    changeChat(chatId, ({ messages }) => ({
      messages: messages.filter((message) => message.id !== messageId),
      updatedAt: now(),
    }))
  },

  async deleteMessagesFrom(chatId, messageId) {
    changeChat(chatId, ({ messages }) => ({ messages: before(messages, messageId), updatedAt: now() }))
  },

  async deleteChat(id) {
    write(
      OLD_NAMES.chats,
      readChats().filter((chat) => chat.id !== id),
    )
  },

  async searchChats(agentId, text) {
    const wanted = text.toLowerCase()

    return readChats()
      .filter(
        (chat) =>
          chat.agentId === agentId &&
          [chat.title, ...chat.messages.map(({ content }) => content)].some((part) =>
            part.toLowerCase().includes(wanted),
          ),
      )
      .map((chat) => chat.id)
  },

  async saveOpenChats({ agentId, chatIds }) {
    write(OLD_NAMES.openChats, { currentAgentId: agentId, currentChatIdsByAgent: chatIds })
  },

  async loadDocuments() {
    return readDocuments()
  },

  async addDocument(document) {
    write(OLD_NAMES.documents, [...readDocuments(), document])
  },

  async deleteDocument(id) {
    write(
      OLD_NAMES.documents,
      readDocuments().filter((document) => document.id !== id),
    )
  },

  async ask({ agent, chatId, message, answerId, webSearch, replaces }, { onText, onTitle }) {
    let apiKey = ""
    let turns: Message[] = []

    try {
      apiKey = keyOrError()

      const chats = readChats()
      const chat = chats.find(({ id }) => id === chatId)
      turns = [...before(chat?.messages ?? [], replaces), message]

      const asked = {
        id: chatId,
        agentId: agent.id,
        title: DEFAULT_CHAT_TITLE,
        createdAt: message.timestamp,
        ...chat,
        messages: turns,
        updatedAt: message.timestamp,
      }
      write(OLD_NAMES.chats, [...chats.filter(({ id }) => id !== chatId), asked])
    } catch (error) {
      throw new AskError(describe(error), false)
    }

    const save = (answer: Message) =>
      changeChat(chatId, ({ messages }) =>
        // Not if the question was edited or deleted meanwhile, for example in another tab.
        messages.at(-1)?.id === message.id ? { messages: [...messages, answer], updatedAt: now() } : {},
      )

    const answer: Message = { id: answerId, role: "assistant", content: "", timestamp: now() }

    try {
      const { text, sources, citations, cutOff } = await askOpenAI({
        apiKey,
        model: agent.model,
        instructions: agent.systemPrompt,
        turns,
        webSearch,
        onText: (piece) => {
          answer.content += piece
          onText(piece)
        },
      })

      Object.assign(answer, {
        content: text,
        webSearchUsed: sources.length + citations.length > 0,
        citations: citations.length > 0 ? citations : undefined,
        sources: sources.length > 0 ? sources : undefined,
        cutOff: cutOff || undefined,
      })
      save(answer)
    } catch (error) {
      if (answer.content.trim()) save({ ...answer, cutOff: true })
      throw new AskError((error as Error).message, true)
    }

    if (turns.length === 1) {
      void makeTitle(apiKey, message.content, answer.content).then((title) => {
        changeChat(chatId, () => ({ title }))
        onTitle(title)
      })
    }

    return answer
  },

  async askDocuments(question) {
    return askOpenAI({
      apiKey: keyOrError(),
      ...documentQuestion(readDocuments().slice(0, DOCUMENTS_PER_QUESTION), question),
    })
  },
}
