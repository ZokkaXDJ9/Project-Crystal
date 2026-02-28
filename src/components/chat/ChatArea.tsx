/* ═══════════════════════════════════════════════════════
   Chat Area – header + messages + composer
   ═══════════════════════════════════════════════════════ */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Hash, Users, Search, Pin, Bell, HelpCircle, Pencil, X, MessageSquare,
  Megaphone, MessageSquareText, BookOpen, Copy, Link, BellOff, Eye, Trash2, Lock, GripVertical,
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import { MessageList } from './MessageList';
import { MessageComposer } from './MessageComposer';
import { TypingIndicator } from './TypingIndicator';
import { ThreadsBrowser } from './ThreadsBrowser';
import { PinnedMessages } from './PinnedMessages';
import { ForumView } from '../forum/ForumView';
import { ForumPostView } from '../forum/ForumPostView';
import { useContextMenu, ContextMenu } from '../ui/ContextMenu';
import { InputModal, ConfirmModal } from '../ui/InputModal';
import { Modal } from '../ui/Modal';
import { usePermissions } from '@/lib/usePermissions';
import { Permission, PermissionExt, PERMISSION_GROUPS, hasPermission } from '@/lib/permissions';
import type { PermissionOverride } from '@/types';
import { EditChannelModal } from '../modals/EditChannelModal';
import clsx from 'clsx';

