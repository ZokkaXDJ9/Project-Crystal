/* ═══════════════════════════════════════════════════════
   DM List – sidebar for direct messages view
   ═══════════════════════════════════════════════════════ */

import React, { useCallback, useState } from 'react';
import clsx from 'clsx';
import { Users, Plus, X, Copy, User as UserIcon, Eye, LogOut, UserPlus } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { Avatar } from '../ui/Avatar';
import { UserPanel } from '../user/UserPanel';
import { FullProfileModal } from '../user/FullProfileModal';
import { useContextMenu, ContextMenu } from '../ui/ContextMenu';
import { buildUserContextSections } from '../user/UserContextMenu';
import { Modal } from '../ui/Modal';

export const DMList: React.FC = () => {
  const dms = useStore((s) => s.dms);
  const closedDmIds = useStore((s) => s.closedDmIds);
  const users = useStore((s) => s.users);
  const currentUserId = useStore((s) => s.currentUserId);
  const activeDmId = useStore((s) => s.activeDmId);
  const setActiveDm = useStore((s) => s.setActiveDm);
  const getUnreadCount = useStore((s) => s.getUnreadCount);
  const markChannelRead = useStore((s) => s.markChannelRead);
  const closeDm = useStore((s) => s.closeDm);
  const leaveGroupDm = useStore((s) => s.leaveGroupDm);
  const createGroupDm = useStore((s) => s.createGroupDm);
  const ctxMenu = useContextMenu();
  const [profileUserId, setProfileUserId] = useState<string | null>(null);
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [groupName, setGroupName] = useState('');

  const handleDmContext = useCallback((e: React.MouseEvent, dmId: string, dm: { type: 'dm' | 'group' }, otherUserId?: string) => {
    // For 1-on-1 DMs, use the standardized user context menu
    if (dm.type === 'dm' && otherUserId) {
      const userSections = buildUserContextSections({
        userId: otherUserId,
        onProfile: () => setProfileUserId(otherUserId),
        onOpenNote: () => setProfileUserId(otherUserId),
      });
      // Append DM-specific items
      const dmSections = [
        ...userSections,
        {
          items: [
            { id: 'mark-read', label: 'Mark As Read', icon: <Eye size={16} />, onClick: () => markChannelRead(dmId) },
            { id: 'copy-id', label: 'Copy ID', icon: <Copy size={16} />, onClick: () => navigator.clipboard.writeText(dmId) },
          ],
        },
        {
          items: [
            { id: 'close', label: 'Close DM', icon: <X size={16} />, danger: true, onClick: () => closeDm(dmId) },
          ],
        },
      ];
      ctxMenu.open(e, dmSections);
      return;
    }

    // Group DM context menu
    const sections = [
      {
        items: [
          { id: 'mark-read', label: 'Mark As Read', icon: <Eye size={16} />, onClick: () => markChannelRead(dmId) },
        ],
      },
      {
        items: [
          { id: 'copy-id', label: 'Copy ID', icon: <Copy size={16} />, onClick: () => navigator.clipboard.writeText(dmId) },
        ],
      },
      {
        items: [
          { id: 'leave', label: 'Leave Group', icon: <LogOut size={16} />, danger: true, onClick: () => leaveGroupDm(dmId) },
        ],
      },
    ];
    ctxMenu.open(e, sections);
  }, [ctxMenu, markChannelRead, leaveGroupDm, closeDm]);

  const sortedDms = Object.values(dms).filter((dm) => !closedDmIds.includes(dm.id)).sort((a, b) => (b.lastMessageAt ?? 0) - (a.lastMessageAt ?? 0));

  const allUsers = Object.values(users).filter((u) => u.id !== currentUserId);

  const handleCreateGroup = () => {
    if (selectedUserIds.length === 0) return;
    createGroupDm(selectedUserIds, groupName.trim() || undefined);
    setShowCreateGroup(false);
    setSelectedUserIds([]);
    setGroupName('');
  };

  const toggleUserSelection = (userId: string) => {
    setSelectedUserIds((prev) => prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]);
  };

  return (
    <div className="w-60 flex flex-col shrink-0" style={{ backgroundColor: 'var(--bg-secondary)' }}>
      {/* Header */}
      <div className="h-12 px-4 flex items-center border-b border-dc shrink-0">
        <input
          type="text"
          placeholder="Find or start a conversation"
          className="w-full px-2 py-1 rounded text-sm bg-dc-tertiary text-dc-primary placeholder:text-dc-muted outline-none"
          readOnly
        />
      </div>

      <div className="flex-1 overflow-y-auto pt-3 px-2 scrollbar-thin">
        {/* Friends button */}
        <button className="w-full flex items-center gap-3 px-2 py-2 rounded text-dc-secondary hover:bg-dc-hover hover:text-dc-primary transition-colors mb-1">
          <Users size={20} />
          <span className="font-medium">Friends</span>
        </button>

        {/* Create Group Chat button */}
        <button
          onClick={() => setShowCreateGroup(true)}
          className="w-full flex items-center gap-3 px-2 py-2 rounded text-dc-secondary hover:bg-dc-hover hover:text-dc-primary transition-colors mb-2"
        >
          <UserPlus size={20} />
          <span className="font-medium">Create Group Chat</span>
        </button>

        <div className="flex items-center justify-between px-2 mt-2 mb-1">
          <span className="text-[11px] font-semibold uppercase tracking-[0.02em] text-dc-muted">
            Direct Messages
          </span>
          <Plus size={14} className="text-dc-muted hover:text-dc-secondary cursor-pointer" onClick={() => setShowCreateGroup(true)} />
        </div>

        {sortedDms.map((dm) => {
          const otherIds = dm.participantIds.filter((id) => id !== currentUserId);
          const isActive = activeDmId === dm.id;
          const unread = getUnreadCount(dm.id);

          if (dm.type === 'dm') {
            const other = users[otherIds[0]];
            if (!other) return null;
            return (
              <button
                key={dm.id}
                onClick={() => setActiveDm(dm.id)}
                onContextMenu={(e) => handleDmContext(e, dm.id, dm, other.id)}
                className={clsx(
                  'w-full flex items-center gap-3 px-2 py-1.5 rounded transition-colors mb-px',
                  isActive ? 'bg-dc-selected text-dc-primary' : 'text-dc-muted hover:bg-dc-hover hover:text-dc-secondary'
                )}
              >
                <Avatar name={other.displayName} color={other.avatarColor} size={32} status={other.status} isBot={other.isBot} avatarUrl={other.avatarUrl} />
                <div className="flex-1 min-w-0 text-left">
                  <div className="text-sm font-medium truncate">{other.displayName}</div>
                </div>
                {unread > 0 && !isActive && (
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: 'var(--text-primary)' }} />
                )}
              </button>
            );
          }

          // Group DM
          return (
            <button
              key={dm.id}
              onClick={() => setActiveDm(dm.id)}
              onContextMenu={(e) => handleDmContext(e, dm.id, dm)}
              className={clsx(
                'w-full flex items-center gap-3 px-2 py-1.5 rounded transition-colors mb-px',
                isActive ? 'bg-dc-selected text-dc-primary' : 'text-dc-muted hover:bg-dc-hover hover:text-dc-secondary'
              )}
            >
              <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm" style={{ backgroundColor: 'var(--brand)' }}>
                <Users size={16} className="text-white" />
              </div>
              <div className="flex-1 min-w-0 text-left">
                <div className="text-sm font-medium truncate">{dm.name ?? otherIds.map((id) => users[id]?.displayName ?? '?').join(', ')}</div>
                <div className="text-[11px] text-dc-muted">{dm.participantIds.length} Members</div>
              </div>
            </button>
          );
        })}
      </div>

      <UserPanel />

      {/* Context menu */}
      {ctxMenu.menu && <ContextMenu state={ctxMenu.menu} onClose={ctxMenu.close} />}

      {/* Full profile modal */}
      {profileUserId && (
        <FullProfileModal userId={profileUserId} onClose={() => setProfileUserId(null)} />
      )}

      {/* Create Group DM Modal */}
      {showCreateGroup && (
        <Modal open onClose={() => { setShowCreateGroup(false); setSelectedUserIds([]); setGroupName(''); }} title="Create Group Chat">
          <div className="p-4 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-dc-muted uppercase mb-1">Group Name (optional)</label>
              <input
                type="text"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="Enter a group name"
                className="w-full px-3 py-2 rounded bg-dc-input text-dc-primary text-sm outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-dc-muted uppercase mb-1">Select Members</label>
              <div className="max-h-60 overflow-y-auto space-y-1 scrollbar-thin">
                {allUsers.map((user) => (
                  <button
                    key={user.id}
                    onClick={() => toggleUserSelection(user.id)}
                    className={clsx(
                      'w-full flex items-center gap-3 px-3 py-2 rounded text-sm transition-colors',
                      selectedUserIds.includes(user.id)
                        ? 'bg-dc-selected text-dc-primary'
                        : 'text-dc-secondary hover:bg-dc-hover'
                    )}
                  >
                    <Avatar name={user.displayName} color={user.avatarColor} size={24} status={user.status} isBot={user.isBot} avatarUrl={user.avatarUrl} />
                    <span className="flex-1 text-left truncate">{user.displayName}</span>
                    {selectedUserIds.includes(user.id) && (
                      <div className="w-4 h-4 rounded bg-dc-brand flex items-center justify-center">
                        <span className="text-white text-[10px] font-bold">✓</span>
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex justify-between items-center pt-2">
              <span className="text-xs text-dc-muted">{selectedUserIds.length} member{selectedUserIds.length !== 1 ? 's' : ''} selected</span>
              <div className="flex gap-2">
                <button
                  onClick={() => { setShowCreateGroup(false); setSelectedUserIds([]); setGroupName(''); }}
                  className="px-4 py-2 rounded text-sm font-medium text-dc-secondary hover:underline"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateGroup}
                  disabled={selectedUserIds.length === 0}
                  className="px-4 py-2 rounded text-sm font-medium text-white bg-dc-brand hover:bg-dc-brand-hover disabled:opacity-50 transition-colors"
                >
                  Create
                </button>
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
