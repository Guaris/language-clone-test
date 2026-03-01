import { useState, useCallback, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { messagingApi } from '@/api/messaging';
import { ConversationList } from '@/components/ConversationList';
import { MessageThread } from '@/components/MessageThread';
import { MessageInput } from '@/components/MessageInput';
import { useWebSocket } from '@/hooks/useWebSocket';
import type { Message, TextLessonSubscription } from '@/types';

function SubscriptionBanner({ sub, teacherId }: { sub: TextLessonSubscription; teacherId?: number }) {
  const expiryDate = new Date(sub.expires_at).toLocaleDateString();
  if (sub.days_remaining <= 1 && sub.status === 'active') {
    return (
      <div className="bg-amber-50 px-4 py-1.5 text-xs text-amber-700 text-center border-b border-amber-200 flex items-center justify-center gap-2">
        <span>Expires tomorrow</span>
        {teacherId && (
          <Link to={`/teachers/${teacherId}`} className="underline font-medium">Renew</Link>
        )}
      </div>
    );
  }
  if (sub.status === 'active') {
    return (
      <div className="bg-green-50 px-4 py-1.5 text-xs text-green-700 text-center border-b border-green-200">
        Text access active · expires {expiryDate}
      </div>
    );
  }
  return null;
}

function ActiveThread({ conversationId }: { conversationId: number }) {
  const queryClient = useQueryClient();
  const [expiredError, setExpiredError] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['messages', conversationId],
    queryFn: () => messagingApi.listMessages(conversationId),
    staleTime: 0,
  });

  const { data: subscriptions } = useQuery({
    queryKey: ['my-subscriptions'],
    queryFn: messagingApi.listMySubscriptions,
    staleTime: 30_000,
  });

  const activeSub = subscriptions?.find((s) => s.conversation_id === conversationId);

  const messages = data?.results ?? [];

  // Mark read on mount and when new messages arrive
  useEffect(() => {
    messagingApi.markRead(conversationId).then(() => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      queryClient.invalidateQueries({ queryKey: ['unread-count'] });
    });
  }, [conversationId, messages.length, queryClient]);

  const handleIncoming = useCallback(
    (msg: Message | { error: string }) => {
      if ('error' in msg) {
        if (msg.error === 'subscription_expired') {
          setExpiredError(true);
        }
        return;
      }
      queryClient.setQueryData(
        ['messages', conversationId],
        (old: { results: Message[] } | undefined) => {
          if (!old) return { count: 1, next: null, previous: null, results: [msg] };
          // Avoid duplicates
          if (old.results.some((m) => m.id === (msg as Message).id)) return old;
          return { ...old, results: [...old.results, msg] };
        },
      );
      // Invalidate unread count since the other user sent a message
      queryClient.invalidateQueries({ queryKey: ['unread-count'] });
    },
    [conversationId, queryClient],
  );

  const { sendMessage, connected } = useWebSocket(conversationId, handleIncoming as (msg: Message) => void);

  const handleSend = useCallback(
    (body: string) => {
      sendMessage(body);
    },
    [sendMessage],
  );

  const isInputDisabled = !connected || expiredError;

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center text-sm text-gray-400">
        Loading messages…
      </div>
    );
  }

  return (
    <>
      {!connected && (
        <div className="bg-yellow-50 px-4 py-1.5 text-xs text-yellow-700 text-center border-b border-yellow-200">
          Connecting to live chat…
        </div>
      )}
      {activeSub && <SubscriptionBanner sub={activeSub} />}
      {expiredError && (
        <div className="bg-red-50 px-4 py-1.5 text-xs text-red-700 text-center border-b border-red-200">
          Your text lesson subscription has expired. Messaging is disabled.
        </div>
      )}
      <MessageThread messages={messages} />
      <MessageInput onSend={handleSend} disabled={isInputDisabled} />
    </>
  );
}

export function MessagingPage() {
  const { conversationId: paramId } = useParams<{ conversationId?: string }>();
  const navigate = useNavigate();

  const [activeId, setActiveId] = useState<number | null>(
    paramId ? Number(paramId) : null,
  );

  const { data: conversations = [], isLoading } = useQuery({
    queryKey: ['conversations'],
    queryFn: messagingApi.listConversations,
    staleTime: 10_000,
  });

  // Auto-select first conversation if none in URL
  useEffect(() => {
    if (!paramId && conversations.length > 0 && !activeId) {
      setActiveId(conversations[0].id);
      navigate(`/messages/${conversations[0].id}`, { replace: true });
    }
  }, [paramId, conversations, activeId, navigate]);

  const handleSelect = (id: number) => {
    setActiveId(id);
    navigate(`/messages/${id}`);
  };

  return (
    <div className="mx-auto flex h-[calc(100vh-4rem)] max-w-5xl overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
      {/* Sidebar */}
      <div className="flex w-72 shrink-0 flex-col border-r border-gray-200">
        <div className="border-b border-gray-200 px-4 py-3">
          <h1 className="text-base font-semibold text-gray-900">Messages</h1>
        </div>
        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="p-4 text-sm text-gray-400">Loading…</div>
          ) : (
            <ConversationList
              conversations={conversations}
              activeId={activeId}
              onSelect={handleSelect}
            />
          )}
        </div>
      </div>

      {/* Thread panel */}
      <div className="flex flex-1 flex-col">
        {activeId ? (
          <ActiveThread key={activeId} conversationId={activeId} />
        ) : (
          <div className="flex flex-1 items-center justify-center text-sm text-gray-400">
            Select a conversation to start messaging.
          </div>
        )}
      </div>
    </div>
  );
}
