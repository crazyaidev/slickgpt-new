'use client';

import type React from 'react';

import { useEffect, useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { MessageSquare, PenSquare, Search, Trash2, X } from 'lucide-react';

import { Robot } from '@/components/game/robot';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useSave } from '@/hooks/use-save';
import { data } from '@/lib/data';
import { byLatest, useStore } from '@/lib/store';
import { cn } from '@/lib/utils';

interface ChatHistorySidebarProps {
  onClose?: () => void;
}

export function ChatHistorySidebar({ onClose }: ChatHistorySidebarProps) {
  const {
    currentAgentId,
    agents,
    chatSessions,
    currentChatId,
    setCurrentChatId,
    startNewChat,
    deleteChatSession,
  } = useStore();
  const save = useSave();
  const [query, setQuery] = useState('');
  const [foundIds, setFoundIds] = useState<string[]>([]);
  const normalizedQuery = query.trim().toLowerCase();

  // Titles are searched right here. Messages are not all here, so the data layer looks through them.
  useEffect(() => {
    setFoundIds([]);
    if (!normalizedQuery || !currentAgentId) return;

    let isCurrent = true;
    const timer = setTimeout(() => {
      data
        .searchChats(currentAgentId, normalizedQuery)
        .then((ids) => {
          if (isCurrent) setFoundIds(ids);
        })
        .catch((error) => console.error('The search failed:', error));
    }, 250);

    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [normalizedQuery, currentAgentId]);

  if (!currentAgentId) {
    return null;
  }

  const currentAgent = agents.find((agent) => agent.id === currentAgentId);
  if (!currentAgent) {
    return null;
  }

  const agentChats = chatSessions
    .filter((session) => session.agentId === currentAgentId)
    .sort(byLatest);
  const filteredChats = normalizedQuery
    ? agentChats.filter(
        (session) =>
          session.title.toLowerCase().includes(normalizedQuery) ||
          foundIds.includes(session.id),
      )
    : agentChats;

  const handleNewChat = () => {
    startNewChat();
    onClose?.();
  };

  const handleDeleteChat = (
    chatId: string,
    title: string,
    event: React.MouseEvent,
  ) => {
    event.stopPropagation();

    if (confirm(`Delete “${title}” with all its messages?`)) {
      void save(() => deleteChatSession(chatId));
    }
  };

  const handleSelectChat = (chatId: string) => {
    setCurrentChatId(chatId);
    onClose?.();
  };

  const renderRelativeTime = (value: string) => {
    const timestamp = new Date(value);

    if (Number.isNaN(timestamp.getTime())) {
      return 'Recently';
    }

    return formatDistanceToNow(timestamp, { addSuffix: true });
  };

  const getDisplayTitle = (value: string) => {
    const normalizedTitle = value.trim().replace(/\s+/g, ' ') || 'New chat';

    if (normalizedTitle.length <= 40) {
      return normalizedTitle;
    }

    return `${normalizedTitle.slice(0, 37).trimEnd()}...`;
  };

  return (
    <aside className="flex h-full min-h-0 w-80 max-w-full flex-col border-r-2 bg-sidebar">
      <div className="border-b-2 px-4 py-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Robot seed={currentAgent.id} />
            <div className="min-w-0">
              <h2 className="truncate font-display text-base leading-tight text-sidebar-foreground">
                {currentAgent.name}
              </h2>
              <p className="mt-0.5 text-xs font-bold text-muted-foreground">
                {agentChats.length} saved chats
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="icon"
              onClick={handleNewChat}
              aria-label="Start a new chat"
            >
              <PenSquare className="h-4 w-4" />
            </Button>
            {onClose ? (
              <Button
                size="icon"
                variant="ghost"
                className="md:hidden"
                onClick={onClose}
                aria-label="Close chat history"
              >
                <X className="h-4 w-4" />
              </Button>
            ) : null}
          </div>
        </div>

        <div className="relative mt-4">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search chats"
            className="h-10 pl-10"
          />
        </div>
      </div>

      <ScrollArea className="min-h-0 flex-1">
        <div className="space-y-2 p-3">
          {filteredChats.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed px-4 py-6 text-sm text-muted-foreground">
              {normalizedQuery
                ? 'No chats match your search.'
                : 'Start a conversation and it will appear here for this agent.'}
            </div>
          ) : (
            filteredChats.map((session) => {
              const isActive = currentChatId === session.id;
              const chatTitle = session.title || 'New chat';
              const displayTitle = getDisplayTitle(chatTitle);

              return (
                <div
                  key={session.id}
                  className={cn(
                    'group grid grid-cols-[minmax(0,1fr)_auto] items-start gap-1 rounded-2xl border-2 transition-colors',
                    isActive
                      ? 'border-border bg-card'
                      : 'border-transparent hover:bg-sidebar-accent/60',
                  )}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectChat(session.id)}
                    className="flex min-w-0 w-full items-start gap-3 overflow-hidden px-3 py-3 text-left"
                  >
                    <div
                      className={cn(
                        'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
                        isActive
                          ? 'bg-sun text-ink'
                          : 'bg-muted text-muted-foreground',
                      )}
                    >
                      <MessageSquare className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1 overflow-hidden">
                      <p
                        className="truncate pr-1 text-sm font-extrabold text-sidebar-foreground"
                        title={chatTitle}
                      >
                        {displayTitle}
                      </p>
                      <p className="mt-1 truncate text-xs text-muted-foreground">
                        {renderRelativeTime(session.updatedAt)} / {session.messageCount}{' '}
                        messages
                      </p>
                    </div>
                  </button>

                  <div className="shrink-0 pr-2 pt-2">
                    <Button
                      size="icon"
                      variant="ghost"
                      className="size-8 rounded-xl opacity-100 transition-opacity hover:text-coral-ink md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100"
                      onClick={(event) =>
                        handleDeleteChat(session.id, displayTitle, event)
                      }
                      aria-label={`Delete ${chatTitle}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </ScrollArea>
    </aside>
  );
}
