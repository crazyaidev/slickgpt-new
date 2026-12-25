import { create } from "zustand"

import { DEFAULT_CHAT_TITLE } from "./chat-titles"
import { data } from "./data"
import { AskError, type Account, type OpenChats, type Workspace } from "./data/types"
import { describe, PlainError } from "./errors"
import type { Agent, ChatSession, KnowledgeBase, Message } from "./types"
import { atMost } from "./utils"

interface AppState {
  /** False until the first data is there. */
  loaded: boolean
  /** Missing while there are no accounts. */
  account: Account | null
  agents: Agent[]
  chatSessions: ChatSession[]
  knowledgeBases: KnowledgeBase[]
  currentAgentId: string | null
  /** Null on an empty screen, where the next message starts a new chat. */
  currentChatId: string | null
  currentChatIdsByAgent: Record<string, string>
  /** The chat that is waiting for its answer. */
  answeringChatId: string | null
  /** A chat whose messages couldn't be loaded. */
  failedChatId: string | null

  start: (workspace: Workspace) => void

  /** For forms, before they open: another device may have changed the agents since this page was loaded. Never fails. */
  refreshAgents: () => Promise<void>
  // Agents are saved first and then shown, because open forms copy the agent whenever it changes.
  addAgent: (agent: Agent) => Promise<void>
  updateAgent: (id: string, changes: Partial<Agent>) => Promise<void>
  deleteAgent: (id: string) => Promise<void>

  setCurrentAgentId: (id: string) => void
  setCurrentChatId: (id: string) => void
  startNewChat: () => void

  /** Loads the messages again, because another device may have changed them. */
  refreshChat: (id: string) => Promise<void>
  // Everything in a chat is shown first and then saved. If saving fails, it is put back.
  /** "replaces" is the message this one takes the place of. Fails with an AskError. */
  sendMessage: (content: string, webSearch: boolean, replaces?: string) => Promise<void>
  updateMessage: (messageId: string, content: string) => Promise<void>
  deleteMessage: (messageId: string) => Promise<void>
  truncateChatFromMessage: (messageId: string) => Promise<void>
  deleteChatSession: (id: string) => Promise<void>
}

const EMPTY = {
  loaded: false,
  account: null,
  agents: [],
  chatSessions: [],
  knowledgeBases: [],
  currentAgentId: null,
  currentChatId: null,
  currentChatIdsByAgent: {},
  answeringChatId: null,
  failedChatId: null,
}

export const byLatest = (a: ChatSession, b: ChatSession) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)

/** The chat this agent had open last, or else its newest one. */
const pickChat = (chats: ChatSession[], agentId: string, openChats: Record<string, string>) => {
  const own = chats.filter((chat) => chat.agentId === agentId)
  return (own.find((chat) => chat.id === openChats[agentId]) ?? own.sort(byLatest)[0])?.id ?? null
}

const now = () => new Date().toISOString()