export const ChatArea: React.FC = () => {
  const activeChannelId = useStore((s) => s.activeChannelId);
  const activeDmId = useStore((s) => s.activeDmId);
  const activeView = useStore((s) => s.activeView);
  const channels = useStore((s) => s.channels);
  const dms = useStore((s) => s.dms);
  const users = useStore((s) => s.users);
  const currentUserId = useStore((s) => s.currentUserId);
  const toggleMemberList = useStore((s) => s.toggleMemberList);
  const toggleSearch = useStore((s) => s.toggleSearch);
  const showMemberList = useStore((s) => s.showMemberList);
  const updateChannelTopic = useStore((s) => s.updateChannelTopic);
  const activeForumPostId = useStore((s) => s.activeForumPostId);
  const forumPosts = useStore((s) => s.forumPosts);
  const setActiveForumPost = useStore((s) => s.setActiveForumPost);
  const activeThreadId = useStore((s) => s.activeThreadId);
  const threads = useStore((s) => s.threads);
  const setActiveThread = useStore((s) => s.setActiveThread);
  const markChannelRead = useStore((s) => s.markChannelRead);
  const renameChannel = useStore((s) => s.renameChannel);
  const deleteChannel = useStore((s) => s.deleteChannel);
  const servers = useStore((s) => s.servers);
  const activeServerId = useStore((s) => s.activeServerId);
  const headerCtx = useContextMenu();
  const { canManageChannels } = usePermissions(activeChannelId ?? undefined);

  const [renamingChannel, setRenamingChannel] = useState<{ id: string; name: string } | null>(null);
  const [deletingChannel, setDeletingChannel] = useState<{ id: string; name: string } | null>(null);
  const [editingChannel, setEditingChannel] = useState<{ id: string; name: string; topic: string } | null>(null);
  const [showTopicPopup, setShowTopicPopup] = useState(false);
  const [showThreads, setShowThreads] = useState(false);
  const [showPinned, setShowPinned] = useState(false);

  const channelId = activeView === 'dm' ? activeDmId : activeChannelId;
  const channel = activeChannelId ? channels[activeChannelId] : null;
  const dm = activeDmId ? dms[activeDmId] : null;

  // Determine header info
  let headerName = '';
  let headerTopic = '';
  let headerIcon: React.ReactNode = <Hash size={20} className="text-dc-muted" />;

  if (activeView === 'dm' && dm) {
    if (dm.type === 'dm') {
      const otherId = dm.participantIds.find((p) => p !== currentUserId) ?? '';
      const other = users[otherId];
      headerName = other?.displayName ?? 'Unknown';
      headerIcon = <span className="text-dc-muted font-bold">@</span>;
    } else {
      headerName = dm.name ?? 'Group Chat';
      headerIcon = <Users size={20} className="text-dc-muted" />;
    }
  } else if (channel) {
    headerName = channel.name;
    headerTopic = channel.topic ?? '';

    // Determine channel icon
    const server = activeServerId ? servers[activeServerId] : null;
    const isRulesChannel = server?.rulesChannelId === activeChannelId;
    if (isRulesChannel) {
      headerIcon = <BookOpen size={20} className="text-dc-muted" />;
    } else if (channel.type === 'forum') {
      headerIcon = <MessageSquareText size={20} className="text-dc-muted" />;
    } else if (channel.type === 'announcement') {
      headerIcon = <Megaphone size={20} className="text-dc-muted" />;
    }
  }

  const handleHeaderContext = useCallback((e: React.MouseEvent) => {
    const items = [];
    if (channel && activeView === 'server') {
      items.push({
        items: [
          { id: 'mark-read', label: 'Mark As Read', icon: <Eye size={16} />, onClick: () => { if (activeChannelId) markChannelRead(activeChannelId); } },
        ],
      });
      items.push({
        items: [
          ...(canManageChannels ? [{ id: 'edit', label: 'Edit Channel', icon: <Pencil size={16} />, onClick: () => setEditingChannel({ id: channel.id, name: channel.name, topic: channel.topic ?? '' }) }] : []),
          { id: 'copy-link', label: 'Copy Link', icon: <Link size={16} />, onClick: () => navigator.clipboard.writeText(`${window.location.origin}/channels/${channel.serverId}/${channel.id}`) },
          { id: 'copy-id', label: 'Copy Channel ID', icon: <Copy size={16} />, onClick: () => navigator.clipboard.writeText(channel.id) },
        ],
      });
      if (canManageChannels) {
        items.push({
          items: [
            { id: 'delete', label: 'Delete Channel', icon: <Trash2 size={16} />, danger: true, onClick: () => setDeletingChannel({ id: channel.id, name: channel.name }) },
          ],
        });
      }
    } else if (dm) {
      items.push({
        items: [
          { id: 'copy-id', label: 'Copy DM ID', icon: <Copy size={16} />, onClick: () => navigator.clipboard.writeText(dm.id) },
        ],
      });
    }
    if (items.length > 0) headerCtx.open(e, items);
  }, [channel, dm, activeView, activeChannelId, headerCtx, markChannelRead, canManageChannels]);

  if (!channelId) {
    return (
      <div className="flex-1 flex items-center justify-center bg-dc-primary">
        <div className="text-center">
          <div className="text-6xl mb-4">💬</div>
          <h2 className="text-xl font-semibold text-dc-primary mb-2">Welcome to Project Crystal</h2>
          <p className="text-dc-secondary text-sm max-w-sm">
            Select a server and channel from the sidebar, or start a direct message to begin chatting.
          </p>
          <div className="mt-4 text-xs text-dc-muted">
            Press <kbd className="px-1.5 py-0.5 rounded bg-dc-tertiary border border-dc text-dc-secondary">Ctrl+K</kbd> to open the command palette
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-dc-primary">
      {/* Header */}
      <div
        className="h-12 px-4 flex items-center gap-2 border-b border-dc shrink-0"
        style={{ backgroundColor: 'var(--bg-primary)' }}
      >
        <div className="flex items-center gap-1.5 cursor-pointer" onContextMenu={handleHeaderContext}>
          {headerIcon}
          {/* Breadcrumb: forum-name > Post Title when viewing a post */}
          {channel?.type === 'forum' && activeForumPostId && forumPosts[activeForumPostId] ? (
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                onClick={() => setActiveForumPost(null)}
                className="font-semibold text-dc-muted hover:text-dc-primary transition-colors truncate"
              >
                {headerName}
              </button>
              <span className="text-dc-muted text-sm">&rsaquo;</span>
              <h3 className="font-semibold text-dc-primary truncate">{forumPosts[activeForumPostId].title}</h3>
            </div>
          ) : activeThreadId && threads[activeThreadId] ? (
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                onClick={() => setActiveThread(null)}
                className="font-semibold text-dc-muted hover:text-dc-primary transition-colors truncate"
              >
                {headerName}
              </button>
              <span className="text-dc-muted text-sm">&rsaquo;</span>
              <h3 className="font-semibold text-dc-primary truncate">{threads[activeThreadId].name}</h3>
            </div>
          ) : (
            <h3 className="font-semibold text-dc-primary">{headerName}</h3>
          )}
        </div>

        {(headerTopic || (activeView === 'server' && channel)) && activeView === 'server' && (
          <>
            <div className="w-px h-6 mx-2" style={{ backgroundColor: 'var(--border-subtle)' }} />
            {headerTopic ? (
              <span
                className="text-sm text-dc-muted truncate flex-1 cursor-pointer hover:text-dc-secondary transition-colors"
                onClick={() => setShowTopicPopup(true)}
                title="Click to view full topic"
              >
                {headerTopic}
              </span>
            ) : (
              <span className="text-sm text-dc-muted truncate flex-1 opacity-50">
                No topic set
              </span>
            )}
          </>
        )}

        <div className="ml-auto flex items-center gap-1">
          {activeView === 'server' && (
            <>
              <div className="relative">
                <button
                  onClick={() => setShowThreads(!showThreads)}
                  className={`p-1.5 rounded transition-colors ${showThreads ? 'text-dc-primary bg-dc-selected' : 'text-dc-interactive hover:text-dc-interactive-hover'}`}
                  aria-label="Threads"
                >
                  <MessageSquare size={20} />
                </button>
                {showThreads && activeChannelId && (
                  <ThreadsBrowser channelId={activeChannelId} onClose={() => setShowThreads(false)} />
                )}
              </div>
              <button
                onClick={toggleMemberList}
                className={`p-1.5 rounded transition-colors ${showMemberList ? 'text-dc-primary bg-dc-selected' : 'text-dc-interactive hover:text-dc-interactive-hover'}`}
                aria-label="Toggle member list"
              >
                <Users size={20} />
              </button>
            </>
          )}
          <button
            onClick={toggleSearch}
            className="p-1.5 rounded text-dc-interactive hover:text-dc-interactive-hover transition-colors"
            aria-label="Search"
          >
            <Search size={20} />
          </button>
          <div className="relative">
            <button
              onClick={() => setShowPinned(!showPinned)}
              className={`p-1.5 rounded transition-colors ${showPinned ? 'text-dc-primary bg-dc-selected' : 'text-dc-interactive hover:text-dc-interactive-hover'}`}
              aria-label="Pinned messages"
            >
              <Pin size={20} />
            </button>
            {showPinned && channelId && (
              <PinnedMessages channelId={channelId} onClose={() => setShowPinned(false)} />
            )}
          </div>
        </div>
      </div>

      {/* Body: route based on channel type */}
      {channel?.type === 'forum' ? (
        activeForumPostId ? (
          <ForumPostView postId={activeForumPostId} />
        ) : (
          <ForumView channelId={channelId} />
        )
      ) : activeThreadId && threads[activeThreadId] ? (
        <>
          {/* Thread full view */}
          <MessageList channelId={activeThreadId} />
          <TypingIndicator channelId={activeThreadId} />
          <MessageComposer channelId={activeThreadId} />
        </>
      ) : (
        <>
          {/* Messages */}
          <MessageList channelId={channelId} />

          {/* Typing indicator */}
          <TypingIndicator channelId={channelId} />

          {/* Composer */}
          <MessageComposer channelId={channelId} />
        </>
      )}

      {/* Header context menu */}
      {headerCtx.menu && <ContextMenu state={headerCtx.menu} onClose={headerCtx.close} />}

      {/* Topic popup */}
      {showTopicPopup && channel && (
        <Modal open onClose={() => setShowTopicPopup(false)} title={`#${channel.name}`}>
          <div className="p-4">
            <p className="text-sm text-dc-primary whitespace-pre-wrap">{channel.topic || 'No topic set for this channel.'}</p>
            <div className="flex justify-end pt-4">
              <button onClick={() => setShowTopicPopup(false)} className="px-4 py-2 rounded text-sm font-medium text-white bg-dc-brand hover:bg-dc-brand-hover transition-colors">
                Done
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Edit channel modal */}
      {editingChannel && (
        <EditChannelModal
          channelId={editingChannel.id}
          initialName={editingChannel.name}
          initialTopic={editingChannel.topic}
          onClose={() => setEditingChannel(null)}
        />
      )}

      {/* Delete channel modal */}
      <ConfirmModal
        open={!!deletingChannel}
        onClose={() => setDeletingChannel(null)}
        title="Delete Channel"
        description={`Are you sure you want to delete #${deletingChannel?.name ?? ''}? This cannot be undone.`}
        confirmText="Delete Channel"
        danger
        onConfirm={() => { if (deletingChannel) deleteChannel(deletingChannel.id); setDeletingChannel(null); }}
      />
    </div>
  );
};
