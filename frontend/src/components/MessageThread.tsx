import { useEffect, useRef } from 'react';
import type { Message } from '@/types';
import { useAuth } from '@/hooks/useAuth';
import { User } from 'lucide-react';

interface Props {
  messages: Message[];
}

export function MessageThread({ messages }: Props) {
  const { user } = useAuth();
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (messages.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center text-sm text-gray-400">
        No messages yet. Say hello!
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-2 overflow-y-auto p-4">
      {messages.map((msg) => {
        const isMine = msg.sender.id === user?.id;
        return (
          <div
            key={msg.id}
            className={`flex items-end gap-2 ${isMine ? 'flex-row-reverse' : 'flex-row'}`}
          >
            {!isMine && (
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gray-200 text-gray-500">
                {msg.sender.avatar ? (
                  <img src={msg.sender.avatar} alt="" className="h-7 w-7 rounded-full object-cover" />
                ) : (
                  <User className="h-4 w-4" />
                )}
              </div>
            )}
            <div className={`group relative max-w-[70%]`}>
              <div
                className={`rounded-2xl px-3 py-2 text-sm ${
                  isMine
                    ? 'rounded-br-sm bg-blue-600 text-white'
                    : 'rounded-bl-sm bg-gray-100 text-gray-900'
                }`}
              >
                {msg.body}
              </div>
              <span
                className={`pointer-events-none absolute bottom-full mb-1 whitespace-nowrap rounded bg-gray-800 px-1.5 py-0.5 text-[10px] text-white opacity-0 transition-opacity group-hover:opacity-100 ${
                  isMine ? 'right-0' : 'left-0'
                }`}
              >
                {new Date(msg.created_at).toLocaleString()}
              </span>
            </div>
          </div>
        );
      })}
      <div ref={bottomRef} />
    </div>
  );
}
