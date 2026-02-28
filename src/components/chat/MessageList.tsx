/* ═══════════════════════════════════════════════════════
   Message List – scrollable message area
   ═══════════════════════════════════════════════════════ */

import React, { useRef, useEffect, useCallback } from 'react';
import { useStore } from '@/store/useStore';
import { MessageComponent } from './Message';
import type { Message } from '@/types';

interface Props {
  channelId: string;
  /** Replaces the default "Welcome!" header at the top of the scroll area */
  headerContent?: React.ReactNode;
  /** Rendered between the first message (OP) and the rest of the replies */
  afterFirstMessage?: React.ReactNode;
}

export const MessageList: React.FC<Props> = ({ channelId, headerContent, afterFirstMessage }) => {
  const messages = useStore((s) => s.messages[channelId] ?? []);
  const users = useStore((s) => s.users);
  const lastReadTs = useStore((s) => s.lastReadTimestamps[channelId] ?? 0);
  const currentUserId = useStore((s) => s.currentUserId);
  const markChannelRead = useStore((s) => s.markChannelRead);

  const bottomRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const prevLenRef = useRef(messages.length);

  // Auto-scroll on new messages
  useEffect(() => {
    if (messages.length > prevLenRef.current) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
    prevLenRef.current = messages.length;
  }, [messages.length]);

  // Scroll to bottom on channel change
  useEffect(() => {
    bottomRef.current?.scrollIntoView();
    markChannelRead(channelId);
  }, [channelId]);

  // Detect date separators & message grouping
  const grouped = groupMessages(messages);

  // New message divider
  let newDividerShown = false;
  // Track whether afterFirstMessage slot has been rendered
  let afterFirstRendered = false;
  // Count total messages so far to detect "first message"
  let globalMsgIndex = 0;

  return (
    <div
      ref={containerRef}
      className="flex-1 overflow-y-auto overflow-x-hidden px-4 scrollbar-thin"
      style={{ backgroundColor: 'var(--bg-primary)' }}
    >
      {/* Header – custom slot or default "Welcome!" */}
      {messages.length > 0 && (
        headerContent ? (
          <>{headerContent}</>
        ) : (
          <div className="pt-6 pb-4 mb-4 border-b border-dc">
            <h2 className="text-[32px] font-bold text-dc-primary mb-1">Welcome!</h2>
            <p className="text-dc-muted text-sm">This is the start of this conversation.</p>
          </div>
        )
      )}

      {messages.length === 0 && (
        <div className="flex items-center justify-center h-full">
          <div className="text-center">
            <div className="text-5xl mb-3">✨</div>
            <p className="text-dc-muted text-sm">No messages yet. Be the first to say something!</p>
          </div>
        </div>
      )}

      {grouped.map((group, gi) => (
        <React.Fragment key={gi}>
          {/* Date separator */}
          {group.dateSep && (
            <div className="flex items-center gap-2 my-4">
              <div className="flex-1 h-px" style={{ backgroundColor: 'var(--border-subtle)' }} />
              <span className="text-[11px] font-semibold text-dc-muted px-1">{group.dateSep}</span>
              <div className="flex-1 h-px" style={{ backgroundColor: 'var(--border-subtle)' }} />
            </div>
          )}

          {/* New messages divider */}
          {!newDividerShown && group.messages[0] && group.messages[0].timestamp > lastReadTs && group.messages[0].authorId !== currentUserId && lastReadTs > 0 && (() => { newDividerShown = true; return true; })() && (
            <div className="flex items-center gap-2 my-2">
              <div className="flex-1 h-px" style={{ backgroundColor: 'var(--red)' }} />
              <span className="text-[11px] font-semibold px-1" style={{ color: 'var(--red)' }}>NEW</span>
              <div className="flex-1 h-px" style={{ backgroundColor: 'var(--red)' }} />
            </div>
          )}

          {group.messages.map((msg, mi) => {
            const node = (
              <MessageComponent
                key={msg.id}
                message={msg}
                isGrouped={mi > 0 && isSameAuthorWindow(group.messages[mi - 1], msg)}
                channelId={channelId}
              />
            );
            globalMsgIndex++;
            // After the very first message, inject the afterFirstMessage slot
            if (globalMsgIndex === 1 && afterFirstMessage && !afterFirstRendered) {
              afterFirstRendered = true;
              return (
                <React.Fragment key={msg.id}>
                  {node}
                  {afterFirstMessage}
                </React.Fragment>
              );
            }
            return node;
          })}
        </React.Fragment>
      ))}

      <div ref={bottomRef} className="h-[30px] shrink-0" />
    </div>
  );
};

// ─── Helpers ──────────────────────────────────────────

interface MessageGroup {
  dateSep?: string;
  messages: Message[];
}

function groupMessages(messages: Message[]): MessageGroup[] {
  const groups: MessageGroup[] = [];
  let currentDate = '';

  for (const msg of messages) {
    const d = new Date(msg.timestamp);
    const dateStr = d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

    if (dateStr !== currentDate) {
      currentDate = dateStr;
      groups.push({ dateSep: dateStr, messages: [msg] });
    } else {
      if (groups.length === 0) groups.push({ messages: [] });
      groups[groups.length - 1].messages.push(msg);
    }
  }

  return groups;
}

function isSameAuthorWindow(a: Message, b: Message): boolean {
  return a.authorId === b.authorId && b.timestamp - a.timestamp < 7 * 60 * 1000 && !b.replyToId;
}
