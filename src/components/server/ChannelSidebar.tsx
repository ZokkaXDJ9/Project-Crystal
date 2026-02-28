/* ═══════════════════════════════════════════════════════
   Channel Sidebar – categories + channel list
   ═══════════════════════════════════════════════════════ */

import React, { useState, useCallback, useRef } from 'react';
import clsx from 'clsx';
import { Hash, Volume2, ChevronDown, ChevronRight, Plus, Settings, X, Trash2, Pencil, Bell, BellOff, Copy, Link, Eye, Megaphone, MessageSquareText, BookOpen, MessageSquare, Pin, Lock, Unlock, LogOut, GripVertical } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { UserPanel } from '../user/UserPanel';
import { InputModal, ConfirmModal } from '../ui/InputModal';
import { useContextMenu, ContextMenu } from '../ui/ContextMenu';
import { usePermissions } from '@/lib/usePermissions';
import { computePermissions, hasPermission, Permission } from '@/lib/permissions';
import { EditChannelModal } from '../modals/EditChannelModal';
import { EditCategoryModal } from '../modals/EditCategoryModal';

export const ChannelSidebar: React.FC = () => {
  const activeServerId = useStore((s) => s.activeServerId);
  const server = useStore((s) => (s.activeServerId ? s.servers[s.activeServerId] : null));
  const categories = useStore((s) => s.categories);
  const channels = useStore((s) => s.channels);
  const activeChannelId = useStore((s) => s.activeChannelId);
  const setActiveChannel = useStore((s) => s.setActiveChannel);
  const toggleCategory = useStore((s) => s.toggleCategory);
  const getUnreadCount = useStore((s) => s.getUnreadCount);
  const getMentionCount = useStore((s) => s.getMentionCount);
  // Subscribe to messages & read timestamps so badges re-render reactively
  const _messages = useStore((s) => s.messages);
  const _lastRead = useStore((s) => s.lastReadTimestamps);
  const toggleServerSettings = useStore((s) => s.toggleServerSettings);
  const voiceParticipants = useStore((s) => s.voiceParticipants);
  const users = useStore((s) => s.users);
  const joinVoice = useStore((s) => s.joinVoice);
  const createChannel = useStore((s) => s.createChannel);
  const deleteChannel = useStore((s) => s.deleteChannel);
  const renameChannel = useStore((s) => s.renameChannel);
  const deleteServer = useStore((s) => s.deleteServer);
  const markChannelRead = useStore((s) => s.markChannelRead);
  const createCategory = useStore((s) => s.createCategory);
  const deleteCategory = useStore((s) => s.deleteCategory);
  const renameCategory = useStore((s) => s.renameCategory);
  const threads = useStore((s) => s.threads);
  const forumPosts = useStore((s) => s.forumPosts);
  const activeForumPostId = useStore((s) => s.activeForumPostId);
  const activeThreadId = useStore((s) => s.activeThreadId);
  const setActiveForumPost = useStore((s) => s.setActiveForumPost);
  const setActiveThread = useStore((s) => s.setActiveThread);
  const toggleForumPostPin = useStore((s) => s.toggleForumPostPin);
  const toggleForumPostLock = useStore((s) => s.toggleForumPostLock);
  const deleteForumPost = useStore((s) => s.deleteForumPost);
  const leaveForumPost = useStore((s) => s.leaveForumPost);
  const leaveThread = useStore((s) => s.leaveThread);
  const currentUserId = useStore((s) => s.currentUserId);
  const openSidePanel = useStore((s) => s.openSidePanel);
  const sidePanel = useStore((s) => s.sidePanel);
  const reorderChannels = useStore((s) => s.reorderChannels);
  const reorderCategories = useStore((s) => s.reorderCategories);
  const moveChannelToCategory = useStore((s) => s.moveChannelToCategory);
  const headerCtx = useContextMenu();
  const freeSpaceCtx = useContextMenu();
  const { canManageServer, canManageChannels, isOwner } = usePermissions();
  const [deletingServer, setDeletingServer] = useState(false);
  const [showCreateCategory, setShowCreateCategory] = useState(false);
  const [showCreateChannelGlobal, setShowCreateChannelGlobal] = useState(false);
  const [channelTypeToCreateGlobal, setChannelTypeToCreateGlobal] = useState<'text' | 'voice' | 'forum' | 'announcement'>('text');

  // ── Drag-and-drop state ──
  const dragItemRef = useRef<{ type: 'channel' | 'category'; id: string; categoryId?: string } | null>(null);
  const [dropTarget, setDropTarget] = useState<{ type: 'channel' | 'category'; id: string; position: 'before' | 'after'; categoryId?: string } | null>(null);

  if (!server || !activeServerId) return null;

  /* ── DnD handlers for categories ── */
  const handleCategoryDragStart = (e: React.DragEvent, catId: string) => {
    if (!canManageChannels) return;
    dragItemRef.current = { type: 'category', id: catId };
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', catId);
  };

  const handleCategoryDragOver = (e: React.DragEvent, catId: string) => {
    if (!dragItemRef.current || !canManageChannels) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const midY = rect.top + rect.height / 2;
    const pos = e.clientY < midY ? 'before' : 'after';
    setDropTarget({ type: 'category', id: catId, position: pos });
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (!dragItemRef.current || !dropTarget || !canManageChannels) { dragItemRef.current = null; setDropTarget(null); return; }

    if (dragItemRef.current.type === 'category' && dropTarget.type === 'category') {
      const srcId = dragItemRef.current.id;
      const ids = [...server.categoryIds];
      const srcIdx = ids.indexOf(srcId);
      if (srcIdx === -1) { dragItemRef.current = null; setDropTarget(null); return; }
      ids.splice(srcIdx, 1);
      const destIdx = ids.indexOf(dropTarget.id);
      const insertIdx = dropTarget.position === 'before' ? destIdx : destIdx + 1;
      ids.splice(insertIdx, 0, srcId);
      reorderCategories(activeServerId, ids);
    }

    if (dragItemRef.current.type === 'channel' && dropTarget.type === 'channel') {
      const srcChId = dragItemRef.current.id;
      const srcCatId = dragItemRef.current.categoryId!;
      const destCatId = dropTarget.categoryId!;
      const destChId = dropTarget.id;
      const destCat = categories[destCatId];
      if (!destCat) { dragItemRef.current = null; setDropTarget(null); return; }
      const targetIds = destCat.channelIds.filter((id) => id !== srcChId);
      const destIdx = targetIds.indexOf(destChId);
      const insertIdx = dropTarget.position === 'before' ? destIdx : destIdx + 1;
      if (srcCatId === destCatId) {
        targetIds.splice(insertIdx, 0, srcChId);
        reorderChannels(destCatId, targetIds);
      } else {
        moveChannelToCategory(srcChId, srcCatId, destCatId, insertIdx);
      }
    }

    dragItemRef.current = null;
    setDropTarget(null);
  };

  const handleDragEnd = () => {
    dragItemRef.current = null;
    setDropTarget(null);
  };

  const handleServerHeaderContext = (e: React.MouseEvent) => {
    headerCtx.open(e, [
      {
        items: [
          {
            id: 'mark-read', label: 'Mark As Read', icon: <Eye size={16} />,
            onClick: () => {
              for (const catId of server.categoryIds) {
                const cat = categories[catId];
                if (!cat) continue;
                for (const chId of cat.channelIds) {
                  const ch = channels[chId];
                  if (ch && ch.type !== 'voice') markChannelRead(chId);
                }
              }
            },
          },
        ],
      },
      {
        items: [
          ...(canManageServer ? [{ id: 'settings', label: 'Server Settings', icon: <Settings size={16} />, onClick: toggleServerSettings }] : []),
          ...(canManageChannels ? [{ id: 'create-channel', label: 'Create Channel', icon: <Plus size={16} />, onClick: () => setShowCreateChannelGlobal(true) }] : []),
          ...(canManageChannels ? [{ id: 'create-category', label: 'Create Category', icon: <Plus size={16} />, onClick: () => setShowCreateCategory(true) }] : []),
          { id: 'copy-id', label: 'Copy Server ID', icon: <Copy size={16} />, onClick: () => navigator.clipboard.writeText(activeServerId) },
        ],
      },
      ...(isOwner ? [{
        items: [
          { id: 'delete', label: 'Delete Server', icon: <Trash2 size={16} />, danger: true, onClick: () => setDeletingServer(true) },
        ],
      }] : []),
    ]);
  };

  const handleFreeSpaceContext = (e: React.MouseEvent) => {
    // Only trigger if clicking the actual scrollable area, not a child element like a channel
    if (e.target === e.currentTarget && canManageChannels) {
      freeSpaceCtx.open(e, [
        {
          items: [
            { id: 'create-channel', label: 'Create Channel', icon: <Plus size={16} />, onClick: () => setShowCreateChannelGlobal(true) },
            { id: 'create-category', label: 'Create Category', icon: <Plus size={16} />, onClick: () => setShowCreateCategory(true) },
          ],
        },
      ]);
    }
  };

  return (
    <div
      className="w-60 flex flex-col shrink-0"
      style={{ backgroundColor: 'var(--bg-secondary)' }}
    >
      {/* Server header */}
      <button
        onClick={toggleServerSettings}
        onContextMenu={handleServerHeaderContext}
        className="h-12 px-4 flex items-center justify-between border-b border-dc font-semibold text-[15px] text-dc-primary hover:bg-dc-hover transition-colors shrink-0"
      >
        <span className="truncate">{server.name}</span>
        <ChevronDown size={16} className="text-dc-muted shrink-0" />
      </button>

      {/* Channel list */}
      <div className="flex-1 overflow-y-auto pt-3 px-2 scrollbar-thin" onContextMenu={handleFreeSpaceContext} onDragOver={(e) => e.preventDefault()} onDrop={handleDrop}>
        {server.categoryIds.map((catId) => {
          const cat = categories[catId];
          if (!cat) return null;
          return (
            <CategorySection
              key={catId}
              category={cat}
              channels={channels}
              activeChannelId={activeChannelId}
              setActiveChannel={setActiveChannel}
              toggleCategory={toggleCategory}
              getUnreadCount={getUnreadCount}
              getMentionCount={getMentionCount}
              voiceParticipants={voiceParticipants}
              users={users}
              joinVoice={joinVoice}
              createChannel={createChannel}
              deleteChannel={deleteChannel}
              renameChannel={renameChannel}
              deleteCategory={deleteCategory}
              renameCategory={renameCategory}
              canManageChannels={canManageChannels}
              rulesChannelId={server.rulesChannelId}
              threads={threads}
              forumPosts={forumPosts}
              activeForumPostId={activeForumPostId}
              activeThreadId={activeThreadId}
              setActiveForumPost={setActiveForumPost}
              setActiveThread={setActiveThread}
              toggleForumPostPin={toggleForumPostPin}
              toggleForumPostLock={toggleForumPostLock}
              deleteForumPost={deleteForumPost}
              leaveForumPost={leaveForumPost}
              leaveThread={leaveThread}
              currentUserId={currentUserId}
              openSidePanel={openSidePanel}
              sidePanel={sidePanel}
              onCategoryDragStart={handleCategoryDragStart}
              onCategoryDragOver={handleCategoryDragOver}
              onDragEnd={handleDragEnd}
              dropTarget={dropTarget}
              dragItemRef={dragItemRef}
              setDropTarget={setDropTarget}
            />
          );
        })}
      </div>

      {/* User panel */}
      <UserPanel />

      {/* Server header context menu */}
      {headerCtx.menu && <ContextMenu state={headerCtx.menu} onClose={headerCtx.close} />}

      {/* Free space context menu */}
      {freeSpaceCtx.menu && <ContextMenu state={freeSpaceCtx.menu} onClose={freeSpaceCtx.close} />}

      {/* Create category modal */}
      <InputModal
        open={showCreateCategory}
        onClose={() => setShowCreateCategory(false)}
        title="Create Category"
        label="Category Name"
        placeholder="New Category"
        confirmText="Create Category"
        onConfirm={(name) => createCategory(activeServerId, name)}
      />

      {/* Create channel (global - from header or free space right-click) */}
      <InputModal
        open={showCreateChannelGlobal}
        onClose={() => { setShowCreateChannelGlobal(false); setChannelTypeToCreateGlobal('text'); }}
        title="Create Channel"
        label="Channel Name"
        placeholder="new-channel"
        confirmText="Create Channel"
        onConfirm={(name) => {
          const firstCatId = server.categoryIds[0];
          if (firstCatId) createChannel(activeServerId, firstCatId, name, channelTypeToCreateGlobal);
          setChannelTypeToCreateGlobal('text');
        }}
      >
        <div className="flex gap-3 pt-1 flex-wrap">
          <label className="flex items-center gap-1.5 text-sm text-dc-secondary cursor-pointer">
            <input type="radio" name="chTypeGlobal" checked={channelTypeToCreateGlobal === 'text'} onChange={() => setChannelTypeToCreateGlobal('text')} className="accent-[var(--brand)]" />
            <Hash size={14} /> Text
          </label>
          <label className="flex items-center gap-1.5 text-sm text-dc-secondary cursor-pointer">
            <input type="radio" name="chTypeGlobal" checked={channelTypeToCreateGlobal === 'voice'} onChange={() => setChannelTypeToCreateGlobal('voice')} className="accent-[var(--brand)]" />
            <Volume2 size={14} /> Voice
          </label>
          <label className="flex items-center gap-1.5 text-sm text-dc-secondary cursor-pointer">
            <input type="radio" name="chTypeGlobal" checked={channelTypeToCreateGlobal === 'forum'} onChange={() => setChannelTypeToCreateGlobal('forum')} className="accent-[var(--brand)]" />
            <MessageSquareText size={14} /> Forum
          </label>
          <label className="flex items-center gap-1.5 text-sm text-dc-secondary cursor-pointer">
            <input type="radio" name="chTypeGlobal" checked={channelTypeToCreateGlobal === 'announcement'} onChange={() => setChannelTypeToCreateGlobal('announcement')} className="accent-[var(--brand)]" />
            <Megaphone size={14} /> Announcement
          </label>
        </div>
      </InputModal>

      {/* Delete server confirmation */}
      <ConfirmModal
        open={deletingServer}
        onClose={() => setDeletingServer(false)}
        title="Delete Server"
        description={`Are you sure you want to delete ${server.name}? This cannot be undone.`}
        confirmText="Delete Server"
        danger
        onConfirm={() => deleteServer(activeServerId)}
      />
    </div>
  );
};

