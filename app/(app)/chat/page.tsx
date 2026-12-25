'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Bot,
  Database,
  Globe,
  Loader2,
  Menu,
  RotateCw,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';

import { CreateAgentDialog } from '@/components/agents/create-agent-dialog';
import { ModelSelect } from '@/components/agents/model-select';
import { ChatHistorySidebar } from '@/components/chat/chat-history-sidebar';
import { ChatInput } from '@/components/chat/chat-input';
import { ChatMessage } from '@/components/chat/chat-message';
import { SystemPromptSidebar } from '@/components/chat/system-prompt-sidebar';
import { Button } from '@/components/ui/button';
import { useSave } from '@/hooks/use-save';
import { useToast } from '@/hooks/use-toast';
import { AskError } from '@/lib/data/types';
import { useStore } from '@/lib/store';
import { atMost, cn } from '@/lib/utils';

export default function ChatPage() {
  const {
    currentAgentId,
    currentChatId,
    answeringChatId,
    failedChatId,
    agents,
    chatSessions,
    sendMessage,
    updateMessage,
    deleteMessage,
    truncateChatFromMessage,
    updateAgent,
    setCurrentAgentId,
    setCurrentChatId,
    refreshChat,
  } = useStore();
  const { toast } = useToast();
  const save = useSave();

  const [historyOpen, setHistoryOpen] = useState(false);
  const [systemPromptSidebarOpen, setSystemPromptSidebarOpen] = useState(false);
  const [failedEdit, setFailedEdit] = useState<{ id: string; text: string }>();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const isLoading = answeringChatId !== null;
  const currentAgent = agents.find((agent) => agent.id === currentAgentId);
  const currentChat = chatSessions.find((chat) => chat.id === currentChatId);
  const messages = currentChat?.messages;
  const lastMessage = messages?.at(-1);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: isLoading ? 'instant' : 'smooth',
    });
  }, [currentChatId, messages?.length, lastMessage?.content, isLoading]);

  const handleModelChange = (newModel: string) => {
    if (!currentAgentId || !currentAgent) {
      return;
    }

    void save(() => updateAgent(currentAgentId, { model: newModel }), {
      title: 'Model updated',
      description: `The agent will now use ${newModel}.`,
    });
  };

  /** Returns false if the text is neither saved nor on the screen, so that nobody loses it. */
  const send = async (content: string, webSearch = false, replaces?: string) => {
    try {
      await sendMessage(content, webSearch, replaces);
      return true;
    } catch (error) {
      toast({
        title: 'No answer',
        description: (error as Error).message,
        variant: 'destructive',
      });
      return error instanceof AskError && error.saved;
    }
  };

  /** Asks the last question again, unless its answer has arrived in the meantime. */
  const tryAgain = async (chatId: string) => {
    await atMost(3_000, refreshChat(chatId));

    const { chatSessions: chats } = useStore.getState();
    const last = chats.find((chat) => chat.id === chatId)?.messages?.at(-1);

    if (last?.role === 'user') {
      await send(last.content, last.webSearchUsed, last.id);
    }
  };

  const handleEditMessage = async (messageId: string, content: string) => {
    const message = messages?.find((entry) => entry.id === messageId);

    if (!message) {
      return;
    }

    setFailedEdit(undefined);

    const kept =
      message.role === 'user'
        ? await send(content, message.webSearchUsed, messageId)
        : await save(() => updateMessage(messageId, content));

    if (!kept) {
      setFailedEdit({ id: messageId, text: content });
    }
  };

  const handleDeleteMessage = (messageId: string) => {
    const message = messages?.find((entry) => entry.id === messageId);

    if (message?.role === 'user') {
      if (
        confirm(
          'Delete this message and everything that came after it in the conversation?',
        )
      ) {
        void save(() => truncateChatFromMessage(messageId));
      }
    } else if (message && confirm('Delete this assistant reply?')) {
      void save(() => deleteMessage(messageId));
    }
  };

  if (!currentAgent) {
    return (
      <div className="fixed inset-0 overflow-hidden bg-background text-foreground">
        <main className="flex h-full items-center justify-center overflow-y-auto px-6 py-12">
          <div className="mx-auto w-full max-w-3xl text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Sparkles className="h-7 w-7" />
            </div>
            <h1 className="mt-6 text-3xl font-semibold tracking-tight">
              Choose an agent to start chatting
            </h1>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              Each agent keeps its own conversation history, so you can switch
              between workflows without mixing context.
            </p>

            {agents.length > 0 ? (
              <div className="mt-8 grid gap-3 md:grid-cols-2">
                {agents.slice(0, 6).map((agent) => (
                  <button
                    key={agent.id}
                    type="button"
                    onClick={() => setCurrentAgentId(agent.id)}
                    className="rounded-[1.5rem] border border-border bg-card p-5 text-left transition-colors hover:bg-accent/40"
                  >
                    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                      <Bot className="h-5 w-5" />
                    </div>
                    <p className="font-medium">{agent.name}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {agent.model}
                    </p>
                  </button>
                ))}
              </div>
            ) : (
              <div className="mt-8 flex justify-center">
                <CreateAgentDialog />
              </div>
            )}
          </div>
        </main>
      </div>
    );
  }

  const starterPrompts = [
    {
      title: 'Draft a proposal',
      description: 'Turn a project brief into a concise, confident pitch.',
      prompt:
        'Help me draft a concise proposal for this project. Start by asking for the job post if needed.',
      webSearch: false,
    },
    {
      title: 'Summarize the brief',
      description: 'Pull out goals, risks, and the best next step.',
      prompt:
        'Summarize the project brief into client goals, likely risks, and a suggested response strategy.',
      webSearch: false,
    },
    {
      title: 'Polish rough notes',
      description: 'Rewrite my thoughts into a cleaner client-facing response.',
      prompt:
        'Turn my rough notes into a polished client-facing message with a clear structure.',
      webSearch: false,
    },
    {
      title: currentAgent.enableWebSearch ? 'Research live context' : 'Plan next steps',
      description: currentAgent.enableWebSearch
        ? 'Use web search to gather fresh context before answering.'
        : 'Break the work into a practical action plan.',
      prompt: currentAgent.enableWebSearch
        ? 'Research this company or client and give me a concise brief with useful talking points.'
        : 'Create a short execution plan for this task with milestones and deliverables.',
      webSearch: currentAgent.enableWebSearch,
    },
  ];

  return (
    <div className="fixed inset-0 overflow-hidden bg-background text-foreground">
      <div className="relative flex h-full min-w-0 overflow-hidden">
        {historyOpen ? (
          <button
            type="button"
            aria-label="Close chat history"
            className="absolute inset-0 z-20 bg-black/35 md:hidden"
            onClick={() => setHistoryOpen(false)}
          />
        ) : null}

        <div
          className={cn(
            'absolute inset-y-0 left-0 z-30 transition-transform md:relative md:translate-x-0',
            historyOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0',
          )}
        >
          <ChatHistorySidebar onClose={() => setHistoryOpen(false)} />
        </div>

        <div className="flex min-w-0 flex-1 flex-col bg-background">
          <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-border bg-background/95 px-2 sm:gap-3 sm:px-4 md:px-6">
            <div className="flex min-w-0 items-center gap-1 sm:gap-3">
              <Button
                size="icon"
                variant="ghost"
                className="h-9 w-9 rounded-full md:hidden"
                onClick={() => setHistoryOpen(true)}
                aria-label="Open chat history"
              >
                <Menu className="h-4 w-4" />
              </Button>

              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 rounded-full"
                asChild
              >
                <Link href="/agents" aria-label="Back to agents">
                  <ArrowLeft className="h-4 w-4" />
                </Link>
              </Button>

              <div className="min-w-0">
                <h1 className="truncate text-sm font-semibold md:text-base">
                  {currentAgent.name}
                </h1>
                <p className="truncate text-xs text-muted-foreground">
                  {currentChat && currentChat.title !== 'New Chat'
                    ? currentChat.title
                    : currentAgent.model}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
              <ModelSelect
                value={currentAgent.model}
                onChange={handleModelChange}
                className="h-9 w-[126px] rounded-full border-border bg-card text-xs sm:w-[150px] sm:text-sm md:w-[180px]"
              />

              <Button
                variant="outline"
                size="icon"
                className="h-9 w-9 rounded-full border-border bg-card"
                onClick={() => setSystemPromptSidebarOpen(true)}
              >
                <SlidersHorizontal className="h-4 w-4" />
              </Button>
            </div>
          </header>

          <div className="flex-1 overflow-y-auto">
            <div className="mx-auto flex min-h-full w-full max-w-4xl flex-col px-4 pb-6 pt-6 md:px-8">
              <div className="mb-6 flex flex-wrap gap-2">
                <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  {currentAgent.model}
                </div>
                {currentAgent.enableWebSearch ? (
                  <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
                    <Globe className="h-3.5 w-3.5 text-primary" />
                    Web search available
                  </div>
                ) : null}
                {currentAgent.knowledgeBaseId ? (
                  <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
                    <Database className="h-3.5 w-3.5 text-primary" />
                    Knowledge connected
                  </div>
                ) : null}
              </div>

              {currentChat && !messages ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-4 text-sm text-muted-foreground">
                  {failedChatId === currentChat.id ? (
                    <>
                      This chat couldn&apos;t be loaded.
                      <Button
                        variant="outline"
                        className="rounded-full"
                        onClick={() => setCurrentChatId(currentChat.id)}
                      >
                        <RotateCw className="h-4 w-4" />
                        Try again
                      </Button>
                    </>
                  ) : (
                    <Loader2
                      className="h-6 w-6 animate-spin"
                      aria-label="Loading the chat"
                    />
                  )}
                </div>
              ) : currentChat && messages && messages.length > 0 ? (
                <div className="flex-1">
                  {messages.map((message) => (
                    <ChatMessage
                      key={
                        failedEdit?.id === message.id
                          ? `${message.id}-again`
                          : message.id
                      }
                      message={message}
                      unsavedText={
                        failedEdit?.id === message.id ? failedEdit.text : undefined
                      }
                      onEdit={isLoading ? undefined : handleEditMessage}
                      onDelete={isLoading ? undefined : handleDeleteMessage}
                    />
                  ))}
                  {lastMessage?.role === 'user' && !isLoading ? (
                    <div className="flex flex-wrap items-center justify-end gap-3 text-sm text-muted-foreground">
                      This message has no answer yet.
                      <Button
                        variant="outline"
                        className="rounded-full"
                        onClick={() => void tryAgain(currentChat.id)}
                      >
                        <RotateCw className="h-4 w-4" />
                        Try again
                      </Button>
                    </div>
                  ) : null}
                </div>
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Bot className="h-7 w-7" />
                  </div>
                  <h2 className="mt-6 text-4xl font-semibold tracking-tight">
                    How can {currentAgent.name} help?
                  </h2>
                  <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
                    {currentAgent.systemPrompt}
                  </p>

                  <div className="mt-8 grid w-full max-w-3xl gap-3 md:grid-cols-2">
                    {starterPrompts.map((starter) => (
                      <button
                        key={starter.title}
                        type="button"
                        disabled={isLoading}
                        onClick={() => void send(starter.prompt, starter.webSearch)}
                        className="rounded-[1.5rem] border border-border bg-card p-5 text-left transition-colors hover:bg-accent/40"
                      >
                        <p className="font-medium">{starter.title}</p>
                        <p className="mt-2 text-sm leading-6 text-muted-foreground">
                          {starter.description}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} className="h-2 shrink-0" />
            </div>
          </div>

          <div className="shrink-0 border-t border-border bg-background/95 px-4 py-4 md:px-6">
            <ChatInput
              onSend={send}
              isLoading={isLoading || (currentChat !== undefined && !messages)}
            />
            <p className="mt-3 text-center text-xs text-muted-foreground">
              Responses are generated from this agent&apos;s prompt, chat history,
              and any tools you enable here.
            </p>
          </div>
        </div>
      </div>

      <SystemPromptSidebar
        isOpen={systemPromptSidebarOpen}
        onClose={() => setSystemPromptSidebarOpen(false)}
      />
    </div>
  );
}
