/* Typing indicator dots */

import React from 'react';
import { useStore } from '@/store/useStore';

interface Props {
  channelId: string;
}

export const TypingIndicator: React.FC<Props> = ({ channelId }) => {
  const typingUsers = useStore((s) => s.typingUsers[channelId] ?? []);
  const users = useStore((s) => s.users);
  const currentUserId = useStore((s) => s.currentUserId);

  const others = typingUsers.filter((u) => u !== currentUserId);
  if (others.length === 0) return null;

  const names = others.map((u) => users[u]?.displayName ?? 'Someone');
  let text: string;
  if (names.length === 1) text = `${names[0]} is typing`;
  else if (names.length === 2) text = `${names[0]} and ${names[1]} are typing`;
  else text = `${names[0]} and ${names.length - 1} others are typing`;

  return (
    <div className="flex items-center gap-2 px-4 h-6 text-xs text-dc-secondary">
      <span className="flex gap-0.5">
        <span className="w-1.5 h-1.5 rounded-full bg-dc-secondary animate-bounce-dot" style={{ animationDelay: '0s' }} />
        <span className="w-1.5 h-1.5 rounded-full bg-dc-secondary animate-bounce-dot" style={{ animationDelay: '0.2s' }} />
        <span className="w-1.5 h-1.5 rounded-full bg-dc-secondary animate-bounce-dot" style={{ animationDelay: '0.4s' }} />
      </span>
      <span className="font-medium">{text}</span>
    </div>
  );
};
