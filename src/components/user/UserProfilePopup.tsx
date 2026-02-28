/* ═══════════════════════════════════════════════════════
   User Profile Popup – appears when clicking a username
   ═══════════════════════════════════════════════════════ */

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Send, Smile, UserPlus, UserMinus, Check, Clock, X } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { Avatar } from '../ui/Avatar';
import { EmojiPicker } from '../pickers/EmojiPicker';
import { FullProfileModal } from './FullProfileModal';
import type { User, Role } from '@/types';

interface Props {
  userId: string;
  anchorRect: { top: number; left: number; bottom: number };
  onClose: () => void;
}

export const UserProfilePopup: React.FC<Props> = ({ userId, anchorRect, onClose }) => {
  const user = useStore((s) => s.users[userId]);
  const activeServerId = useStore((s) => s.activeServerId);
  const members = useStore((s) => s.members);
  const roles = useStore((s) => s.roles);
  const currentUserId = useStore((s) => s.currentUserId);
  const openOrCreateDm = useStore((s) => s.openOrCreateDm);
  const sendMessage = useStore((s) => s.sendMessage);
  const dms = useStore((s) => s.dms);
  const friends = useStore((s) => s.friends);
  const friendRequests = useStore((s) => s.friendRequests);
  const sendFriendRequest = useStore((s) => s.sendFriendRequest);
  const acceptFriendRequest = useStore((s) => s.acceptFriendRequest);
  const declineFriendRequest = useStore((s) => s.declineFriendRequest);
  const removeFriend = useStore((s) => s.removeFriend);
  const popupRef = useRef<HTMLDivElement>(null);
  const [quickMsg, setQuickMsg] = useState('');
  const [showEmoji, setShowEmoji] = useState(false);
  const [showFullProfile, setShowFullProfile] = useState(false);
  const quickInputRef = useRef<HTMLInputElement>(null);

  const isMe = userId === currentUserId;
  const isFriend = friends.includes(userId);
  const pendingRequest = friendRequests.find(
    (r) =>
      r.status === 'pending' &&
      ((r.fromUserId === currentUserId && r.toUserId === userId) ||
        (r.fromUserId === userId && r.toUserId === currentUserId))
  );
  const sentByMe = pendingRequest?.fromUserId === currentUserId;

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

  if (!user) return null;

  // Get user's roles in this server
  let userRoles: Role[] = [];
  if (activeServerId) {
    const memberKey = `${activeServerId}:${userId}`;
    const member = members[memberKey];
    if (member) {
      userRoles = member.roleIds
        .map((rid) => roles[rid])
        .filter((r): r is Role => !!r && r.name !== '@everyone')
        .sort((a, b) => b.position - a.position);
    }
  }

  // Position: show below or above the anchor depending on space
  const viewportH = window.innerHeight;
  const popupHeight = 300;
  const showAbove = anchorRect.bottom + popupHeight > viewportH && anchorRect.top > popupHeight;

  const style: React.CSSProperties = {
    position: 'fixed',
    left: Math.min(anchorRect.left, window.innerWidth - 320),
    ...(showAbove
      ? { bottom: viewportH - anchorRect.top + 4 }
      : { top: anchorRect.bottom + 4 }),
    zIndex: 999,
  };

  const handleSendQuickMsg = () => {
    if (!quickMsg.trim()) return;
    const existingDm = Object.values(dms).find(
      (dm) => dm.type === 'dm' && dm.participantIds.includes(userId) && dm.participantIds.includes(currentUserId)
    );
    if (existingDm) {
      sendMessage(existingDm.id, quickMsg.trim());
    } else {
      openOrCreateDm(userId);
      setTimeout(() => {
        const state = useStore.getState();
        const newDm = Object.values(state.dms).find(
          (dm) => dm.type === 'dm' && dm.participantIds.includes(userId) && dm.participantIds.includes(currentUserId)
        );
        if (newDm) sendMessage(newDm.id, quickMsg.trim());
      }, 0);
    }
    setQuickMsg('');
  };

  // If full profile modal is open, render it instead
  if (showFullProfile) {
    return <FullProfileModal userId={userId} onClose={onClose} />;
  }

  return createPortal(
    <>
      {/* Invisible full-screen backdrop to block interactions with content behind */}
      <div
        className="fixed inset-0 z-[998]"
        onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); onClose(); }}
        onMouseDown={(e) => { e.stopPropagation(); onClose(); }}
      />
      <div
        ref={popupRef}
        className="w-[300px] rounded-lg overflow-hidden shadow-xl animate-fade-in"
        style={{ ...style, zIndex: 999 }}
        onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); }}
        onMouseDown={(e) => e.stopPropagation()}
      >
      {/* Banner */}
      <div className="h-16 relative">
        {user.bannerUrl ? (
          <img src={user.bannerUrl} alt="Banner" className="w-full h-full object-cover" draggable={false} />
        ) : (
          <div className="w-full h-full" style={{ backgroundColor: user.avatarColor }} />
        )}
        <div className="absolute -bottom-8 left-4">
          <button
            className="rounded-full border-[5px] cursor-pointer hover:opacity-90 transition-opacity"
            style={{ borderColor: 'var(--bg-floating)' }}
            onClick={() => setShowFullProfile(true)}
          >
            <Avatar name={user.displayName} color={user.avatarColor} size={64} status={user.status} isBot={user.isBot} avatarUrl={user.avatarUrl} statusBorderColor="var(--bg-floating)" />
          </button>
        </div>

        {/* Friend action button (top right of banner) */}
        {!isMe && (
          <div className="absolute top-2 right-2">
            {isFriend ? (
              <button
                onClick={() => removeFriend(userId)}
                className="p-1.5 rounded-full transition-colors"
                style={{ backgroundColor: 'rgba(0,0,0,0.4)', color: 'var(--red)' }}
                title="Remove Friend"
              >
                <UserMinus size={14} />
              </button>
            ) : pendingRequest && sentByMe ? (
              <button
                disabled
                className="p-1.5 rounded-full opacity-60"
                style={{ backgroundColor: 'rgba(0,0,0,0.4)', color: 'white' }}
                title="Friend Request Pending"
              >
                <Clock size={14} />
              </button>
            ) : pendingRequest && !sentByMe ? (
              <div className="flex items-center gap-1">
                <button
                  onClick={() => acceptFriendRequest(pendingRequest.id)}
                  className="p-1.5 rounded-full transition-colors"
                  style={{ backgroundColor: 'var(--green)', color: 'white' }}
                  title="Accept Friend Request"
                >
                  <Check size={14} />
                </button>
                <button
                  onClick={() => declineFriendRequest(pendingRequest.id)}
                  className="p-1.5 rounded-full transition-colors"
                  style={{ backgroundColor: 'rgba(0,0,0,0.4)', color: 'var(--red)' }}
                  title="Decline Friend Request"
                >
                  <X size={14} />
                </button>
              </div>
            ) : (
              <button
                onClick={() => sendFriendRequest(userId)}
                className="p-1.5 rounded-full transition-colors"
                style={{ backgroundColor: 'var(--brand)', color: 'white' }}
                title="Send Friend Request"
              >
                <UserPlus size={14} />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Body */}
      <div className="pt-12 pb-4 px-4" style={{ backgroundColor: 'var(--bg-floating)' }}>
        {/* Name & username – clickable to open full profile */}
        <div className="mb-3">
          <button
            className="flex items-center gap-1.5 hover:underline text-left"
            onClick={() => setShowFullProfile(true)}
          >
            <span className="text-lg font-bold text-dc-primary">{user.displayName}</span>
            {user.isBot && (
              <span className="text-[10px] px-1.5 py-0.5 rounded font-medium" style={{ backgroundColor: 'var(--brand)', color: 'white' }}>
                BOT
              </span>
            )}
          </button>
          <div className="text-sm text-dc-secondary">{user.username}</div>
        </div>

        {/* Custom status */}
        {user.customStatus && (
          <div className="text-sm text-dc-primary mb-3">{user.customStatus}</div>
        )}

        {/* Divider */}
        <div className="h-px mb-3" style={{ backgroundColor: 'var(--border-subtle)' }} />

        {/* Roles */}
        {userRoles.length > 0 && (
          <div>
            <div className="text-[11px] font-bold uppercase text-dc-primary mb-1.5">Roles</div>
            <div className="flex flex-wrap gap-1">
              {userRoles.map((role) => (
                <span
                  key={role.id}
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-medium"
                  style={{
                    backgroundColor: 'var(--bg-modifier-accent)',
                    color: role.color,
                    border: `1px solid ${role.color}33`,
                  }}
                >
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: role.color }} />
                  {role.name}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Quick message */}
        {!isMe && (
          <div className="mt-3">
            <div className="relative flex items-center rounded-lg overflow-visible" style={{ backgroundColor: 'var(--input-bg)' }}>
              <input
                ref={quickInputRef}
                type="text"
                value={quickMsg}
                onChange={(e) => setQuickMsg(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && quickMsg.trim()) {
                    handleSendQuickMsg();
                  }
                }}
                placeholder={`Message @${user.displayName}`}
                className="flex-1 bg-transparent text-dc-primary placeholder:text-dc-muted text-xs px-3 py-2 outline-none min-w-0"
              />
              <div className="relative shrink-0">
                <button
                  onClick={() => setShowEmoji(!showEmoji)}
                  className="p-1.5 text-dc-interactive hover:text-dc-interactive-hover transition-colors"
                  title="Emoji"
                >
                  <Smile size={14} />
                </button>
                {showEmoji && (
                  <div className="absolute bottom-full right-0 mb-2 z-[1001]">
                    <EmojiPicker
                      onSelect={(emoji) => {
                        setQuickMsg((prev) => prev + emoji);
                        quickInputRef.current?.focus();
                      }}
                      onClose={() => setShowEmoji(false)}
                    />
                  </div>
                )}
              </div>
              {quickMsg.trim() && (
                <button
                  onClick={handleSendQuickMsg}
                  className="p-1.5 mr-1 rounded text-dc-interactive hover:text-dc-interactive-hover transition-colors shrink-0"
                >
                  <Send size={14} />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
    </>,
    document.body
  );
};
