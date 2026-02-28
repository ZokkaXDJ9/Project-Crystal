/* ═══════════════════════════════════════════════════════
   PinnedMessages – popup showing all pinned messages in a channel
   ═══════════════════════════════════════════════════════ */

import React from 'react';
import { Pin, X } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { Avatar } from '../ui/Avatar';
import { formatTimestamp } from '@/lib/utils';
import { renderMarkdown } from '@/lib/markdown';
import { useClickOutside } from '@/hooks/useClickOutside';

interface Props {
  channelId: string;
  onClose: () => void;
}

export const PinnedMessages: React.FC<Props> = ({ channelId, onClose }) => {
  const messages = useStore((s) => s.messages[channelId] ?? []);
  const users = useStore((s) => s.users);
  const togglePin = useStore((s) => s.togglePin);
  const channels = useStore((s) => s.channels);
  const roles = useStore((s) => s.roles);
  const servers = useStore((s) => s.servers);
  const activeServerId = useStore((s) => s.activeServerId);
  const setActiveChannel = useStore((s) => s.setActiveChannel);
  const allMessages = useStore((s) => s.messages);

  const rootRef = useClickOutside<HTMLDivElement>(onClose);

  const serverEmojis = activeServerId ? servers[activeServerId]?.emojis : undefined;
  const markdownContext = { users, roles, channels, onChannelClick: setActiveChannel, serverEmojis, messages: allMessages };

  const pinnedMessages = messages
    .filter((m) => m.pinned)
    .sort((a, b) => b.timestamp - a.timestamp);

  return (
    <div
      ref={rootRef}
      className="absolute top-full right-0 mt-1 w-[420px] rounded-lg shadow-xl overflow-hidden z-50 animate-slide-up"
      style={{ backgroundColor: 'var(--bg-floating)', border: '1px solid var(--border-subtle)' }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-dc">
        <div className="flex items-center gap-2">
          <Pin size={16} className="text-dc-muted" />
          <span className="text-sm font-semibold text-dc-primary">Pinned Messages</span>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded text-dc-muted hover:text-dc-primary hover:bg-dc-hover transition-colors"
        >
          <X size={16} />
        </button>
      </div>

      {/* Messages List */}
      <div className="max-h-[400px] overflow-y-auto">
        {pinnedMessages.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
            <Pin size={40} className="text-dc-muted opacity-30 mb-3" />
            <span className="text-sm font-medium text-dc-primary mb-1">
              This channel doesn't have any pinned messages... yet.
            </span>
            <span className="text-xs text-dc-muted max-w-[280px]">
              Pin important messages so they're easy to find later. Right-click or hover a message and choose "Pin Message".
            </span>
          </div>
        ) : (
          pinnedMessages.map((msg) => {
            const author = users[msg.authorId];
            if (!author) return null;
            return (
              <div
                key={msg.id}
                className="px-4 py-3 hover:bg-dc-hover transition-colors border-b border-dc last:border-b-0 group/pin"
              >
                <div className="flex items-start gap-3">
                  <Avatar
                    name={author.displayName}
                    color={author.avatarColor}
                    size={32}
                    isBot={author.isBot}
                    avatarUrl={author.avatarUrl}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-2 mb-0.5">
                      <span className="text-sm font-medium text-dc-primary">
                        {author.displayName}
                      </span>
                      <span className="text-[10px] text-dc-muted">
                        {formatTimestamp(msg.timestamp)}
                      </span>
                    </div>
                    <div className="text-sm text-dc-secondary leading-[1.25rem] break-words line-clamp-4">
                      {renderMarkdown(msg.content, markdownContext)}
                    </div>
                  </div>
                  {/* Unpin button */}
                  <button
                    onClick={() => togglePin(channelId, msg.id)}
                    className="opacity-0 group-hover/pin:opacity-100 p-1 rounded text-dc-muted hover:text-[var(--red)] hover:bg-dc-hover transition-all shrink-0"
                    title="Unpin message"
                  >
                    <X size={14} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