export const useStore = create<AppState>((set, get) => {
  const changeChat = (id: string, change: (chat: ChatSession) => Partial<ChatSession>) =>
    set({
      chatSessions: get().chatSessions.map((chat) => (chat.id === id ? { ...chat, ...change(chat) } : chat)),
    })

  const setMessages = (chatId: string, change: (messages: Message[]) => Message[]) =>
    changeChat(chatId, (chat) => {
      const messages = change(chat.messages ?? [])
      return { messages, messageCount: messages.length }
    })

  /** Losing this is no harm: the app then starts in another chat. */
  const rememberOpenChats = () => {
    const open: OpenChats = { agentId: get().currentAgentId, chatIds: get().currentChatIdsByAgent }
    data.saveOpenChats(open).catch(() => {})
  }

  const show = (agentId: string, chatId: string | null) => {
    const currentChatIdsByAgent = { ...get().currentChatIdsByAgent }
    if (chatId) currentChatIdsByAgent[agentId] = chatId

    set({ currentAgentId: agentId, currentChatId: chatId, currentChatIdsByAgent })
    rememberOpenChats()
    if (chatId) void refreshChat(chatId)
  }

  const refreshChat = async (chatId: string) => {
    const findChat = () => get().chatSessions.find((chat) => chat.id === chatId)
    // The empty bubble that waits for the answer is only here.
    if (!findChat() || chatId === get().answeringChatId) return

    const before = findChat()?.messages
    set({ failedChatId: null })

    try {
      const messages = await data.loadMessages(chatId)
      // Not if something was sent or changed here in the meantime.
      if (findChat()?.messages === before) setMessages(chatId, () => messages)
    } catch (error) {
      console.error("The chat couldn't be loaded:", error)
      if (!before) set({ failedChatId: chatId })
    }
  }

  /** Shows a change at once, saves it, and takes it back if that fails. */
  const changeMessages = async (
    change: (messages: Message[]) => Message[],
    save: (chatId: string, last: string) => Promise<void>,
  ) => {
    const { currentChatId, chatSessions } = get()
    const before = chatSessions.find((chat) => chat.id === currentChatId)
    const last = before?.messages?.at(-1)
    if (!before || !last) return

    setMessages(before.id, change)

    try {
      await save(before.id, last.id)
    } catch (error) {
      changeChat(before.id, () => before)
      void refreshChat(before.id)
      throw new PlainError(describe(error))
    }
  }

  return {
    ...EMPTY,

    start: ({ agents, chats, knowledgeBases, open, account }) => {
      const currentAgentId = agents.some((agent) => agent.id === open.agentId) ? open.agentId : null
      // Forgets chats that are gone.
      const currentChatIdsByAgent = Object.fromEntries(
        Object.entries(open.chatIds).filter(([agentId, chatId]) =>
          chats.some((chat) => chat.id === chatId && chat.agentId === agentId),
        ),
      )
      const currentChatId = currentAgentId && pickChat(chats, currentAgentId, currentChatIdsByAgent)

      set({
        loaded: true,
        account: account ?? null,
        agents,
        chatSessions: chats,
        knowledgeBases,
        currentAgentId,
        currentChatId,
        currentChatIdsByAgent,
      })
      if (currentChatId) void refreshChat(currentChatId)
    },

    refreshAgents: async () => {
      // Nobody should wait long for a form. Without an answer, it shows what this page knows.
      const agents = await atMost(3_000, data.loadAgents()).catch(() => undefined)
      if (agents) set({ agents })
    },

    addAgent: async (agent) => {
      await data.addAgent(agent)
      set({ agents: [...get().agents, agent] })
    },

    updateAgent: async (id, changes) => {
      const dated = { ...changes, updatedAt: now() }
      await data.updateAgent(id, dated)
      set({ agents: get().agents.map((agent) => (agent.id === id ? { ...agent, ...dated } : agent)) })
    },

    deleteAgent: async (id) => {
      await data.deleteAgent(id)

      const { agents, chatSessions, currentAgentId, currentChatId } = get()
      const { [id]: _gone, ...currentChatIdsByAgent } = get().currentChatIdsByAgent
      const wasOpen = currentAgentId === id

      set({
        agents: agents.filter((agent) => agent.id !== id),
        chatSessions: chatSessions.filter((chat) => chat.agentId !== id),
        currentAgentId: wasOpen ? null : currentAgentId,
        currentChatId: wasOpen ? null : currentChatId,
        currentChatIdsByAgent,
      })
      rememberOpenChats()
    },

    setCurrentAgentId: (id) => show(id, pickChat(get().chatSessions, id, get().currentChatIdsByAgent)),

    setCurrentChatId: (id) => {
      const chat = get().chatSessions.find((entry) => entry.id === id)
      if (chat) show(chat.agentId, id)
    },

    startNewChat: () => set({ currentChatId: null }),

    refreshChat,

    sendMessage: async (content, webSearch, replaces) => {
      const { agents, chatSessions, currentAgentId, currentChatId, answeringChatId } = get()
      const agent = agents.find((entry) => entry.id === currentAgentId)
      if (!agent || answeringChatId) return

      const before = chatSessions.find((chat) => chat.id === currentChatId)
      const earlier = before?.messages ?? []
      const cutAt = replaces ? earlier.findIndex((message) => message.id === replaces) : -1
      const chatId = before?.id ?? crypto.randomUUID()
      const answerId = crypto.randomUUID()
      const message: Message = {
        id: crypto.randomUUID(),
        role: "user",
        content,
        timestamp: now(),
        webSearchUsed: webSearch,
      }
      const messages = [
        ...(cutAt === -1 ? earlier : earlier.slice(0, cutAt)),
        message,
        { id: answerId, role: "assistant" as const, content: "", timestamp: now() },
      ]
      const chat: ChatSession = {
        id: chatId,
        agentId: agent.id,
        title: DEFAULT_CHAT_TITLE,
        createdAt: message.timestamp,
        ...before,
        messages,
        messageCount: messages.length,
        updatedAt: message.timestamp,
      }

      const changeAnswer = (change: (answer: Message) => Message) =>
        setMessages(chatId, (list) => list.map((entry) => (entry.id === answerId ? change(entry) : entry)))

      set({
        chatSessions: [...chatSessions.filter((entry) => entry.id !== chatId), chat],
        currentChatId: chatId,
        currentChatIdsByAgent: { ...get().currentChatIdsByAgent, [agent.id]: chatId },
        answeringChatId: chatId,
      })

      try {
        const answer = await data.ask(
          {
            agent,
            chatId,
            message,
            answerId,
            webSearch,
            last: earlier.at(-1)?.id,
            replaces: cutAt === -1 ? undefined : replaces,
          },
          {
            onText: (text) => changeAnswer((shown) => ({ ...shown, content: shown.content + text })),
            onTitle: (title) => changeChat(chatId, () => ({ title })),
          },
        )
        changeAnswer(() => answer)
        set({ answeringChatId: null })
        rememberOpenChats()
      } catch (error) {
        set({ answeringChatId: null })
        const wasDeleted = !get().chatSessions.some((entry) => entry.id === chatId)
        if (wasDeleted) return

        if (error instanceof AskError && error.saved) {
          // Keeps what has arrived. An empty bubble goes, and the question then offers "Try again".
          setMessages(chatId, (list) =>
            list.flatMap((entry) =>
              entry.id !== answerId ? [entry] : entry.content.trim() ? [{ ...entry, cutOff: true }] : [],
            ),
          )
        } else {
          set({
            chatSessions: [
              ...get().chatSessions.filter((entry) => entry.id !== chatId),
              ...(before ? [before] : []),
            ],
            currentChatId: get().currentChatId === chatId ? (before?.id ?? null) : get().currentChatId,
          })
        }

        void refreshChat(chatId)
        throw error
      }
    },

    updateMessage: (messageId, content) =>
      changeMessages(
        (messages) => messages.map((message) => (message.id === messageId ? { ...message, content } : message)),
        (chatId) => data.updateMessage(chatId, messageId, content),
      ),

    deleteMessage: (messageId) =>
      changeMessages(
        (messages) => messages.filter((message) => message.id !== messageId),
        (chatId) => data.deleteMessage(chatId, messageId),
      ),

    truncateChatFromMessage: (messageId) =>
      changeMessages(
        (messages) => messages.slice(0, messages.findIndex((message) => message.id === messageId)),
        (chatId, last) => data.deleteMessagesFrom(chatId, messageId, last),
      ),

    deleteChatSession: async (id) => {
      const { chatSessions, currentChatId } = get()
      const deleted = chatSessions.find((chat) => chat.id === id)
      if (!deleted) return

      const left = chatSessions.filter((chat) => chat.id !== id)
      set({ chatSessions: left })
      if (currentChatId === id) show(deleted.agentId, pickChat(left, deleted.agentId, {}))

      try {
        await data.deleteChat(id)
      } catch (error) {
        set({ chatSessions: [...get().chatSessions, deleted] })
        throw new PlainError(describe(error))
      }
    },
  }
})
