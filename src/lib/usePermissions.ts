/* ═══════════════════════════════════════════════════════
   usePermissions – React hook for checking current user
   permissions in the active server/channel
   ═══════════════════════════════════════════════════════ */

import { useStore } from '@/store/useStore';
import { computePermissions, hasPermission, Permission, PermissionExt, ADMIN_PERMISSIONS } from './permissions';

/**
 * Returns a set of booleans for common permission checks
 * in the currently active server + optional channel context.
 */
export function usePermissions(channelId?: string | null) {
  const currentUserId = useStore((s) => s.currentUserId);
  const activeServerId = useStore((s) => s.activeServerId);
  const servers = useStore((s) => s.servers);
  const members = useStore((s) => s.members);
  const roles = useStore((s) => s.roles);
  const channels = useStore((s) => s.channels);
  const categories = useStore((s) => s.categories);

  const permissive = {
    perms: 0,
    isOwner: false,
    isAdmin: false,
    canAdministrator: false,
    canManageServer: false,
    canManageChannels: false,
    canManageRoles: false,
    canManageEmojis: false,
    canViewAuditLog: false,
    canManageWebhooks: false,
    canCreateInvite: true,
    canChangeNickname: true,
    canManageNicknames: false,
    canKickMembers: false,
    canBanMembers: false,
    canModerateMembers: false,
    canRead: true,
    canSend: true,
    canCreatePosts: true,
    canCreateThreads: true,
    canSendInThreads: true,
    canManageThreads: false,
    canManageMessages: false,
    canPinMessages: true,
    canEmbedLinks: true,
    canAttach: true,
    canAddReactions: true,
    canUseExternalEmojis: true,
    canReadHistory: true,
    canMentionEveryone: false,
    canSendTTS: false,
    canUseSlashCommands: true,
    canConnect: true,
    canSpeak: true,
  };

  if (!activeServerId) return permissive;

  const server = servers[activeServerId];
  const isOwner = server?.ownerId === currentUserId;
  const memberKey = `${activeServerId}:${currentUserId}`;
  const member = members[memberKey];
  const memberRoleIds = member?.roleIds ?? [];

  const channel = channelId ? channels[channelId] : null;
  const overrides = channel?.permissionOverrides ?? [];
  const category = channel?.categoryId ? categories[channel.categoryId] : null;
  const categoryOverrides = category?.permissionOverrides ?? [];

  const perms = computePermissions(memberRoleIds, roles, overrides, isOwner, categoryOverrides);

  return {
    perms,
    isOwner,
    isAdmin: hasPermission(perms, Permission.ADMINISTRATOR),
    canAdministrator: hasPermission(perms, Permission.ADMINISTRATOR),
    canManageServer: hasPermission(perms, Permission.MANAGE_SERVER),
    canManageChannels: hasPermission(perms, Permission.MANAGE_CHANNELS),
    canManageRoles: hasPermission(perms, Permission.MANAGE_ROLES),
    canManageEmojis: hasPermission(perms, Permission.MANAGE_EMOJIS),
    canViewAuditLog: hasPermission(perms, Permission.VIEW_AUDIT_LOG),
    canManageWebhooks: hasPermission(perms, Permission.MANAGE_WEBHOOKS),
    canCreateInvite: hasPermission(perms, Permission.CREATE_INVITE),
    canChangeNickname: hasPermission(perms, Permission.CHANGE_NICKNAME),
    canManageNicknames: hasPermission(perms, Permission.MANAGE_NICKNAMES),
    canKickMembers: hasPermission(perms, Permission.KICK_MEMBERS),
    canBanMembers: hasPermission(perms, Permission.BAN_MEMBERS),
    canModerateMembers: hasPermission(perms, Permission.MODERATE_MEMBERS),
    canRead: hasPermission(perms, Permission.READ_MESSAGES),
    canSend: hasPermission(perms, Permission.SEND_MESSAGES),
    canCreatePosts: hasPermission(perms, Permission.CREATE_POSTS),
    canCreateThreads: hasPermission(perms, Permission.CREATE_THREADS),
    canSendInThreads: hasPermission(perms, Permission.SEND_MESSAGES_IN_THREADS),
    canManageThreads: hasPermission(perms, Permission.MANAGE_THREADS),
    canManageMessages: hasPermission(perms, Permission.MANAGE_MESSAGES),
    canPinMessages: hasPermission(perms, Permission.PIN_MESSAGES),
    canEmbedLinks: hasPermission(perms, Permission.EMBED_LINKS),
    canAttach: hasPermission(perms, Permission.ATTACH_FILES),
    canAddReactions: hasPermission(perms, Permission.ADD_REACTIONS),
    canUseExternalEmojis: hasPermission(perms, Permission.USE_EXTERNAL_EMOJIS),
    canReadHistory: hasPermission(perms, Permission.READ_MESSAGE_HISTORY),
    canMentionEveryone: hasPermission(perms, Permission.MENTION_EVERYONE),
    canSendTTS: hasPermission(perms, Permission.SEND_TTS),
    canUseSlashCommands: hasPermission(perms, Permission.USE_SLASH_COMMANDS),
    canConnect: hasPermission(perms, Permission.CONNECT),
    canSpeak: hasPermission(perms, PermissionExt.SPEAK),
  };
}
