/* ═══════════════════════════════════════════════════════
   UserContextMenu – reusable right-click menu for user names
   Options: Profile, Mention, Message, Call, Add Note,
            Invite to Server, Add Friend, Ignore, Block,
            Roles, Copy User ID
   ═══════════════════════════════════════════════════════ */

import React from 'react';
import {
  User as UserIcon, AtSign, MessageCircle, Phone, StickyNote,
  UserPlus, EyeOff, Ban, Shield, Copy, Mail,
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import type { ContextMenuSection, ContextMenuItem } from '../ui/ContextMenu';

interface UserContextMenuOptions {
  userId: string;
  /** Callback to open the full profile modal */
  onProfile: () => void;
  /** Optional: callback to open profile with note focused */
  onOpenNote?: () => void;
  /** Whether to show server-specific options (Roles) */
  serverId?: string;
}

/**
 * Builds context menu sections for a user.
 * Call this inside a useCallback / event handler and pass the sections to ctxMenu.open().
 */
export function buildUserContextSections(opts: UserContextMenuOptions): ContextMenuSection[] {
  const state = useStore.getState();
  const { userId, onProfile, onOpenNote, serverId } = opts;
  const currentUserId = state.currentUserId;
  const isSelf = userId === currentUserId;
  const user = state.users[userId];
  if (!user) return [];

  const friends = state.friends ?? [];
  const blockedUsers = state.blockedUsers ?? [];
  const ignoredUsers = state.ignoredUsers ?? [];
  const isFriend = friends.includes(userId);
  const isBlocked = blockedUsers.includes(userId);
  const isIgnored = ignoredUsers.includes(userId);

  // Servers the current user owns/is in (for invite submenu)
  const servers = Object.values(state.servers);
  const members = Object.values(state.members);
  const currentUserServers = servers.filter((s) =>
    members.some((m) => m.serverId === s.id && m.userId === currentUserId),
  );

  // Build sections
  const sections: ContextMenuSection[] = [];

  // Section 1: Profile, Mention, Message
  const sec1Items: ContextMenuItem[] = [
    { id: 'profile', label: 'Profile', icon: <UserIcon size={16} />, onClick: onProfile },
    { id: 'mention', label: 'Mention', icon: <AtSign size={16} />, onClick: () => state.setPendingMention(`<@${userId}>`) },
    ...(!isSelf ? [{ id: 'message', label: 'Message', icon: <MessageCircle size={16} />, onClick: () => state.openOrCreateDm(userId) }] : []),
  ];
  sections.push({ items: sec1Items });

  // Section 2: Call, Add Note
  const sec2Items: ContextMenuItem[] = [
    { id: 'call', label: 'Call', icon: <Phone size={16} />, disabled: true, onClick: () => {} },
    { id: 'add-note', label: 'Add Note', icon: <StickyNote size={16} />, onClick: () => {
      if (onOpenNote) onOpenNote();
      else onProfile();
    }},
  ];
  sections.push({ items: sec2Items });

  // Section 3: Invite to Server (submenu), Add Friend / Ignore / Block
  if (!isSelf) {
    const sec3Items: ContextMenuItem[] = [];

    // Invite to Server submenu
    if (currentUserServers.length > 0) {
      const inviteSubItems: ContextMenuItem[] = currentUserServers.map((s) => ({
        id: `invite-${s.id}`,
        label: s.name,
        icon: <span className="text-lg leading-none">{s.icon}</span>,
        onClick: () => {
          // Check if user is already a member
          const alreadyMember = members.some((m) => m.serverId === s.id && m.userId === userId);
          if (alreadyMember) {
            state.addToast({ type: 'info', message: `${user.displayName} is already in ${s.name}` });
          } else {
            state.addToast({ type: 'success', message: `Invited ${user.displayName} to ${s.name}` });
          }
        },
      }));
      sec3Items.push({
        id: 'invite-to-server',
        label: 'Invite to Server',
        icon: <Mail size={16} />,
        subItems: inviteSubItems,
      });
    }

    // Add Friend / Remove Friend
    if (!isFriend) {
      sec3Items.push({ id: 'add-friend', label: 'Add Friend', icon: <UserPlus size={16} />, onClick: () => state.sendFriendRequest(userId) });
    } else {
      sec3Items.push({ id: 'remove-friend', label: 'Remove Friend', icon: <UserPlus size={16} />, danger: true, onClick: () => state.removeFriend(userId) });
    }

    sections.push({ items: sec3Items });

    // Section 4: Ignore, Block
    const sec4Items: ContextMenuItem[] = [
      { id: 'ignore', label: isIgnored ? 'Unignore' : 'Ignore', icon: <EyeOff size={16} />, onClick: () => isIgnored ? state.unignoreUser(userId) : state.ignoreUser(userId) },
      { id: 'block', label: isBlocked ? 'Unblock' : 'Block', icon: <Ban size={16} />, danger: !isBlocked, onClick: () => isBlocked ? state.unblockUser(userId) : state.blockUser(userId) },
    ];
    sections.push({ items: sec4Items });
  }

  // Section 5: Roles (submenu if in a server context)
  if (serverId && !isSelf) {
    const roles = Object.values(state.roles).filter((r) => r.serverId === serverId && r.name !== '@everyone').sort((a, b) => b.position - a.position);
    const member = members.find((m) => m.serverId === serverId && m.userId === userId);
    const memberRoleIds = member?.roleIds ?? [];

    if (roles.length > 0) {
      const roleSubItems: ContextMenuItem[] = roles.map((role) => {
        const hasRole = memberRoleIds.includes(role.id);
        return {
          id: `role-${role.id}`,
          label: `${hasRole ? '✓ ' : ''}${role.name}`,
          icon: <div className="w-3 h-3 rounded-full" style={{ backgroundColor: role.color }} />,
          onClick: () => {
            if (hasRole) {
              state.removeRole(serverId, userId, role.id);
            } else {
              state.assignRole(serverId, userId, role.id);
            }
          },
        };
      });

      sections.push({
        items: [{
          id: 'roles',
          label: 'Roles',
          icon: <Shield size={16} />,
          subItems: roleSubItems,
        }],
      });
    }
  }

  // Section 6: Copy User ID
  sections.push({
    items: [
      { id: 'copy-id', label: 'Copy User ID', icon: <Copy size={16} />, onClick: () => {
        navigator.clipboard.writeText(userId);
        state.addToast({ type: 'info', message: 'Copied user ID' });
      }},
    ],
  });

  return sections;
}
