import type { Agent, ChatSession, KnowledgeBase, Message, VectorDocument } from "../types"

/** What was open last, so that people can go on where they stopped. */
export interface OpenChats {
  agentId: string | null
  /** The last open chat of each agent. */
  chatIds: Record<string, string>
}

export interface Account {
  id: string
  email: string
  isAdmin: boolean
}

export interface Workspace {
  agents: Agent[]
  chats: ChatSession[]
  knowledgeBases: KnowledgeBase[]
  open: OpenChats
  account?: Account
}

export interface Question {
  agent: Agent
  chatId: string
  message: Message
  answerId: string
  webSearch: boolean
  /** The last message on the screen. Missing in a new chat. */
  last?: string
  /**
   * The message this one takes the place of. Everything after that message goes too, but only if "last" still is the
   * last message. Otherwise this person would lose messages from another device that they have never seen.
   */
  replaces?: string
}

export interface Listener {
  /** Called for each new piece of the answer. */
  onText: (text: string) => void
  /** Called later, if the chat gets a title. */
  onTitle: (title: string) => void
}

/** Asking failed. */
export class AskError extends Error {
  /** Whether the question is in the chat now, without an answer. */
  readonly saved: boolean

  constructor(message: string, saved: boolean) {
    super(message)
    this.saved = saved
  }
}

/** Everything the app stores, and every question to the AI. All of it fails with an error if it didn't work. */
export interface Data {
  loadAgents(): Promise<Agent[]>
  addAgent(agent: Agent): Promise<void>
  updateAgent(id: string, changes: Partial<Agent>): Promise<void>
  deleteAgent(id: string): Promise<void>

  loadMessages(chatId: string): Promise<Message[]>
  updateMessage(chatId: string, messageId: string, content: string): Promise<void>
  deleteMessage(chatId: string, messageId: string): Promise<void>
  /** Deletes this message and everything after it, but only if "last" still is the last message, as for a question. */
  deleteMessagesFrom(chatId: string, messageId: string, last: string): Promise<void>
  deleteChat(id: string): Promise<void>
  /** Looks in titles and messages. Returns the ids of the chats. */
  searchChats(agentId: string, text: string): Promise<string[]>
  saveOpenChats(open: OpenChats): Promise<void>

  loadDocuments(): Promise<VectorDocument[]>
  addDocument(document: VectorDocument): Promise<void>
  deleteDocument(id: string): Promise<void>

  /** Saves the question, asks the AI and saves the answer. Fails with an AskError. */
  ask(question: Question, listener: Listener): Promise<Message>
  askDocuments(question: string): Promise<{ text: string; cutOff: boolean }>
}
