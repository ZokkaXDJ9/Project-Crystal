/* ═══════════════════════════════════════════════════════
   SidePanel – thread / forum-post / pending-thread view
   Resizable, hides member list, 
   thread header with title + "Started by" + bell + ⋯ + X
   ═══════════════════════════════════════════════════════ */

import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  X, Hash, Lock, Bell, BellOff, MoreHorizontal, MessageSquare, LogOut, Copy, Link,
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import { MessageList } from '../chat/MessageList';
import { MessageComposer } from '../chat/MessageComposer';
import { TypingIndicator } from '../chat/TypingIndicator';
import { Avatar } from '../ui/Avatar';
import { renderMarkdown } from '@/lib/markdown';
import { formatTimestamp } from '@/lib/utils';
import { useContextMenu, ContextMenu } from '../ui/ContextMenu';
import { usePermissions } from '@/lib/usePermissions';

/* ─── Constants ──────────────────────────────────── */
const MIN_WIDTH = 340;
const MAX_WIDTH = 680;
const DEFAULT_WIDTH = 420;

export const SidePanel: React.FC = () => {
  /* ─── Store ──────────────────────────────────────── */
  const sidePanel = useStore((s) => s.sidePanel);
  const pendingThread = useStore((s) => s.pendingThread);
  const closeSidePanel = useStore((s) => s.closeSidePanel);
  const cancelPendingThread = useStore((s) => s.cancelPendingThread);
  const threads = useStore((s) => s.threads);
  const forumPosts = useStore((s) => s.forumPosts);
  const channels = useStore((s) => s.channels);
  const users = useStore((s) => s.users);
  const roles = useStore((s) => s.roles);
  const servers = useStore((s) => s.servers);
  const activeServerId = useStore((s) => s.activeServerId);
  const setActiveThread = useStore((s) => s.setActiveThread);
  const setActiveForumPost = useStore((s) => s.setActiveForumPost);
  const setActiveChannel = useStore((s) => s.setActiveChannel);
  const sendMessage = useStore((s) => s.sendMessage);
  const createThread = useStore((s) => s.createThread);
  const openSidePanel = useStore((s) => s.openSidePanel);
  const leaveThread = useStore((s) => s.leaveThread);
  const allMessages = useStore((s) => s.messages);
  const ctxMenu = useContextMenu();

  const serverEmojis = activeServerId ? servers[activeServerId]?.emojis : undefined;
  const markdownCtx = { users, roles, channels, onChannelClick: setActiveChannel, serverEmojis, messages: allMessages };

  /* ─── Pending thread state ───────────────────────── */
  const [threadName, setThreadName] = useState(pendingThread?.name ?? '');
  const [pendingContent, setPendingContent] = useState('');

  // Sync threadName when pendingThread changes
  useEffect(() => {
    if (pendingThread) setThreadName(pendingThread.name);
  }, [pendingThread?.messageId]);

  /* ─── Resizing ───────────────────────────────────── */
  const [width, setWidth] = useState(DEFAULT_WIDTH);
  const dragging = useRef(false);
  const startX = useRef(0);
  const startW = useRef(DEFAULT_WIDTH);

  const onMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    dragging.current = true;
    startX.current = e.clientX;
    startW.current = width;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  }, [width]);

  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      if (!dragging.current) return;
      const delta = startX.current - e.clientX;
      setWidth(Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, startW.current + delta)));
    };
    const onMouseUp = () => {
      dragging.current = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
    return () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };
  }, []);

  /* ─── Determine mode ─────────────────────────────── */
  const isPending = !!pendingThread && !sidePanel;
  const isThread = sidePanel?.type === 'thread';
  const isForumPost = sidePanel?.type === 'forumPost';

  const thread = isThread ? threads[sidePanel.id] : null;
  const post = isForumPost ? forumPosts[sidePanel.id] : null;

  // For pending/thread, look up parent message
  const parentMsg = useStore((s) => {
    if (isPending && pendingThread) {
      const msgs = s.messages[pendingThread.channelId] ?? [];
      return msgs.find((m) => m.id === pendingThread.messageId) ?? null;
    }
    if (isThread && thread) {
      const msgs = s.messages[thread.channelId] ?? [];
      return msgs.find((m) => m.id === thread.parentMessageId) ?? null;
    }
    return null;
  });
  const parentAuthor = parentMsg ? users[parentMsg.authorId] : null;

  // Nothing to show
  if (!sidePanel && !pendingThread) return null;

  const channelId = sidePanel?.id ?? '';
  const parentChannelId = isThread ? thread?.channelId : isForumPost ? post?.channelId : pendingThread?.channelId;
  const { canManageMessages } = usePermissions(parentChannelId ?? undefined);
  const isLocked = isForumPost && post?.locked;

  /* ─── Handlers ───────────────────────────────────── */
  const handleClose = () => {
    if (isPending) cancelPendingThread();
    else closeSidePanel();
  };

  const handleOpenFull = () => {
    if (isThread && thread) {
      setActiveChannel(thread.channelId);
      setActiveThread(thread.id);
    } else if (isForumPost && post) {
      setActiveChannel(post.channelId);
      setActiveForumPost(post.id);
    }
  };

  const handlePendingSend = () => {
    if (!pendingContent.trim() || !pendingThread) return;
    const name = threadName.trim() || pendingThread.name;
    createThread(pendingThread.channelId, pendingThread.messageId, name);
    setTimeout(() => {
      const state = useStore.getState();
      if (state.activeThreadId) {
        sendMessage(state.activeThreadId, pendingContent.trim());
        openSidePanel('thread', state.activeThreadId);
      }
    }, 0);
    setPendingContent('');
    setThreadName('');
  };

  const handleThreadCtx = useCallback((e: React.MouseEvent) => {
    if (!thread) return;
    const serverId = thread.channelId ? channels[thread.channelId]?.serverId : undefined;
    ctxMenu.open(e, [
      { items: [{ id: 'leave', label: 'Leave Thread', icon: <LogOut size={16} />, onClick: () => { leaveThread(thread.id); closeSidePanel(); } }] },
      { items: [
        { id: 'copy-link', label: 'Copy Thread Link', icon: <Link size={16} />, onClick: () => navigator.clipboard.writeText(`${window.location.origin}/channels/${serverId ?? ''}/${thread.id}`) },
        { id: 'copy-id', label: 'Copy Thread ID', icon: <Copy size={16} />, onClick: () => navigator.clipboard.writeText(thread.id) },
      ] },
    ]);
  }, [thread, channels, ctxMenu, leaveThread, closeSidePanel]);

  /* ─── Determine title ────────────────────────────── */
  let headerTitle = '';
  if (isPending) headerTitle = 'New Thread';
  else if (isThread) headerTitle = thread?.name ?? 'Thread';
  else if (isForumPost) headerTitle = post?.title ?? 'Post';

  const threadStarter = isThread && thread ? users[thread.participantIds?.[0] ?? ''] : null;

  /* ─── Thread header content (inside scroll area) ─── */
  const threadHeaderContent = isThread && thread ? (
    <div className="pt-6 pb-3 mb-4 border-b border-dc">
      <h2 className="text-xl font-bold text-dc-primary">{thread.name}</h2>
      {threadStarter && (
        <p className="text-sm text-dc-muted mt-1">
          Started by <span className="font-medium text-dc-primary">{threadStarter.displayName}</span>
        </p>
      )}
    </div>
  ) : undefined;

  /* ─── Render ─────────────────────────────────────── */
  return (
    <div
      className="flex flex-col border-l border-dc shrink-0 relative"
      style={{ width, backgroundColor: 'var(--bg-primary)' }}
    >
      {/* Resize handle */}
      <div
        onMouseDown={onMouseDown}
        className="absolute left-0 top-0 bottom-0 w-1 cursor-col-resize z-10 hover:bg-[var(--brand)] transition-colors"
        style={{ marginLeft: -2 }}
      />

      {/* Header */}
      <div
        className="h-12 px-4 flex items-center gap-2 border-b border-dc shrink-0"
        style={{ backgroundColor: 'var(--bg-primary)' }}
      >
        {isPending ? (
          <>
            <MessageSquare size={18} className="text-dc-muted shrink-0" />
            <span className="font-semibold text-dc-primary text-sm flex-1">{headerTitle}</span>
          </>
        ) : (
          <>
            {isThread ? <Hash size={18} className="text-dc-muted shrink-0" /> : <MessageSquare size={18} className="text-dc-muted shrink-0" />}
            <button
              onClick={handleOpenFull}
              className="font-semibold text-dc-primary text-sm truncate flex-1 text-left hover:underline"
              title="Open full view"
            >
              {headerTitle}
            </button>
            {isThread && (
              <button
                onClick={(e) => handleThreadCtx(e)}
                className="p-1.5 rounded text-dc-interactive hover:text-dc-interactive-hover hover:bg-dc-hover transition-colors shrink-0"
                title="More options"
              >
                <MoreHorizontal size={16} />
              </button>
            )}
          </>
        )}
        <button
          onClick={handleClose}
          className="p-1.5 rounded text-dc-interactive hover:text-dc-interactive-hover hover:bg-dc-hover transition-colors shrink-0"
          title="Close panel"
        >
          <X size={16} />
        </button>
      </div>

      {/* ─── Body ────────────────────────────────────── */}
      {isPending ? (
        <>
          {/* Thread name input */}
          <div className="px-4 pt-4 pb-2 shrink-0">
            <label className="text-xs font-medium text-dc-muted uppercase tracking-wide">Thread Name (Optional)</label>
            <input
              type="text"
              value={threadName}
              onChange={(e) => setThreadName(e.target.value)}
              className="w-full mt-1.5 px-3 py-1.5 rounded text-sm text-dc-primary bg-transparent border border-dc outline-none focus:border-[var(--brand)] transition-colors"
              placeholder="New Thread"
            />
          </div>

          {/* Parent message */}
          {parentMsg && parentAuthor && (
            <div className="px-4 py-3 border-b border-dc" style={{ backgroundColor: 'var(--bg-secondary)' }}>
              <div className="flex items-center gap-2 mb-1">
                <Avatar name={parentAuthor.displayName} color={parentAuthor.avatarColor} size={24} avatarUrl={parentAuthor.avatarUrl} />
                <span className="text-sm font-medium text-dc-primary">{parentAuthor.displayName}</span>
                <span className="text-[11px] text-dc-muted">{formatTimestamp(parentMsg.timestamp)}</span>
              </div>
              <div className="text-sm text-dc-secondary leading-relaxed">
                {renderMarkdown(parentMsg.content, markdownCtx)}
              </div>
            </div>
          )}

          {/* Empty area */}
          <div className="flex-1 overflow-y-auto px-4 py-2 scrollbar-thin">
            <div className="flex flex-col items-center justify-center h-full text-center">
              <MessageSquare size={48} className="text-dc-muted mb-3 opacity-40" />
              <p className="text-sm text-dc-muted">Enter a message to start the conversation!</p>
            </div>
          </div>

          {/* Composer */}
          <div className="px-4 pb-4 shrink-0">
            <div className="flex items-center rounded-lg px-3" style={{ backgroundColor: 'var(--input-bg)' }}>
              <textarea
                value={pendingContent}
                onChange={(e) => setPendingContent(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handlePendingSend(); }
                }}
                placeholder="Enter a message to start the conversation!"
                rows={1}
                className="flex-1 bg-transparent text-dc-primary placeholder:text-dc-muted text-sm resize-none outline-none py-2.5"
              />
            </div>
          </div>
        </>
      ) : isThread ? (
        <>
          <MessageList channelId={channelId} headerContent={threadHeaderContent} />
          <TypingIndicator channelId={channelId} />
          <MessageComposer channelId={channelId} />
        </>
      ) : isForumPost ? (
        <>
          <MessageList channelId={channelId} />
          <TypingIndicator channelId={channelId} />
          {isLocked && !canManageMessages ? (
            <div className="px-4 py-3 border-t border-dc text-center text-sm text-dc-muted shrink-0">
              <Lock size={14} className="inline mr-1.5" />
              This post is locked. Only moderators can reply.
            </div>
          ) : (
            <MessageComposer channelId={channelId} />
          )}
        </>
      ) : null}

      {/* Context menu */}
      {ctxMenu.menu && <ContextMenu state={ctxMenu.menu} onClose={ctxMenu.close} />}
    </div>
  );
};