/* ── Category + Channels ──────────────────────────── */
interface CategoryProps {
  category: { id: string; name: string; channelIds: string[]; collapsed: boolean; serverId: string };
  channels: Record<string, { id: string; name: string; type: string; serverId: string; categoryId: string; topic?: string; permissionOverrides: import('@/types').PermissionOverride[] }>;
  activeChannelId: string | null;
  setActiveChannel: (id: string) => void;
  toggleCategory: (id: string) => void;
  getUnreadCount: (id: string) => number;
  getMentionCount: (id: string) => number;
  voiceParticipants: Record<string, string[]>;
  users: Record<string, { id: string; displayName: string; avatarColor: string; status: string }>;
  joinVoice: (id: string) => void;
  createChannel: (serverId: string, categoryId: string, name: string, type: 'text' | 'voice' | 'forum' | 'announcement') => void;
  deleteChannel: (channelId: string) => void;
  renameChannel: (channelId: string, name: string) => void;
  deleteCategory: (categoryId: string) => void;
  renameCategory: (categoryId: string, name: string) => void;
  canManageChannels: boolean;
  rulesChannelId?: string;
  threads: Record<string, { id: string; channelId: string; name: string; archived: boolean; participantIds?: string[] }>;
  forumPosts: Record<string, { id: string; channelId: string; title: string; pinned: boolean; locked: boolean; participantIds?: string[] }>;
  activeForumPostId: string | null;
  activeThreadId: string | null;
  setActiveForumPost: (id: string | null) => void;
  setActiveThread: (id: string | null) => void;
  toggleForumPostPin: (postId: string) => void;
  toggleForumPostLock: (postId: string) => void;
  deleteForumPost: (postId: string) => void;
  leaveForumPost: (postId: string) => void;
  leaveThread: (threadId: string) => void;
  currentUserId: string;
  openSidePanel: (type: 'thread' | 'forumPost', id: string) => void;
  sidePanel: { type: string; id: string } | null;
  // DnD props
  onCategoryDragStart: (e: React.DragEvent, catId: string) => void;
  onCategoryDragOver: (e: React.DragEvent, catId: string) => void;
  onDragEnd: () => void;
  dropTarget: { type: 'channel' | 'category'; id: string; position: 'before' | 'after'; categoryId?: string } | null;
  dragItemRef: React.MutableRefObject<{ type: 'channel' | 'category'; id: string; categoryId?: string } | null>;
  setDropTarget: (t: { type: 'channel' | 'category'; id: string; position: 'before' | 'after'; categoryId?: string } | null) => void;
}

