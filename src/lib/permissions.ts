/* ═══════════════════════════════════════════════════════
   Permissions – Bitfield system
   ═══════════════════════════════════════════════════════ */

import type { Role, PermissionOverride } from '@/types';

export const Permission = {
  // ── General Server ──
  ADMINISTRATOR:         1 << 0,
  MANAGE_SERVER:         1 << 1,
  MANAGE_CHANNELS:       1 << 2,
  MANAGE_ROLES:          1 << 3,
  MANAGE_EMOJIS:         1 << 4,
  VIEW_AUDIT_LOG:        1 << 5,
  VIEW_SERVER_INSIGHTS:  1 << 6,
  MANAGE_WEBHOOKS:       1 << 7,
  CREATE_INVITE:         1 << 8,
  CHANGE_NICKNAME:       1 << 9,
  MANAGE_NICKNAMES:      1 << 10,
  KICK_MEMBERS:          1 << 11,
  BAN_MEMBERS:           1 << 12,
  MODERATE_MEMBERS:      1 << 13,  // timeout

  // ── Text Channel ──
  READ_MESSAGES:         1 << 14,
  SEND_MESSAGES:         1 << 15,
  CREATE_POSTS:          1 << 16,  // forum posts
  SEND_TTS:              1 << 17,
  MANAGE_MESSAGES:       1 << 18,
  EMBED_LINKS:           1 << 19,
  ATTACH_FILES:          1 << 20,
  READ_MESSAGE_HISTORY:  1 << 21,
  MENTION_EVERYONE:      1 << 22,
  USE_EXTERNAL_EMOJIS:   1 << 23,
  ADD_REACTIONS:          1 << 24,
  USE_SLASH_COMMANDS:     1 << 25,
  CREATE_THREADS:         1 << 26,
  SEND_MESSAGES_IN_THREADS: 1 << 27,
  MANAGE_THREADS:         1 << 28,
  PIN_MESSAGES:           1 << 29,

  // ── Voice Channel ──
  CONNECT:                1 << 30,
  // Note: Bits above 30 must use >>> 0 for unsigned 32-bit
} as const;

// Extra voice permissions (keep them safe with unsigned shift)
export const PermissionExt = {
  SPEAK:                  (1 << 31) >>> 0,
} as const;

type PermissionKey = keyof typeof Permission;

/** Grouped labels for the settings UI */
export const PERMISSION_GROUPS: { label: string; bits: Array<{ bit: number; label: string; description?: string }> }[] = [
  {
    label: 'General Server Permissions',
    bits: [
      { bit: Permission.ADMINISTRATOR, label: 'Administrator', description: 'Members with this permission have every permission and bypass channel-specific permissions.' },
      { bit: Permission.MANAGE_SERVER, label: 'Manage Server', description: 'Edit server name, icon, banner, and other settings.' },
      { bit: Permission.MANAGE_CHANNELS, label: 'Manage Channels', description: 'Create, edit, reorder, and delete channels.' },
      { bit: Permission.MANAGE_ROLES, label: 'Manage Roles', description: 'Create, edit, reorder, and delete roles lower than their highest role.' },
      { bit: Permission.MANAGE_EMOJIS, label: 'Manage Emojis & Stickers', description: 'Add, rename, and remove custom emojis and stickers.' },
      { bit: Permission.VIEW_AUDIT_LOG, label: 'View Audit Log' },
      { bit: Permission.VIEW_SERVER_INSIGHTS, label: 'View Server Insights' },
      { bit: Permission.MANAGE_WEBHOOKS, label: 'Manage Webhooks' },
      { bit: Permission.CREATE_INVITE, label: 'Create Invite', description: 'Create invite links for others to join the server.' },
      { bit: Permission.CHANGE_NICKNAME, label: 'Change Nickname' },
      { bit: Permission.MANAGE_NICKNAMES, label: 'Manage Nicknames' },
      { bit: Permission.KICK_MEMBERS, label: 'Kick Members' },
      { bit: Permission.BAN_MEMBERS, label: 'Ban Members' },
      { bit: Permission.MODERATE_MEMBERS, label: 'Moderate Members', description: 'Timeout members to temporarily prevent them from interacting.' },
    ],
  },
  {
    label: 'Text Channel Permissions',
    bits: [
      { bit: Permission.READ_MESSAGES, label: 'View Channels', description: 'Allows members to view channels by default.' },
      { bit: Permission.SEND_MESSAGES, label: 'Send Messages' },
      { bit: Permission.CREATE_POSTS, label: 'Create Posts', description: 'Allows members to create new forum posts.' },
      { bit: Permission.CREATE_THREADS, label: 'Create Threads' },
      { bit: Permission.SEND_MESSAGES_IN_THREADS, label: 'Send Messages in Threads' },
      { bit: Permission.MANAGE_THREADS, label: 'Manage Threads', description: 'Rename, delete, archive/unarchive, and lock threads.' },
      { bit: Permission.MANAGE_MESSAGES, label: 'Manage Messages', description: 'Delete other members\' messages and pin/unpin any message.' },
      { bit: Permission.PIN_MESSAGES, label: 'Pin Messages', description: 'Pin or unpin messages in a channel.' },
      { bit: Permission.EMBED_LINKS, label: 'Embed Links' },
      { bit: Permission.ATTACH_FILES, label: 'Attach Files' },
      { bit: Permission.ADD_REACTIONS, label: 'Add Reactions' },
      { bit: Permission.USE_EXTERNAL_EMOJIS, label: 'Use External Emojis' },
      { bit: Permission.READ_MESSAGE_HISTORY, label: 'Read Message History' },
      { bit: Permission.MENTION_EVERYONE, label: 'Mention @everyone, @here, and All Roles' },
      { bit: Permission.SEND_TTS, label: 'Send Text-to-Speech Messages' },
      { bit: Permission.USE_SLASH_COMMANDS, label: 'Use Application Commands' },
    ],
  },
  {
    label: 'Voice Channel Permissions',
    bits: [
      { bit: Permission.CONNECT, label: 'Connect' },
      { bit: PermissionExt.SPEAK, label: 'Speak' },
    ],
  },
];

