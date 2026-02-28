/* ═══════════════════════════════════════════════════════
   Threads Browser – dropdown showing threads in channel
   ═══════════════════════════════════════════════════════ */

import React, { useMemo, useState, useCallback } from 'react';
import { MessageSquare, Archive, X } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { formatTimestamp } from '@/lib/utils';
import { useClickOutside } from '@/hooks/useClickOutside';

interface ThreadsBrowserProps {
  channelId: string;
  onClose: () => void;
}

export const ThreadsBrowser: React.FC<ThreadsBrowserProps> = ({ channelId, onClose }) => {
  const rootRef = useClickOutside<HTMLDivElement>(useCallback(() => onClose(), [onClose]));
  const threads = useStore((s) => s.threads);
  const messages = useStore((s) => s.messages);
  const users = useStore((s) => s.users);
  const openSidePanel = useStore((s) => s.openSidePanel);

  const [showArchived, setShowArchived] = useState(false);

  const channelThreads = useMemo(() => {
    return Object.values(threads)
      .filter((t) => t.channelId === channelId)
      .sort((a, b) => {
        // Sort by last message timestamp or creation
        const aMessages = messages[a.id] ?? [];
        const bMessages = messages[b.id] ?? [];
        const aTime = aMessages.length > 0 ? aMessages[aMessages.length - 1].timestamp : 0;
        const bTime = bMessages.length > 0 ? bMessages[bMessages.length - 1].timestamp : 0;
        return bTime - aTime;
      });
  }, [threads, messages, channelId]);

  const activeThreads = channelThreads.filter((t) => !t.archived);
  const archivedThreads = channelThreads.filter((t) => t.archived);
  const displayedThreads = showArchived ? archivedThreads : activeThreads;

  return (
    <div
      ref={rootRef}
      className="absolute top-full right-0 mt-1 w-[340px] rounded-lg shadow-xl overflow-hidden z-50 animate-slide-up"
      style={{ backgroundColor: 'var(--bg-floating)', border: '1px solid var(--border-subtle)' }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-dc">
        <span className="text-sm font-semibold text-dc-primary">Threads</span>
        <button onClick={onClose} className="p-1 rounded text-dc-muted hover:text-dc-primary hover:bg-dc-hover transition-colors">
          <X size={16} />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-dc">
        <button
          onClick={() => setShowArchived(false)}
          className={`flex-1 text-center py-2 text-xs font-semibold transition-colors ${
            !showArchived
              ? 'text-dc-primary border-b-2 border-[var(--brand)]'
              : 'text-dc-muted hover:text-dc-secondary'
          }`}
        >
          Active ({activeThreads.length})
        </button>
        <button
          onClick={() => setShowArchived(true)}
          className={`flex-1 text-center py-2 text-xs font-semibold transition-colors ${
            showArchived
              ? 'text-dc-primary border-b-2 border-[var(--brand)]'
              : 'text-dc-muted hover:text-dc-secondary'
          }`}
        >
          <Archive size={12} className="inline mr-1" />
          Archived ({archivedThreads.length})
        </button>
      </div>

      {/* Thread list */}
      <div className="max-h-[300px] overflow-y-auto">
        {displayedThreads.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-dc-muted">
            <MessageSquare size={32} className="mb-2 opacity-40" />
            <span className="text-sm">
              {showArchived ? 'No archived threads' : 'No active threads in this channel'}
            </span>
          </div>
        ) : (
          displayedThreads.map((thread) => {
            const threadMsgs = messages[thread.id] ?? [];
            const lastMsg = threadMsgs.length > 0 ? threadMsgs[threadMsgs.length - 1] : null;
            const lastAuthor = lastMsg ? users[lastMsg.authorId] : null;
            const replyCount = threadMsgs.length;

            return (
              <button
                key={thread.id}
                onClick={() => {
                  openSidePanel('thread', thread.id);
                  onClose();
                }}
                className="w-full flex items-start gap-3 px-3 py-2.5 hover:bg-dc-hover transition-colors text-left"
              >
                <MessageSquare size={18} className="text-dc-muted mt-0.5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <span className="text-sm font-medium text-dc-primary truncate">{thread.name}</span>
                    {thread.archived && (
                      <span className="text-[10px] px-1 py-0.5 rounded bg-[var(--bg-modifier-accent)] text-dc-muted">Archived</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[11px] text-dc-muted">
                      {replyCount} {replyCount === 1 ? 'reply' : 'replies'}
                    </span>
                    {lastMsg && lastAuthor && (
                      <>
                        <span className="text-[11px] text-dc-muted">·</span>
                        <span className="text-[11px] text-dc-muted truncate">
                          {lastAuthor.displayName}: {lastMsg.content.slice(0, 40)}
                          {lastMsg.content.length > 40 ? '...' : ''}
                        </span>
                      </>
                    )}
                    {lastMsg && (
                      <span className="text-[10px] text-dc-muted ml-auto shrink-0">
                        {formatTimestamp(lastMsg.timestamp)}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};