const CategorySection: React.FC<CategoryProps> = ({
  category, channels, activeChannelId, setActiveChannel,
  toggleCategory, getUnreadCount, getMentionCount, voiceParticipants, users, joinVoice, createChannel,
  deleteChannel, renameChannel, deleteCategory, renameCategory, canManageChannels, rulesChannelId,
  threads, forumPosts, activeForumPostId, activeThreadId, setActiveForumPost, setActiveThread,
  toggleForumPostPin, toggleForumPostLock, deleteForumPost, leaveForumPost, leaveThread, currentUserId,
  openSidePanel, sidePanel,
  onCategoryDragStart, onCategoryDragOver, onDragEnd, dropTarget, dragItemRef, setDropTarget,
}) => {
  const [showAdd, setShowAdd] = useState(false);
  const [showCreateChannel, setShowCreateChannel] = useState(false);
  const [channelTypeToCreate, setChannelTypeToCreate] = useState<'text' | 'voice' | 'forum' | 'announcement'>('text');
  const [editingChannel, setEditingChannel] = useState<{ id: string; name: string; topic: string } | null>(null);
  const [deletingChannel, setDeletingChannel] = useState<{ id: string; name: string } | null>(null);
  const [editingCategory, setEditingCategory] = useState(false);
  const [deletingCategory, setDeletingCategory] = useState(false);
  const ctxMenu = useContextMenu();

  // Permission check for channel visibility
  const currentUserId2 = useStore((s) => s.currentUserId);
  const servers2 = useStore((s) => s.servers);
  const members2 = useStore((s) => s.members);
  const roles2 = useStore((s) => s.roles);
  const categories2 = useStore((s) => s.categories);
  const server2 = servers2[category.serverId];
  const isOwner2 = server2?.ownerId === currentUserId2;
  const memberKey2 = `${category.serverId}:${currentUserId2}`;
  const memberRoleIds2 = members2[memberKey2]?.roleIds ?? [];
  const categoryOverrides2 = categories2[category.id]?.permissionOverrides ?? [];

  const canReadChannel = (chId: string) => {
    const ch = channels[chId];
    if (!ch) return false;
    const perms = computePermissions(memberRoleIds2, roles2, ch.permissionOverrides, isOwner2, categoryOverrides2);
    return hasPermission(perms, Permission.READ_MESSAGES);
  };

  const handleChannelContext = useCallback((e: React.MouseEvent, chId: string, chName: string, chType: string) => {
    const ch = channels[chId];
    ctxMenu.open(e, [
      {
        items: [
          ...(chType === 'text' ? [{ id: 'mark-read', label: 'Mark As Read', icon: <Eye size={16} />, onClick: () => {} }] : []),
        ],
      },
      {
        items: [
          ...(canManageChannels ? [{ id: 'edit', label: 'Edit Channel', icon: <Pencil size={16} />, onClick: () => setEditingChannel({ id: chId, name: chName, topic: ch?.topic ?? '' }) }] : []),
          { id: 'copy-link', label: 'Copy Link', icon: <Link size={16} />, onClick: () => navigator.clipboard.writeText(`${window.location.origin}/channels/${category.serverId}/${chId}`) },
          { id: 'copy-id', label: 'Copy Channel ID', icon: <Copy size={16} />, onClick: () => navigator.clipboard.writeText(chId) },
        ],
      },
      ...(canManageChannels ? [{
        items: [
          { id: 'delete', label: 'Delete Channel', icon: <Trash2 size={16} />, danger: true, onClick: () => setDeletingChannel({ id: chId, name: chName }) },
        ],
      }] : []),
    ]);
  }, [ctxMenu, canManageChannels]);

  const handleCategoryContext = useCallback((e: React.MouseEvent) => {
    ctxMenu.open(e, [
      {
        items: [
          ...(canManageChannels ? [{ id: 'create-channel', label: 'Create Channel', icon: <Plus size={16} />, onClick: () => setShowCreateChannel(true) }] : []),
          { id: 'collapse', label: category.collapsed ? 'Expand Category' : 'Collapse Category', icon: category.collapsed ? <ChevronDown size={16} /> : <ChevronRight size={16} />, onClick: () => toggleCategory(category.id) },
        ],
      },
      ...(canManageChannels ? [{
        items: [
          { id: 'rename-cat', label: 'Edit Category', icon: <Pencil size={16} />, onClick: () => setEditingCategory(true) },
          { id: 'delete-cat', label: 'Delete Category', icon: <Trash2 size={16} />, danger: true, onClick: () => setDeletingCategory(true) },
        ],
      }] : []),
    ]);
  }, [ctxMenu, category]);

  const handleThreadContext = useCallback((e: React.MouseEvent, threadId: string, threadName: string, chId: string) => {
    e.stopPropagation();
    ctxMenu.open(e, [
      {
        items: [
          { id: 'open-thread', label: 'Open Thread', icon: <MessageSquare size={16} />, onClick: () => { setActiveChannel(chId); setActiveThread(threadId); } },
        ],
      },
      {
        items: [
          { id: 'leave-thread', label: 'Leave Thread', icon: <LogOut size={16} />, onClick: () => leaveThread(threadId) },
        ],
      },
      {
        items: [
          { id: 'copy-link', label: 'Copy Thread Link', icon: <Link size={16} />, onClick: () => navigator.clipboard.writeText(`${window.location.origin}/channels/${category.serverId}/${threadId}`) },
          { id: 'copy-id', label: 'Copy Thread ID', icon: <Copy size={16} />, onClick: () => navigator.clipboard.writeText(threadId) },
        ],
      },
    ]);
  }, [ctxMenu, category.serverId, setActiveChannel, setActiveThread, leaveThread]);

  const handlePostContext = useCallback((e: React.MouseEvent, postId: string, chId: string, post: { pinned: boolean; locked: boolean }) => {
    e.stopPropagation();
    ctxMenu.open(e, [
      {
        items: [
          { id: 'open-post', label: 'Open Post', icon: <MessageSquare size={16} />, onClick: () => { setActiveChannel(chId); setActiveForumPost(postId); } },
        ],
      },
      ...(canManageChannels ? [{
        items: [
          { id: 'pin-post', label: post.pinned ? 'Unpin Post' : 'Pin Post', icon: <Pin size={16} />, onClick: () => toggleForumPostPin(postId) },
          { id: 'lock-post', label: post.locked ? 'Unlock Post' : 'Lock Post', icon: post.locked ? <Unlock size={16} /> : <Lock size={16} />, onClick: () => toggleForumPostLock(postId) },
          { id: 'delete-post', label: 'Delete Post', icon: <Trash2 size={16} />, danger: true, onClick: () => deleteForumPost(postId) },
        ],
      }] : []),
      {
        items: [
          { id: 'leave-post', label: 'Leave Post', icon: <LogOut size={16} />, onClick: () => leaveForumPost(postId) },
        ],
      },
      {
        items: [
          { id: 'copy-link', label: 'Copy Post Link', icon: <Link size={16} />, onClick: () => navigator.clipboard.writeText(`${window.location.origin}/channels/${chId}/${postId}`) },
          { id: 'copy-id', label: 'Copy Post ID', icon: <Copy size={16} />, onClick: () => navigator.clipboard.writeText(postId) },
        ],
      },
    ]);
  }, [ctxMenu, canManageChannels, setActiveChannel, setActiveForumPost, toggleForumPostPin, toggleForumPostLock, deleteForumPost, leaveForumPost]);

  return (
    <div className="mb-1">
      {/* Category header */}
      <div
        className={clsx(
          'flex items-center group',
          dropTarget?.type === 'category' && dropTarget.id === category.id && dropTarget.position === 'before' && 'border-t-2 border-[var(--brand)]',
          dropTarget?.type === 'category' && dropTarget.id === category.id && dropTarget.position === 'after' && 'border-b-2 border-[var(--brand)]',
        )}
        onContextMenu={handleCategoryContext}
        draggable={canManageChannels}
        onDragStart={(e) => onCategoryDragStart(e, category.id)}
        onDragOver={(e) => onCategoryDragOver(e, category.id)}
        onDragEnd={onDragEnd}
      >
        <button
          onClick={() => toggleCategory(category.id)}
          className="flex items-center gap-0.5 py-1.5 px-0.5 text-[11px] font-semibold uppercase tracking-[0.02em] text-dc-muted hover:text-dc-secondary transition-colors flex-1 text-left"
        >
          {category.collapsed ? <ChevronRight size={12} /> : <ChevronDown size={12} />}
          {category.name}
        </button>
        {canManageChannels && (
        <button
          onClick={() => setShowCreateChannel(true)}
          className="opacity-0 group-hover:opacity-100 p-0.5 text-dc-muted hover:text-dc-secondary transition-all"
          aria-label="Create channel"
        >
          <Plus size={14} />
        </button>
        )}
      </div>

      {/* Channels */}
      {!category.collapsed &&
        category.channelIds.map((chId) => {
          const ch = channels[chId];
          if (!ch) return null;
          // Hide channels the user can't read
          if (!canReadChannel(chId)) return null;
          const isActive = activeChannelId === chId;
          const hasMessages = ch.type !== 'voice';
          const unread = hasMessages ? getUnreadCount(chId) : 0;
          const mentions = hasMessages ? getMentionCount(chId) : 0;
          const voiceUsers = voiceParticipants[chId] ?? [];

          return (
            <div key={chId}>
              <div
                className={clsx(
                  'w-full flex items-center gap-1.5 px-2 py-1.5 rounded text-[15px] group/ch transition-colors mb-px cursor-pointer',
                  isActive
                    ? 'bg-dc-selected text-dc-primary font-medium'
                    : unread > 0
                      ? 'text-dc-primary font-medium hover:bg-dc-hover'
                      : 'text-dc-muted hover:bg-dc-hover hover:text-dc-secondary',
                  dropTarget?.type === 'channel' && dropTarget.id === chId && dropTarget.position === 'before' && 'border-t-2 border-[var(--brand)]',
                  dropTarget?.type === 'channel' && dropTarget.id === chId && dropTarget.position === 'after' && 'border-b-2 border-[var(--brand)]',
                )}
                onClick={() => ch.type === 'voice' ? joinVoice(chId) : setActiveChannel(chId)}
                onContextMenu={(e) => handleChannelContext(e, chId, ch.name, ch.type)}
                draggable={canManageChannels}
                onDragStart={(e) => {
                  if (!canManageChannels) return;
                  dragItemRef.current = { type: 'channel', id: chId, categoryId: category.id };
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('text/plain', chId);
                }}
                onDragOver={(e) => {
                  if (!dragItemRef.current || dragItemRef.current.type !== 'channel' || !canManageChannels) return;
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                  const midY = rect.top + rect.height / 2;
                  setDropTarget({ type: 'channel', id: chId, position: e.clientY < midY ? 'before' : 'after', categoryId: category.id });
                }}
                onDragEnd={onDragEnd}
              >
                {rulesChannelId === chId ? (
                  <BookOpen size={18} className="shrink-0" style={{ color: 'var(--channel-icon)' }} />
                ) : ch.type === 'text' ? (
                  <Hash size={18} className="shrink-0" style={{ color: 'var(--channel-icon)' }} />
                ) : ch.type === 'voice' ? (
                  <Volume2 size={18} className="shrink-0" style={{ color: 'var(--channel-icon)' }} />
                ) : ch.type === 'forum' ? (
                  <MessageSquareText size={18} className="shrink-0" style={{ color: 'var(--channel-icon)' }} />
                ) : ch.type === 'announcement' ? (
                  <Megaphone size={18} className="shrink-0" style={{ color: 'var(--channel-icon)' }} />
                ) : (
                  <Hash size={18} className="shrink-0" style={{ color: 'var(--channel-icon)' }} />
                )}
                <span className="truncate flex-1 text-left">{ch.name}</span>

                {/* Hover actions */}
                {canManageChannels && (
                <div className="hidden group-hover/ch:flex items-center gap-0.5 shrink-0">
                  <button
                    onClick={(e) => { e.stopPropagation(); setEditingChannel({ id: chId, name: ch.name, topic: ch.topic ?? '' }); }}
                    className="p-0.5 rounded text-dc-muted hover:text-dc-primary transition-colors"
                    aria-label="Edit channel"
                  >
                    <Pencil size={13} />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); setDeletingChannel({ id: chId, name: ch.name }); }}
                    className="p-0.5 rounded text-dc-muted hover:text-[var(--red)] transition-colors"
                    aria-label="Delete channel"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
                )}

                {/* Unread / mention badges (hidden when hover actions show) */}
                <div className="group-hover/ch:hidden flex items-center shrink-0">
                  {mentions > 0 && !isActive ? (
                    <span className="min-w-[18px] h-[18px] px-1 rounded-full text-white text-[11px] font-bold flex items-center justify-center" style={{ backgroundColor: 'var(--red)' }}>
                      {mentions > 99 ? '99+' : mentions}
                    </span>
                  ) : unread > 0 && !isActive ? (
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--text-primary)' }} />
                  ) : null}
                </div>
              </div>
              {/* Voice users */}
              {ch.type === 'voice' && voiceUsers.length > 0 && (
                <div className="ml-7 mb-1">
                  {voiceUsers.map((uid) => {
                    const user = users[uid];
                    return user ? (
                      <div key={uid} className="flex items-center gap-2 py-0.5 text-sm text-dc-secondary">
                        <div className="w-5 h-5 rounded-full flex items-center justify-center text-[9px] text-white" style={{ backgroundColor: user.avatarColor }}>
                          {user.displayName[0]}
                        </div>
                        <span className="truncate">{user.displayName}</span>
                      </div>
                    ) : null;
                  })}
                </div>
              )}
              {/* Active threads under text/announcement channels */}
              {(ch.type === 'text' || ch.type === 'announcement') && (() => {
                const channelThreads = Object.values(threads).filter(
                  (t) => t.channelId === chId && !t.archived && (!t.participantIds || t.participantIds.includes(currentUserId))
                );
                if (channelThreads.length === 0) return null;
                return (
                  <div className="ml-4 mb-0.5">
                    {channelThreads.map((thread) => (
                      <div
                        key={thread.id}
                        onClick={() => { setActiveChannel(chId); setActiveThread(thread.id); }}
                        onContextMenu={(e) => handleThreadContext(e, thread.id, thread.name, chId)}
                        className={clsx(
                          'flex items-center gap-1.5 px-2 py-1 rounded text-[13px] cursor-pointer transition-colors mb-px',
                          (activeThreadId === thread.id || (sidePanel?.type === 'thread' && sidePanel.id === thread.id))
                            ? 'bg-dc-selected text-dc-primary font-medium'
                            : 'text-dc-muted hover:bg-dc-hover hover:text-dc-secondary'
                        )}
                      >
                        <MessageSquare size={14} className="shrink-0" style={{ color: 'var(--channel-icon)' }} />
                        <span className="truncate">{thread.name}</span>
                      </div>
                    ))}
                  </div>
                );
              })()}
              {/* Active forum posts under forum channels */}
              {ch.type === 'forum' && (() => {
                const channelPosts = Object.values(forumPosts).filter(
                  (p) => p.channelId === chId && (!p.participantIds || p.participantIds.includes(currentUserId))
                );
                if (channelPosts.length === 0) return null;
                return (
                  <div className="ml-4 mb-0.5">
                    {channelPosts.map((post) => (
                      <div
                        key={post.id}
                        onClick={() => { setActiveChannel(chId); setActiveForumPost(post.id); }}
                        onContextMenu={(e) => handlePostContext(e, post.id, chId, post)}
                        className={clsx(
                          'flex items-center gap-1.5 px-2 py-1 rounded text-[13px] cursor-pointer transition-colors mb-px',
                          activeForumPostId === post.id
                            ? 'bg-dc-selected text-dc-primary font-medium'
                            : 'text-dc-muted hover:bg-dc-hover hover:text-dc-secondary'
                        )}
                      >
                        <MessageSquare size={14} className="shrink-0" style={{ color: 'var(--channel-icon)' }} />
                        <span className="truncate">{post.title}</span>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
          );
        })}

      {/* Create channel modal */}
      <InputModal
        open={showCreateChannel}
        onClose={() => setShowCreateChannel(false)}
        title="Create Channel"
        label="Channel Name"
        placeholder="new-channel"
        confirmText="Create Channel"
        onConfirm={(name) => {
          createChannel(category.serverId, category.id, name, channelTypeToCreate);
          setChannelTypeToCreate('text');
        }}
      >
        <div className="flex gap-3 pt-1 flex-wrap">
          <label className="flex items-center gap-1.5 text-sm text-dc-secondary cursor-pointer">
            <input type="radio" name="chType" checked={channelTypeToCreate === 'text'} onChange={() => setChannelTypeToCreate('text')} className="accent-[var(--brand)]" />
            <Hash size={14} /> Text
          </label>
          <label className="flex items-center gap-1.5 text-sm text-dc-secondary cursor-pointer">
            <input type="radio" name="chType" checked={channelTypeToCreate === 'voice'} onChange={() => setChannelTypeToCreate('voice')} className="accent-[var(--brand)]" />
            <Volume2 size={14} /> Voice
          </label>
          <label className="flex items-center gap-1.5 text-sm text-dc-secondary cursor-pointer">
            <input type="radio" name="chType" checked={channelTypeToCreate === 'forum'} onChange={() => setChannelTypeToCreate('forum')} className="accent-[var(--brand)]" />
            <MessageSquareText size={14} /> Forum
          </label>
          <label className="flex items-center gap-1.5 text-sm text-dc-secondary cursor-pointer">
            <input type="radio" name="chType" checked={channelTypeToCreate === 'announcement'} onChange={() => setChannelTypeToCreate('announcement')} className="accent-[var(--brand)]" />
            <Megaphone size={14} /> Announcement
          </label>
        </div>
      </InputModal>

      {/* Edit channel modal */}
      {editingChannel && (
        <EditChannelModal
          channelId={editingChannel.id}
          initialName={editingChannel.name}
          initialTopic={editingChannel.topic}
          onClose={() => setEditingChannel(null)}
        />
      )}

      {/* Delete channel confirmation */}
      <ConfirmModal
        open={!!deletingChannel}
        onClose={() => setDeletingChannel(null)}
        title="Delete Channel"
        description={`Are you sure you want to delete #${deletingChannel?.name ?? ''}? This cannot be undone.`}
        confirmText="Delete Channel"
        danger
        onConfirm={() => {
          if (deletingChannel) deleteChannel(deletingChannel.id);
        }}
      />

      {/* Context menu */}
      {ctxMenu.menu && <ContextMenu state={ctxMenu.menu} onClose={ctxMenu.close} />}

      {/* Edit category modal */}
      {editingCategory && (
        <EditCategoryModal
          categoryId={category.id}
          initialName={category.name}
          onClose={() => setEditingCategory(false)}
        />
      )}

      {/* Delete category confirmation */}
      <ConfirmModal
        open={deletingCategory}
        onClose={() => setDeletingCategory(false)}
        title="Delete Category"
        description={`Are you sure you want to delete "${category.name}"? All channels in this category will also be deleted.`}
        confirmText="Delete Category"
        danger
        onConfirm={() => deleteCategory(category.id)}
      />
    </div>
  );
};
