import type { Conversation } from '@/types';
import { User } from 'lucide-react';

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

interface Props {
  conversations: Conversation[];
  activeId: number | null;
  onSelect: (id: number) => void;
}

export function ConversationList({ conversations, activeId, onSelect }: Props) {
  if (conversations.length === 0) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-sm text-gray-400">
        No conversations yet.
      </div>
    );
  }

  return (
    <ul className="divide-y divide-gray-100">
      {conversations.map((conv) => {
        const isActive = conv.id === activeId;
        const ts = conv.last_message?.created_at ?? conv.created_at;

        return (
          <li key={conv.id}>
            <button
              onClick={() => onSelect(conv.id)}
              className={`w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors ${
                isActive ? 'bg-blue-50' : ''
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="relative shrink-0">
                  {conv.other_user.avatar ? (
                    <img
                      src={conv.other_user.avatar}
                      alt=""
                      className="h-10 w-10 rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-200 text-gray-500">
                      <User className="h-5 w-5" />
                    </div>
                  )}
                  {conv.unread_count > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-blue-600 text-[10px] font-bold text-white">
                      {conv.unread_count > 9 ? '9+' : conv.unread_count}
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <p className={`truncate text-sm font-medium ${isActive ? 'text-blue-700' : 'text-gray-900'}`}>
                      {conv.other_user.full_name}
                    </p>
                    <span className="ml-2 shrink-0 text-xs text-gray-400">
                      {timeAgo(ts)}
                    </span>
                  </div>
                  {conv.last_message ? (
                    <p className="truncate text-xs text-gray-500">{conv.last_message.body}</p>
                  ) : (
                    <p className="text-xs text-gray-400 italic">No messages yet</p>
                  )}
                  {conv.lesson && (
                    <p className="text-xs text-blue-500">
                      Lesson · {new Date(conv.lesson.scheduled_at).toLocaleDateString()}
                    </p>
                  )}
                </div>
              </div>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
