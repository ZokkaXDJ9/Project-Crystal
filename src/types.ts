/* ═══════════════════════════════════════════════════════
   Project Crystal – Type Definitions
   ═══════════════════════════════════════════════════════ */

export type PresenceStatus = 'online' | 'idle' | 'dnd' | 'offline';
type ChannelType = 'text' | 'voice' | 'forum' | 'announcement';
type MessageType = 'default' | 'system';
export type Density = 'compact' | 'cozy';
export type Theme = 'dark' | 'light';

export interface User {
  id: string;
  username: string;
  displayName: string;
  avatarColor: string;
  avatarUrl?: string;
  bannerUrl?: string;
  status: PresenceStatus;
  customStatus?: string;
  isBot?: boolean;
  bio?: string;
  pronouns?: string;
}

export interface Server {
  id: string;
  name: string;
  icon: string; // emoji or color letter
  ownerId: string;
  categoryIds: string[];
  bannerUrl?: string;
  description?: string;
  maxUploadSize?: number; // in bytes, default unlimited
  emojis?: ServerEmoji[];
  stickerIds?: string[];  // references into stickers store
  rulesChannelId?: string; // designated rules channel
}

export interface ServerEmoji {
  id: string;
  name: string;
  url: string;       // data URL or external URL
  animated?: boolean;
  creatorId?: string;
}

export interface Category {
  id: string;
  serverId: string;
  name: string;
  channelIds: string[];
  collapsed: boolean;
  permissionOverrides: PermissionOverride[];
}

export interface Channel {
  id: string;
  serverId: string;
  categoryId: string;
  name: string;
  type: ChannelType;
  topic?: string;
  permissionOverrides: PermissionOverride[];
  // Forum-specific fields
  availableTags?: ForumTag[];
  defaultForumSort?: 'latest' | 'creation';
}

export interface ForumTag {
  id: string;
  name: string;
  emoji?: string; // optional emoji prefix
}

export interface ForumPost {
  id: string;
  channelId: string;   // the forum channel this post belongs to
  title: string;
  authorId: string;
  createdAt: number;
  lastActivityAt: number;
  pinned: boolean;
  locked: boolean;
  tagIds: string[];
  reactions: Reaction[];
  participantIds: string[]; // users who joined/replied
}

export interface Message {
  id: string;
  channelId: string;
  authorId: string;
  content: string;
  timestamp: number;
  editedAt?: number;
  replyToId?: string;
  pinned: boolean;
  reactions: Reaction[];
  attachments: Attachment[];
  type: MessageType;
  stickerId?: string;
  gifUrl?: string;
}

interface Reaction {
  emoji: string;
  userIds: string[];
}

export interface Attachment {
  name: string;
  url: string;
  type: string;
  size: number;
}

export interface Thread {
  id: string;
  channelId: string;
  parentMessageId: string;
  name: string;
  archived: boolean;
  participantIds: string[]; // users who joined/replied
}

export interface DM {
  id: string;
  type: 'dm' | 'group';
  participantIds: string[];
  name?: string;
  lastMessageAt?: number;
}

export interface Role {
  id: string;
  serverId: string;
  name: string;
  color: string;
  permissions: number;
  position: number;
}

export interface Member {
  id: string;
  serverId: string;
  userId: string;
  roleIds: string[];
  joinedAt: number;
}

export interface PermissionOverride {
  roleId: string;
  allow: number;
  deny: number;
}

export interface Toast {
  id: string;
  message: string;
  type: 'info' | 'success' | 'error' | 'warning';
  duration?: number;
}

export interface FriendRequest {
  id: string;
  fromUserId: string;
  toUserId: string;
  status: 'pending' | 'accepted' | 'declined';
  timestamp: number;
}

export interface Sticker {
  id: string;
  name: string;
  url: string;
  emoji?: string;        // emoji character used for SVG generation
  tags?: string[];
  serverId?: string;     // if set, this sticker belongs to a specific server
  creatorId?: string;
}

export interface CustomTheme {
  /* Core colors */
  brand?: string;
  brandHover?: string;
  bgPrimary?: string;
  bgSecondary?: string;
  bgTertiary?: string;
  bgFloating?: string;
  textPrimary?: string;
  textSecondary?: string;
  textMuted?: string;
  /* Accent */
  accentGreen?: string;
  accentYellow?: string;
  accentRed?: string;
  /* Background gradient (applied behind bg-primary) */
  gradientEnabled?: boolean;
  gradientFrom?: string;
  gradientVia?: string;
  gradientTo?: string;
  gradientAngle?: number; // degrees
  /* Font */
  fontFamily?: string;
}