/** Permission groups appropriate for channel/category overrides (excludes server-level perms) */
export const CHANNEL_OVERRIDE_GROUPS: typeof PERMISSION_GROUPS = [
  {
    label: 'General Channel Permissions',
    bits: [
      { bit: Permission.READ_MESSAGES, label: 'View Channel', description: 'Allows members to view this channel.' },
      { bit: Permission.CREATE_INVITE, label: 'Create Invite', description: 'Create invite links to this channel.' },
    ],
  },
  {
    label: 'Text Channel Permissions',
    bits: [
      { bit: Permission.SEND_MESSAGES, label: 'Send Messages' },
      { bit: Permission.CREATE_POSTS, label: 'Create Posts', description: 'Allows members to create new forum posts.' },
      { bit: Permission.CREATE_THREADS, label: 'Create Threads' },
      { bit: Permission.SEND_MESSAGES_IN_THREADS, label: 'Send Messages in Threads' },
      { bit: Permission.EMBED_LINKS, label: 'Embed Links' },
      { bit: Permission.ATTACH_FILES, label: 'Attach Files' },
      { bit: Permission.ADD_REACTIONS, label: 'Add Reactions' },
      { bit: Permission.USE_EXTERNAL_EMOJIS, label: 'Use External Emojis' },
      { bit: Permission.READ_MESSAGE_HISTORY, label: 'Read Message History' },
      { bit: Permission.MENTION_EVERYONE, label: 'Mention @everyone, @here, and All Roles' },
      { bit: Permission.SEND_TTS, label: 'Send Text-to-Speech Messages' },
      { bit: Permission.USE_SLASH_COMMANDS, label: 'Use Application Commands' },
    ],
  },
  {
    label: 'Channel Moderation',
    bits: [
      { bit: Permission.MANAGE_MESSAGES, label: 'Manage Messages', description: 'Delete other members\' messages and pin/unpin any message.' },
      { bit: Permission.PIN_MESSAGES, label: 'Pin Messages', description: 'Pin or unpin messages in this channel.' },
      { bit: Permission.MANAGE_THREADS, label: 'Manage Threads', description: 'Rename, delete, archive/unarchive, and lock threads.' },
    ],
  },
  {
    label: 'Voice Channel Permissions',
    bits: [
      { bit: Permission.CONNECT, label: 'Connect' },
      { bit: PermissionExt.SPEAK, label: 'Speak' },
    ],
  },
];

/** Flat array of all bits (for computing ALL_PERMS) */
const ALL_PERMISSION_BITS = [
  ...Object.values(Permission),
  ...Object.values(PermissionExt),
];

export const DEFAULT_PERMISSIONS =
  Permission.READ_MESSAGES |
  Permission.SEND_MESSAGES |
  Permission.CREATE_POSTS |
  Permission.CREATE_THREADS |
  Permission.SEND_MESSAGES_IN_THREADS |
  Permission.EMBED_LINKS |
  Permission.ATTACH_FILES |
  Permission.READ_MESSAGE_HISTORY |
  Permission.ADD_REACTIONS |
  Permission.USE_EXTERNAL_EMOJIS |
  Permission.USE_SLASH_COMMANDS |
  Permission.SEND_TTS |
  Permission.CHANGE_NICKNAME |
  Permission.CREATE_INVITE |
  Permission.CONNECT |
  PermissionExt.SPEAK;

export const ADMIN_PERMISSIONS = ALL_PERMISSION_BITS.reduce((a, b) => (a | b) >>> 0, 0);

export function hasPermission(perms: number, flag: number): boolean {
  return ((perms >>> 0) & (flag >>> 0)) === (flag >>> 0);
}

export function computePermissions(
  memberRoleIds: string[],
  allRoles: Record<string, Role>,
  channelOverrides: PermissionOverride[],
  isOwner: boolean,
  categoryOverrides?: PermissionOverride[]
): number {
  if (isOwner) return ADMIN_PERMISSIONS;

  let perms = 0;
  for (const rid of memberRoleIds) {
    const role = allRoles[rid];
    if (role) perms = (perms | role.permissions) >>> 0;
  }

  // Check admin early – admins bypass overrides
  if (hasPermission(perms, Permission.ADMINISTRATOR)) return ADMIN_PERMISSIONS;

  // Apply category overrides first (channels inherit from categories)
  if (categoryOverrides) {
    for (const ov of categoryOverrides) {
      if (memberRoleIds.includes(ov.roleId)) {
        perms = (perms & ~ov.deny) >>> 0;
        perms = (perms | ov.allow) >>> 0;
      }
    }
  }

  // Apply channel overrides (override category-level)
  for (const ov of channelOverrides) {
    if (memberRoleIds.includes(ov.roleId)) {
      perms = (perms & ~ov.deny) >>> 0;
      perms = (perms | ov.allow) >>> 0;
    }
  }

  return perms;
}
