/* ═══════════════════════════════════════════════════════
   Full Profile Modal – detailed user profile with notes,
   block, ignore, friend management
   ═══════════════════════════════════════════════════════ */

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  X, UserPlus, UserMinus, UserX, ShieldOff, ShieldBan,
  MessageCircle, Check, Clock, Ban, EyeOff, Eye, Camera,
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import { Avatar } from '../ui/Avatar';
import { StatusIcon } from '../ui/StatusIcon';
import { ImageCropModal } from '../modals/ImageCropModal';
import type { Role } from '@/types';

/* ── Image preview overlay ── */
const ImagePreview: React.FC<{ color: string; type: 'avatar' | 'banner'; name: string; avatarUrl?: string; bannerUrl?: string; onClose: () => void }> = ({ color, type, name, avatarUrl, bannerUrl, onClose }) => {
  return (
    <div
      className="fixed inset-0 z-[1100] flex items-center justify-center"
      style={{ backgroundColor: 'rgba(0,0,0,0.85)' }}
      onClick={onClose}
      onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); }}
    >
      <button
        onClick={onClose}
        className="absolute top-4 right-4 p-2 rounded-full bg-black/60 text-white hover:bg-black/80 transition-colors z-10"
      >
        <X size={20} />
      </button>
      {type === 'avatar' ? (
        avatarUrl ? (
          <img
            src={avatarUrl}
            alt={name}
            className="rounded-full object-cover shadow-2xl select-none"
            style={{ width: 256, height: 256 }}
            draggable={false}
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <div
            className="rounded-full flex items-center justify-center text-white font-bold select-none shadow-2xl"
            style={{ width: 256, height: 256, backgroundColor: color, fontSize: 96 }}
            onClick={(e) => e.stopPropagation()}
          >
            {name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)}
          </div>
        )
      ) : (
        bannerUrl ? (
          <img
            src={bannerUrl}
            alt="Banner"
            className="rounded-lg shadow-2xl object-cover select-none"
            style={{ width: 600, height: 240 }}
            draggable={false}
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <div
            className="rounded-lg shadow-2xl"
            style={{ width: 600, height: 240, backgroundColor: color }}
            onClick={(e) => e.stopPropagation()}
          />
        )
      )}
    </div>
  );
};

interface Props {
  userId: string;
  onClose: () => void;
}

export const FullProfileModal: React.FC<Props> = ({ userId, onClose }) => {
  const user = useStore((s) => s.users[userId]);
  const currentUserId = useStore((s) => s.currentUserId);
  const activeServerId = useStore((s) => s.activeServerId);
  const members = useStore((s) => s.members);
  const roles = useStore((s) => s.roles);
  const friends = useStore((s) => s.friends);
  const friendRequests = useStore((s) => s.friendRequests);
  const blockedUsers = useStore((s) => s.blockedUsers);
  const ignoredUsers = useStore((s) => s.ignoredUsers);
  const userNotes = useStore((s) => s.userNotes);
  const sendFriendRequest = useStore((s) => s.sendFriendRequest);
  const acceptFriendRequest = useStore((s) => s.acceptFriendRequest);
  const declineFriendRequest = useStore((s) => s.declineFriendRequest);
  const removeFriend = useStore((s) => s.removeFriend);
  const blockUser = useStore((s) => s.blockUser);
  const unblockUser = useStore((s) => s.unblockUser);
  const ignoreUser = useStore((s) => s.ignoreUser);
  const unignoreUser = useStore((s) => s.unignoreUser);
  const setUserNote = useStore((s) => s.setUserNote);
  const openOrCreateDm = useStore((s) => s.openOrCreateDm);
  const updateProfile = useStore((s) => s.updateProfile);

  const [note, setNote] = useState(userNotes[userId] ?? '');
  const [activeTab, setActiveTab] = useState<'about' | 'mutual-servers' | 'mutual-friends'>('about');
  const [preview, setPreview] = useState<'avatar' | 'banner' | null>(null);
  const [cropImage, setCropImage] = useState<{ url: string; target: 'avatar' | 'banner' } | null>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const avatarFileRef = useRef<HTMLInputElement>(null);
  const bannerFileRef = useRef<HTMLInputElement>(null);

  const isMe = userId === currentUserId;
  const isFriend = friends.includes(userId);
  const isBlocked = blockedUsers.includes(userId);
  const isIgnored = ignoredUsers.includes(userId);

  // Find pending request involving this user
  const pendingRequest = friendRequests.find(
    (r) =>
      r.status === 'pending' &&
      ((r.fromUserId === currentUserId && r.toUserId === userId) ||
        (r.fromUserId === userId && r.toUserId === currentUserId))
  );
  const sentByMe = pendingRequest?.fromUserId === currentUserId;

  // Save note on unmount or change
  useEffect(() => {
    return () => {
      if (note !== (userNotes[userId] ?? '')) {
        setUserNote(userId, note);
      }
    };
  }, [note, userId]);

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (cropImage) setCropImage(null);
        else if (preview) setPreview(null);
        else onClose();
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose, preview, cropImage]);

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

  // Mutual servers
  const servers = useStore.getState().servers;
  const allMembers = useStore.getState().members;
  const mutualServers = Object.values(servers).filter((s) => {
    const myMember = allMembers[`${s.id}:${currentUserId}`];
    const theirMember = allMembers[`${s.id}:${userId}`];
    return myMember && theirMember;
  });

  // Mutual friends
  const mutualFriends = friends.filter((fId) => fId !== userId);

  // Tabs to show: hide mutual tabs for own profile
  const tabs = isMe
    ? (['about'] as const)
    : (['about', 'mutual-servers', 'mutual-friends'] as const);

  const statusLabel: Record<string, string> = {
    online: 'Online',
    idle: 'Idle',
    dnd: 'Do Not Disturb',
    offline: 'Offline',
  };

  const createdDate = 'Jan 2023';

  // Handle file selection for avatar/banner upload
  const handleFileSelect = (target: 'avatar' | 'banner') => (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCropImage({ url: reader.result as string, target });
    };
    reader.readAsDataURL(file);
    e.target.value = ''; // reset so same file can be re-selected
  };

  return createPortal(
    <div
      ref={backdropRef}
      className="fixed inset-0 z-[1000] flex items-center justify-center"
      style={{ backgroundColor: 'rgba(0,0,0,0.7)' }}
      onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); }}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        if (e.target === backdropRef.current) onClose();
      }}
    >
      <div
        className="w-[600px] max-h-[80vh] rounded-lg overflow-hidden shadow-2xl animate-fade-in flex flex-col"
        style={{ backgroundColor: 'var(--bg-floating)' }}
      >
        {/* Banner – clickable for preview, editable for own profile */}
        <div className="h-28 relative shrink-0 w-full">
          {user.bannerUrl ? (
            <img
              src={user.bannerUrl}
              alt="Banner"
              className="w-full h-full object-cover cursor-pointer"
              draggable={false}
              onClick={() => isMe ? bannerFileRef.current?.click() : setPreview('banner')}
            />
          ) : (
            <div
              className="w-full h-full cursor-pointer"
              style={{ backgroundColor: user.avatarColor }}
              onClick={() => isMe ? bannerFileRef.current?.click() : setPreview('banner')}
            />
          )}
          {/* Hover overlay for own profile */}
          {isMe && (
            <div
              className="absolute inset-0 flex items-center justify-center bg-black/0 hover:bg-black/40 transition-colors cursor-pointer group"
              onClick={() => bannerFileRef.current?.click()}
            >
              <span className="text-white text-sm font-medium opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1.5">
                <Camera size={16} /> Change Banner
              </span>
            </div>
          )}
          <div
            onClick={onClose}
            className="absolute top-3 right-3 p-1 rounded-full bg-black/40 text-white hover:bg-black/60 transition-colors z-10"
            role="button"
          >
            <X size={18} />
          </div>
          <input ref={bannerFileRef} type="file" accept="image/*" className="hidden" onChange={handleFileSelect('banner')} />
        </div>

        {/* Avatar – positioned over banner edge, with hover overlay for own profile */}
        <div className="relative shrink-0" style={{ height: 0 }}>
          <div className="absolute -top-12 left-6">
            <div
              className="rounded-full border-[6px] cursor-pointer relative"
              style={{ borderColor: 'var(--bg-floating)' }}
              onClick={() => isMe ? avatarFileRef.current?.click() : setPreview('avatar')}
            >
              <Avatar name={user.displayName} color={user.avatarColor} size={96} status={user.status} isBot={user.isBot} avatarUrl={user.avatarUrl} statusBorderColor="var(--bg-floating)" />
              {/* Dark hover overlay – full circle */}
              {isMe && (
                <div className="absolute inset-0 rounded-full bg-black/0 hover:bg-black/50 transition-colors flex items-center justify-center group z-[1]">
                  <Camera size={24} className="text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              )}
            </div>
            <input ref={avatarFileRef} type="file" accept="image/*" className="hidden" onChange={handleFileSelect('avatar')} />
          </div>
        </div>

        {/* Action buttons row */}
        <div className="flex items-center justify-end gap-2 pt-3 pr-4 shrink-0" style={{ minHeight: 52 }}>
          {!isMe && (
            <>
              {/* Friend button */}
              {isFriend ? (
                <button
                  onClick={() => removeFriend(userId)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded text-sm font-medium transition-colors"
                  style={{ backgroundColor: 'var(--bg-modifier-accent)', color: 'var(--red)' }}
                >
                  <UserMinus size={14} /> Remove Friend
                </button>
              ) : pendingRequest && sentByMe ? (
                <button
                  disabled
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded text-sm font-medium opacity-60"
                  style={{ backgroundColor: 'var(--bg-modifier-accent)', color: 'var(--text-muted)' }}
                >
                  <Clock size={14} /> Request Sent
                </button>
              ) : pendingRequest && !sentByMe ? (
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => acceptFriendRequest(pendingRequest.id)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded text-sm font-medium transition-colors text-white"
                    style={{ backgroundColor: 'var(--green)' }}
                  >
                    <Check size={14} /> Accept
                  </button>
                  <button
                    onClick={() => declineFriendRequest(pendingRequest.id)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded text-sm font-medium transition-colors"
                    style={{ backgroundColor: 'var(--bg-modifier-accent)', color: 'var(--red)' }}
                  >
                    <X size={14} /> Decline
                  </button>
                </div>
              ) : isBlocked ? null : (
                <button
                  onClick={() => sendFriendRequest(userId)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded text-sm font-medium text-white transition-colors"
                  style={{ backgroundColor: 'var(--brand)' }}
                >
                  <UserPlus size={14} /> Add Friend
                </button>
              )}

              {/* Message */}
              <button
                onClick={() => {
                  openOrCreateDm(userId);
                  onClose();
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded text-sm font-medium transition-colors"
                style={{ backgroundColor: 'var(--bg-modifier-accent)', color: 'var(--text-primary)' }}
              >
                <MessageCircle size={14} /> Message
              </button>
            </>
          )}
        </div>

        {/* Profile body */}
        <div className="px-6 pt-2 pb-4 flex-1 overflow-y-auto scrollbar-thin">
          {/* Name & username */}
          <div className="mb-4">
            <div className="flex items-center gap-2">
              <span className="text-2xl font-bold text-dc-primary">{user.displayName}</span>
              {user.isBot && (
                <span className="text-[10px] px-1.5 py-0.5 rounded font-medium" style={{ backgroundColor: 'var(--brand)', color: 'white' }}>
                  BOT
                </span>
              )}
            </div>
            <div className="text-sm text-dc-secondary">{user.username}</div>
            {user.customStatus && (
              <div className="text-sm text-dc-primary mt-1">{user.customStatus}</div>
            )}
          </div>

          {/* Tabs */}
          <div className="flex gap-4 border-b mb-4" style={{ borderColor: 'var(--border-subtle)' }}>
            {tabs.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className="pb-2 text-sm font-medium transition-colors relative"
                style={{
                  color: activeTab === tab ? 'var(--text-primary)' : 'var(--text-muted)',
                }}
              >
                {tab === 'about' ? 'About Me' : tab === 'mutual-servers' ? `Mutual Servers (${mutualServers.length})` : `Mutual Friends (${mutualFriends.length})`}
                {activeTab === tab && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 rounded-t" style={{ backgroundColor: 'var(--brand)' }} />
                )}
              </button>
            ))}
          </div>

          {/* Tab content */}
          {activeTab === 'about' && (
            <div className="space-y-4">
              {/* Status */}
              <div>
                <div className="text-[11px] font-bold uppercase text-dc-primary mb-1">Status</div>
                <div className="flex items-center gap-2 text-sm text-dc-secondary">
                  <StatusIcon status={user.status} size={10} bgColor="var(--bg-floating)" />
                  <span>{statusLabel[user.status]}</span>
                </div>
              </div>

              {/* Member since */}
              <div>
                <div className="text-[11px] font-bold uppercase text-dc-primary mb-1">Member Since</div>
                <div className="text-sm text-dc-secondary">{createdDate}</div>
              </div>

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

              {/* Note */}
              <div>
                <div className="text-[11px] font-bold uppercase text-dc-primary mb-1">Note</div>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  onBlur={() => setUserNote(userId, note)}
                  placeholder="Click to add a note"
                  rows={2}
                  className="w-full text-sm px-3 py-2 rounded resize-none outline-none"
                  style={{ backgroundColor: 'var(--input-bg)', color: 'var(--text-primary)' }}
                />
              </div>

              {/* Block & Ignore actions (not for self) */}
              {!isMe && (
                <div className="pt-2 border-t flex flex-col gap-2" style={{ borderColor: 'var(--border-subtle)' }}>
                  {/* Block */}
                  <button
                    onClick={() => isBlocked ? unblockUser(userId) : blockUser(userId)}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded text-sm font-medium text-left transition-colors hover:bg-[rgba(237,66,69,0.1)]"
                    style={{ color: isBlocked ? 'var(--text-primary)' : 'var(--red)' }}
                  >
                    {isBlocked ? (
                      <><ShieldOff size={16} /> Unblock {user.displayName}</>
                    ) : (
                      <><ShieldBan size={16} /> Block {user.displayName}</>
                    )}
                  </button>

                  {/* Ignore */}
                  <button
                    onClick={() => isIgnored ? unignoreUser(userId) : ignoreUser(userId)}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded text-sm font-medium text-left transition-colors hover:bg-dc-hover"
                    style={{ color: isIgnored ? 'var(--text-primary)' : 'var(--text-muted)' }}
                  >
                    {isIgnored ? (
                      <><Eye size={16} /> Unignore {user.displayName}</>
                    ) : (
                      <><EyeOff size={16} /> Ignore {user.displayName}</>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}

          {activeTab === 'mutual-servers' && (
            <div className="space-y-1">
              {mutualServers.length === 0 && (
                <p className="text-sm text-dc-muted py-4 text-center">No mutual servers</p>
              )}
              {mutualServers.map((s) => (
                <div key={s.id} className="flex items-center gap-3 px-3 py-2 rounded hover:bg-dc-hover transition-colors">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold"
                    style={{ backgroundColor: 'var(--brand)', color: 'white' }}>
                    {s.icon || s.name[0]}
                  </div>
                  <span className="text-sm text-dc-primary font-medium">{s.name}</span>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'mutual-friends' && (
            <div className="space-y-1">
              {mutualFriends.length === 0 && (
                <p className="text-sm text-dc-muted py-4 text-center">No mutual friends</p>
              )}
              {mutualFriends.map((fId) => {
                const friend = useStore.getState().users[fId];
                if (!friend) return null;
                return (
                  <div key={fId} className="flex items-center gap-3 px-3 py-2 rounded hover:bg-dc-hover transition-colors">
                    <Avatar name={friend.displayName} color={friend.avatarColor} size={32} status={friend.status} />
                    <span className="text-sm text-dc-primary font-medium">{friend.displayName}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Image preview overlay */}
      {preview && (
        <ImagePreview
          color={user.avatarColor}
          type={preview}
          name={user.displayName}
          avatarUrl={user.avatarUrl}
          bannerUrl={user.bannerUrl}
          onClose={() => setPreview(null)}
        />
      )}

      {/* Image crop modal */}
      {cropImage && (
        <ImageCropModal
          imageUrl={cropImage.url}
          shape={cropImage.target === 'avatar' ? 'circle' : 'rectangle'}
          outputWidth={cropImage.target === 'avatar' ? 512 : 960}
          outputHeight={cropImage.target === 'avatar' ? 512 : 384}
          onCrop={(dataUrl) => {
            if (cropImage.target === 'avatar') {
              updateProfile({ avatarUrl: dataUrl });
            } else {
              updateProfile({ bannerUrl: dataUrl });
            }
            setCropImage(null);
          }}
          onClose={() => setCropImage(null)}
        />
      )}
    </div>,
    document.body
  );
};
