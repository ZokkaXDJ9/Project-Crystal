/* ═══════════════════════════════════════════════════════
   Zustand Store – all app state + actions
   ═══════════════════════════════════════════════════════ */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  User, Server, Category, Channel, Message, Role,
  Member, Thread, DM, Toast, Theme, Density,
  Attachment, PermissionOverride, FriendRequest, CustomTheme, Sticker, ForumPost, ForumTag,
} from '@/types';
import { getSeedData } from '@/data/seed';
import { eventBus } from '@/lib/eventBus';
import { generateId } from '@/lib/utils';
import { Permission, PermissionExt, DEFAULT_PERMISSIONS, ADMIN_PERMISSIONS } from '@/lib/permissions';

export interface ServerInvite {
  id: string;
  serverId: string;
  creatorId: string;
  code: string;
  createdAt: number;
  maxUses?: number;
  uses: number;
}

// ─── State Shape ──────────────────────────────────────
interface StoreState {
  // Data
  currentUserId: string;
  users: Record<string, User>;
  servers: Record<string, Server>;
  categories: Record<string, Category>;
  channels: Record<string, Channel>;
  messages: Record<string, Message[]>;
  roles: Record<string, Role>;
  members: Record<string, Member>;
  threads: Record<string, Thread>;
  dms: Record<string, DM>;
  closedDmIds: string[];  // DMs hidden from sidebar (messages preserved)
  stickers: Sticker[];
  forumPosts: Record<string, ForumPost>; // keyed by post id

  // Invites
  invites: ServerInvite[];

  // Social
  friends: string[];           // userId pairs that are friends
  friendRequests: FriendRequest[];
  blockedUsers: string[];      // userIds blocked by current user
  ignoredUsers: string[];      // userIds ignored by current user
  userNotes: Record<string, string>; // userId -> note text

  // UI
  activeView: 'server' | 'dm';
  activeServerId: string | null;
  activeChannelId: string | null;
  activeThreadId: string | null;
  activeDmId: string | null;
  activeForumPostId: string | null;
  sidePanel: { type: 'thread' | 'forumPost'; id: string } | null;
  showMemberList: boolean;
  showSearch: boolean;
  showServerSettings: boolean;
  showUserSettings: boolean;
  showCommandPalette: boolean;
  editingRoleId: string | null;
  replyingToId: string | null;
  editingMessageId: string | null;

  // Pending thread (created on first message)
  pendingThread: { channelId: string; messageId: string; name: string } | null;

  // Theme
  theme: Theme;
  density: Density;
  chatFontSize: number; // 12-24px
  customTheme: CustomTheme;

  // Realtime
  typingUsers: Record<string, string[]>;
  voiceParticipants: Record<string, string[]>;
  currentVoiceChannelId: string | null;
  currentMuted: boolean;
  currentDeafened: boolean;

  // Read state
  lastReadTimestamps: Record<string, number>;

  // Bot
  botActive: boolean;

  // Toasts
  toasts: Toast[];

  // ─── Actions ──────────────────────────────────────

  // Navigation
  setActiveServer: (id: string) => void;
  setActiveChannel: (id: string) => void;
  setActiveThread: (id: string | null) => void;
  setActiveDm: (id: string) => void;
  goToDmView: () => void;
  openOrCreateDm: (userId: string) => void;
  openSidePanel: (type: 'thread' | 'forumPost', id: string) => void;
  closeSidePanel: () => void;

  // Messages
  sendMessage: (channelId: string, content: string, authorId?: string, replyToId?: string, attachments?: Attachment[], extra?: { stickerId?: string; gifUrl?: string }) => void;
  editMessage: (channelId: string, messageId: string, content: string) => void;
  deleteMessage: (channelId: string, messageId: string) => void;
  addReaction: (channelId: string, messageId: string, emoji: string, userId?: string) => void;
  removeReaction: (channelId: string, messageId: string, emoji: string, userId?: string) => void;
  togglePin: (channelId: string, messageId: string) => void;

  // Reply / Edit context
  setReplyingTo: (messageId: string | null) => void;
  setEditingMessage: (messageId: string | null) => void;

  // Servers
  createServer: (name: string, icon: string) => void;
  updateServer: (serverId: string, updates: Partial<Pick<Server, 'name' | 'icon' | 'bannerUrl' | 'description'>>) => void;
  deleteServer: (serverId: string) => void;
  addServerEmoji: (serverId: string, name: string, url: string, animated?: boolean) => void;
  removeServerEmoji: (serverId: string, emojiId: string) => void;
  addServerSticker: (serverId: string, name: string, emoji: string, tags?: string[]) => void;
  removeServerSticker: (serverId: string, stickerId: string) => void;

  // Channels
  createChannel: (serverId: string, categoryId: string, name: string, type: Channel['type']) => void;
  deleteChannel: (channelId: string) => void;
  renameChannel: (channelId: string, name: string) => void;
  updateChannelTopic: (channelId: string, topic: string) => void;

  // Forum posts
  createForumPost: (channelId: string, title: string, content: string, tagIds?: string[]) => void;
  deleteForumPost: (postId: string) => void;
  toggleForumPostPin: (postId: string) => void;
  toggleForumPostLock: (postId: string) => void;
  setActiveForumPost: (postId: string | null) => void;
  addForumPostReaction: (postId: string, emoji: string) => void;
  removeForumPostReaction: (postId: string, emoji: string) => void;
  joinForumPost: (postId: string) => void;
  leaveForumPost: (postId: string) => void;
  updateForumPostTags: (postId: string, tagIds: string[]) => void;
  addForumTag: (channelId: string, tag: ForumTag) => void;
  removeForumTag: (channelId: string, tagId: string) => void;

  // Server settings extras
  setRulesChannel: (serverId: string, channelId: string | null) => void;

  // Categories
  toggleCategory: (categoryId: string) => void;
  createCategory: (serverId: string, name: string) => void;
  deleteCategory: (categoryId: string) => void;
  renameCategory: (categoryId: string, name: string) => void;

  // Roles
  createRole: (serverId: string, name: string, color: string) => void;
  updateRole: (roleId: string, updates: Partial<Pick<Role, 'name' | 'color' | 'permissions'>>) => void;
  deleteRole: (roleId: string) => void;
  assignRole: (serverId: string, userId: string, roleId: string) => void;
  removeRole: (serverId: string, userId: string, roleId: string) => void;

  // Channel permissions
  setChannelOverride: (channelId: string, override: PermissionOverride) => void;
  removeChannelOverride: (channelId: string, roleId: string) => void;
  setCategoryOverride: (categoryId: string, override: PermissionOverride) => void;
  removeCategoryOverride: (categoryId: string, roleId: string) => void;

  // Reorder
  reorderChannels: (categoryId: string, channelIds: string[]) => void;
  reorderCategories: (serverId: string, categoryIds: string[]) => void;
  moveChannelToCategory: (channelId: string, fromCategoryId: string, toCategoryId: string, newIndex: number) => void;
  reorderRoles: (serverId: string, roleIds: string[]) => void;

  // Emoji / Sticker editing
  renameServerEmoji: (serverId: string, emojiId: string, newName: string) => void;
  updateStickerImage: (stickerId: string, url: string) => void;

  // Invites
  createInvite: (serverId: string, maxUses?: number) => ServerInvite;
  deleteInvite: (inviteId: string) => void;
  useInvite: (code: string) => boolean;

  // Member management
  addMemberToServer: (serverId: string, userId: string) => void;
  removeMemberFromServer: (serverId: string, userId: string) => void;

  // Threads
  createThread: (channelId: string, messageId: string, name: string) => void;
  openThreadPreview: (channelId: string, messageId: string, name: string) => void;
  cancelPendingThread: () => void;
  joinThread: (threadId: string) => void;
  leaveThread: (threadId: string) => void;

  // Voice
  joinVoice: (channelId: string) => void;
  leaveVoice: () => void;
  toggleMute: () => void;
  toggleDeafen: () => void;

  // Presence / typing
  setTyping: (channelId: string, userId: string, typing: boolean) => void;
  setPresence: (userId: string, status: User['status']) => void;
  setMyStatus: (status: User['status']) => void;
  updateProfile: (updates: Partial<Pick<User, 'displayName' | 'avatarColor' | 'customStatus' | 'avatarUrl' | 'bannerUrl'>>) => void;

  // Read state
  markChannelRead: (channelId: string) => void;
  getUnreadCount: (channelId: string) => number;
  getMentionCount: (channelId: string) => number;

  // Theme
  setTheme: (t: Theme) => void;
  setDensity: (d: Density) => void;
  setChatFontSize: (size: number) => void;
  setCustomTheme: (patch: Partial<CustomTheme>) => void;
  resetCustomTheme: () => void;

  // Toasts
  addToast: (t: Omit<Toast, 'id'>) => void;
  removeToast: (id: string) => void;

  // UI toggles
  toggleMemberList: () => void;
  toggleSearch: () => void;
  toggleServerSettings: () => void;
  toggleUserSettings: () => void;
  toggleCommandPalette: () => void;
  setEditingRole: (roleId: string | null) => void;

  // Bot
  toggleBotActivity: () => void;

  // Reset
  resetData: () => void;

  // Social
  sendFriendRequest: (toUserId: string) => void;
  acceptFriendRequest: (requestId: string) => void;
  declineFriendRequest: (requestId: string) => void;
  removeFriend: (userId: string) => void;
  blockUser: (userId: string) => void;
  unblockUser: (userId: string) => void;
  ignoreUser: (userId: string) => void;
  unignoreUser: (userId: string) => void;
  setUserNote: (userId: string, note: string) => void;
  isFriend: (userId: string) => boolean;
  getFriendRequestStatus: (userId: string) => 'none' | 'sent' | 'received' | 'friends';

  // Pending mention (for inserting @user into composer)
  pendingMention: string | null;
  setPendingMention: (mention: string | null) => void;

  // Group DM management
  createGroupDm: (userIds: string[], name?: string) => string;
  leaveGroupDm: (dmId: string) => void;
  closeDm: (dmId: string) => void;

  // Search
  searchMessages: (query: string, filters?: { serverId?: string; channelId?: string; authorId?: string }) => Message[];
}

const seed = getSeedData();

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      // ─── Initial Data ───────────────────────────────
      ...seed,
      closedDmIds: [],
      pendingMention: null,

      // ─── UI Defaults ────────────────────────────────
      activeView: 'server' as const,
      activeServerId: 'server-1',
      activeChannelId: 'ch-2',
      activeThreadId: null,
      activeDmId: null,
      activeForumPostId: null,
      sidePanel: null,
      showMemberList: true,
      showSearch: false,
      showServerSettings: false,
      showUserSettings: false,
      showCommandPalette: false,
      editingRoleId: null,
      replyingToId: null,
      editingMessageId: null,
      pendingThread: null,
      theme: 'dark' as Theme,
      density: 'cozy' as Density,
      chatFontSize: 16,
      customTheme: {} as CustomTheme,
      stickers: [
        { id: 'sticker-wave', name: 'Wave', url: '', tags: ['hi', 'hello', 'wave'] },
        { id: 'sticker-heart', name: 'Heart', url: '', tags: ['love', 'heart'] },
        { id: 'sticker-laugh', name: 'Laughing', url: '', tags: ['lol', 'laugh', 'funny'] },
        { id: 'sticker-cry', name: 'Crying', url: '', tags: ['sad', 'cry'] },
        { id: 'sticker-fire', name: 'Fire', url: '', tags: ['fire', 'lit', 'hot'] },
        { id: 'sticker-cool', name: 'Cool', url: '', tags: ['cool', 'sunglasses'] },
        { id: 'sticker-party', name: 'Party', url: '', tags: ['party', 'celebrate'] },
        { id: 'sticker-thumbsup', name: 'Thumbs Up', url: '', tags: ['ok', 'yes', 'good'] },
        { id: 'sticker-think', name: 'Thinking', url: '', tags: ['think', 'hmm'] },
        { id: 'sticker-gg', name: 'GG', url: '', tags: ['gg', 'game', 'win'] },
        { id: 'sticker-sleep', name: 'Sleeping', url: '', tags: ['sleep', 'tired', 'zzz'] },
        { id: 'sticker-sparkle', name: 'Sparkles', url: '', tags: ['sparkle', 'magic', 'new'] },
      ] as Sticker[],
      forumPosts: {} as Record<string, ForumPost>,
      invites: [] as ServerInvite[],
      typingUsers: {} as Record<string, string[]>,
      currentVoiceChannelId: null,
      currentMuted: false,
      currentDeafened: false,
      botActive: true,
      toasts: [] as Toast[],

      // ─── Social Defaults ────────────────────────────
      friends: [] as string[],
      friendRequests: [] as FriendRequest[],
      blockedUsers: [] as string[],
      ignoredUsers: [] as string[],
      userNotes: {} as Record<string, string>,

      // ─── Navigation ─────────────────────────────────
      setActiveServer: (id) => {
        const state = get();
        const server = state.servers[id];
        if (!server) return;
        // Find first text channel
        let firstChannel: string | null = null;
        for (const catId of server.categoryIds) {
          const cat = state.categories[catId];
          if (cat) {
            for (const chId of cat.channelIds) {
              const ch = state.channels[chId];
              if (ch && ch.type === 'text') {
                firstChannel = chId;
                break;
              }
            }
          }
          if (firstChannel) break;
        }
        // Mark current channel as read
        if (state.activeChannelId) {
          get().markChannelRead(state.activeChannelId);
        }
        set({
          activeView: 'server',
          activeServerId: id,
          activeChannelId: firstChannel,
          activeThreadId: null,
          activeDmId: null,
        });
      },

      setActiveChannel: (id) => {
        const state = get();
        if (state.activeChannelId) {
          get().markChannelRead(state.activeChannelId);
        }
        // Also switch to the correct server if the channel belongs to one
        const ch = state.channels[id];
        if (ch && ch.serverId) {
          set({
            activeView: 'server',
            activeServerId: ch.serverId,
            activeChannelId: id,
            activeThreadId: null,
            activeForumPostId: null,
            activeDmId: null,
            replyingToId: null,
            editingMessageId: null,
            sidePanel: null,
          });
        } else {
          set({ activeChannelId: id, activeThreadId: null, activeForumPostId: null, replyingToId: null, editingMessageId: null, sidePanel: null });
        }
      },

      setActiveThread: (id) => set({ activeThreadId: id, sidePanel: null }),

      setActiveDm: (id) => {
        set({
          activeView: 'dm',
          activeDmId: id,
          activeServerId: null,
          activeChannelId: null,
          activeThreadId: null,
        });
      },

      goToDmView: () => {
        const state = get();
        if (state.activeChannelId) get().markChannelRead(state.activeChannelId);
        set({
          activeView: 'dm',
          activeServerId: null,
          activeChannelId: null,
          activeThreadId: null,
        });
      },

      openOrCreateDm: (userId) => {
        const state = get();
        const currentUserId = state.currentUserId;
        if (userId === currentUserId) return;

        // Find existing DM with this user
        const existingDm = Object.values(state.dms).find(
          (dm) => dm.type === 'dm' && dm.participantIds.includes(userId) && dm.participantIds.includes(currentUserId)
        );

        if (existingDm) {
          set({
            activeView: 'dm',
            activeDmId: existingDm.id,
            activeServerId: null,
            activeChannelId: null,
            activeThreadId: null,
            closedDmIds: state.closedDmIds.filter((id) => id !== existingDm.id),
          });
        } else {
          // Create a new DM
          const newId = generateId();
          set({
            dms: {
              ...state.dms,
              [newId]: {
                id: newId,
                type: 'dm',
                participantIds: [currentUserId, userId],
                lastMessageAt: Date.now(),
              },
            },
            messages: { ...state.messages, [newId]: [] },
            activeView: 'dm',
            activeDmId: newId,
            activeServerId: null,
            activeChannelId: null,
            activeThreadId: null,
          });
        }
      },

      openSidePanel: (type, id) => set({ sidePanel: { type, id }, activeForumPostId: null, activeThreadId: null }),
      closeSidePanel: () => set({ sidePanel: null }),

      setPendingMention: (mention) => set({ pendingMention: mention }),

      createGroupDm: (userIds, name) => {
        const state = get();
        const allIds = [state.currentUserId, ...userIds.filter((id) => id !== state.currentUserId)];
        const newId = generateId();
        set({
          dms: {
            ...state.dms,
            [newId]: {
              id: newId,
              type: 'group',
              participantIds: allIds,
              name: name || undefined,
              lastMessageAt: Date.now(),
            },
          },
          messages: { ...state.messages, [newId]: [] },
          activeView: 'dm',
          activeDmId: newId,
          activeServerId: null,
          activeChannelId: null,
          activeThreadId: null,
        });
        return newId;
      },

      leaveGroupDm: (dmId) => {
        const state = get();
        const dm = state.dms[dmId];
        if (!dm || dm.type !== 'group') return;
        const newParticipants = dm.participantIds.filter((id) => id !== state.currentUserId);
        if (newParticipants.length < 2) {
          // Delete the group DM entirely
          const { [dmId]: _, ...rest } = state.dms;
          set({ dms: rest, ...(state.activeDmId === dmId ? { activeDmId: null } : {}) });
        } else {
          set({
            dms: { ...state.dms, [dmId]: { ...dm, participantIds: newParticipants } },
            ...(state.activeDmId === dmId ? { activeDmId: null } : {}),
          });
        }
      },

      closeDm: (dmId) => {
        const state = get();
        set({
          closedDmIds: [...state.closedDmIds, dmId],
          ...(state.activeDmId === dmId ? { activeDmId: null } : {}),
        });
      },

      // ─── Messages ───────────────────────────────────
      sendMessage: (channelId, content, authorId, replyToId, attachments, extra) => {
        const state = get();
        const msg: Message = {
          id: generateId(),
          channelId,
          authorId: authorId ?? state.currentUserId,
          content,
          timestamp: Date.now(),
          pinned: false,
          reactions: [],
          attachments: attachments ?? [],
          type: 'default',
          replyToId: replyToId ?? state.replyingToId ?? undefined,
          stickerId: extra?.stickerId,
          gifUrl: extra?.gifUrl,
        };
        set((s) => ({
          messages: {
            ...s.messages,
            [channelId]: [...(s.messages[channelId] ?? []), msg],
          },
          replyingToId: authorId ? s.replyingToId : null,
        }));
        eventBus.emit('message:create', msg);

        // Update DM lastMessageAt
        const dm = Object.values(state.dms).find((d) => d.id === channelId);
        if (dm) {
          set((s) => ({
            dms: { ...s.dms, [dm.id]: { ...dm, lastMessageAt: Date.now() } },
          }));
        }

        // Auto-join thread/forum-post when sending a message
        const senderId = authorId ?? state.currentUserId;

        // Collect @mentioned user ids from content
        const mentionedIds: string[] = [];
        const mentionRegex = /<@([\w-]+)>/g;
        let match: RegExpExecArray | null;
        while ((match = mentionRegex.exec(content)) !== null) {
          if (state.users[match[1]]) mentionedIds.push(match[1]);
        }

        const thread = state.threads[channelId];
        if (thread) {
          const currentParticipants = thread.participantIds ?? [];
          const toAdd = [senderId, ...mentionedIds].filter((id) => !currentParticipants.includes(id));
          if (toAdd.length > 0) {
            set((s) => {
              const t = s.threads[channelId];
              if (!t) return s;
              const existing = t.participantIds ?? [];
              const newIds = toAdd.filter((id) => !existing.includes(id));
              return newIds.length ? { threads: { ...s.threads, [channelId]: { ...t, participantIds: [...existing, ...newIds] } } } : s;
            });
          }
        }
        const fp = state.forumPosts[channelId];
        if (fp) {
          const currentParticipants = fp.participantIds ?? [];
          const toAdd = [senderId, ...mentionedIds].filter((id) => !currentParticipants.includes(id));
          if (toAdd.length > 0) {
            set((s) => {
              const p = s.forumPosts[channelId];
              if (!p) return s;
              const existing = p.participantIds ?? [];
              const newIds = toAdd.filter((id) => !existing.includes(id));
              return newIds.length ? { forumPosts: { ...s.forumPosts, [channelId]: { ...p, participantIds: [...existing, ...newIds] } } } : s;
            });
          }
        }
        // Update forum post lastActivityAt
        if (fp) {
          set((s) => {
            const p = s.forumPosts[channelId];
            if (!p) return s;
            return { forumPosts: { ...s.forumPosts, [channelId]: { ...p, lastActivityAt: Date.now() } } };
          });
        }
      },

      editMessage: (channelId, messageId, content) => {
        set((s) => ({
          messages: {
            ...s.messages,
            [channelId]: (s.messages[channelId] ?? []).map((m) =>
              m.id === messageId ? { ...m, content, editedAt: Date.now() } : m
            ),
          },
          editingMessageId: null,
        }));
        eventBus.emit('message:update', { channelId, messageId, content });
      },

      deleteMessage: (channelId, messageId) => {
        set((s) => ({
          messages: {
            ...s.messages,
            [channelId]: (s.messages[channelId] ?? []).filter((m) => m.id !== messageId),
          },
        }));
        eventBus.emit('message:delete', { channelId, messageId });
      },

      addReaction: (channelId, messageId, emoji, userId) => {
        const uid = userId ?? get().currentUserId;
        set((s) => ({
          messages: {
            ...s.messages,
            [channelId]: (s.messages[channelId] ?? []).map((m) => {
              if (m.id !== messageId) return m;
              const existing = m.reactions.find((r) => r.emoji === emoji);
              if (existing) {
                if (existing.userIds.includes(uid)) return m;
                return {
                  ...m,
                  reactions: m.reactions.map((r) =>
                    r.emoji === emoji ? { ...r, userIds: [...r.userIds, uid] } : r
                  ),
                };
              }
              return { ...m, reactions: [...m.reactions, { emoji, userIds: [uid] }] };
            }),
          },
        }));
        eventBus.emit('reaction:add', { channelId, messageId, emoji, userId: uid });
      },

      removeReaction: (channelId, messageId, emoji, userId) => {
        const uid = userId ?? get().currentUserId;
        set((s) => ({
          messages: {
            ...s.messages,
            [channelId]: (s.messages[channelId] ?? []).map((m) => {
              if (m.id !== messageId) return m;
              return {
                ...m,
                reactions: m.reactions
                  .map((r) =>
                    r.emoji === emoji ? { ...r, userIds: r.userIds.filter((u) => u !== uid) } : r
                  )
                  .filter((r) => r.userIds.length > 0),
              };
            }),
          },
        }));
        eventBus.emit('reaction:remove', { channelId, messageId, emoji, userId: uid });
      },

      togglePin: (channelId, messageId) => {
        set((s) => ({
          messages: {
            ...s.messages,
            [channelId]: (s.messages[channelId] ?? []).map((m) =>
              m.id === messageId ? { ...m, pinned: !m.pinned } : m
            ),
          },
        }));
      },

      setReplyingTo: (id) => set({ replyingToId: id, editingMessageId: null }),
      setEditingMessage: (id) => set({ editingMessageId: id, replyingToId: null }),

      // ─── Servers ────────────────────────────────────
      createServer: (name, icon) => {
        const id = 'server-' + generateId();
        const catId = 'cat-' + generateId();
        const chId = 'ch-' + generateId();
        const everyoneRoleId = 'role-' + generateId();
        const adminRoleId = 'role-' + generateId();
        const modRoleId = 'role-' + generateId();
        const state = get();
        const newServer: Server = { id, name, icon, ownerId: state.currentUserId, categoryIds: [catId] };
        const newCat: Category = { id: catId, serverId: id, name: 'General', channelIds: [chId], collapsed: false, permissionOverrides: [] };
        const newChannel: Channel = { id: chId, serverId: id, categoryId: catId, name: 'general', type: 'text', permissionOverrides: [] };

        // @everyone — standard default permissions
        const everyoneRole: Role = { id: everyoneRoleId, serverId: id, name: '@everyone', color: '#99aab5', permissions: DEFAULT_PERMISSIONS, position: 0 };
        // Moderator — defaults + manage messages + mention everyone + manage threads + moderate members
        const modRole: Role = { id: modRoleId, serverId: id, name: 'Moderator', color: '#2ecc71', permissions: DEFAULT_PERMISSIONS | Permission.MANAGE_MESSAGES | Permission.MENTION_EVERYONE | Permission.MANAGE_THREADS | Permission.MODERATE_MEMBERS | Permission.KICK_MEMBERS | Permission.PIN_MESSAGES, position: 1 };
        // Admin — all permissions
        const adminRole: Role = { id: adminRoleId, serverId: id, name: 'Admin', color: '#e74c3c', permissions: ADMIN_PERMISSIONS, position: 2 };

        const memberId = `${id}:${state.currentUserId}`;
        const newMember: Member = { id: memberId, serverId: id, userId: state.currentUserId, roleIds: [everyoneRoleId, adminRoleId], joinedAt: Date.now() };

        set((s) => ({
          servers: { ...s.servers, [id]: newServer },
          categories: { ...s.categories, [catId]: newCat },
          channels: { ...s.channels, [chId]: newChannel },
          roles: { ...s.roles, [everyoneRoleId]: everyoneRole, [adminRoleId]: adminRole, [modRoleId]: modRole },
          members: { ...s.members, [memberId]: newMember },
          messages: { ...s.messages, [chId]: [] },
        }));
        get().setActiveServer(id);
      },

      updateServer: (serverId, updates) => {
        set((s) => {
          const server = s.servers[serverId];
          if (!server) return s;
          return { servers: { ...s.servers, [serverId]: { ...server, ...updates } } };
        });
      },

      deleteServer: (serverId) => {
        const state = get();
        const server = state.servers[serverId];
        if (!server) return;

        // Collect all category IDs, channel IDs, role IDs, member IDs to remove
        const catIds = server.categoryIds;
        const chIds: string[] = [];
        for (const catId of catIds) {
          const cat = state.categories[catId];
          if (cat) chIds.push(...cat.channelIds);
        }

        set((s) => {
          const newServers = { ...s.servers };
          delete newServers[serverId];

          const newCategories = { ...s.categories };
          for (const catId of catIds) delete newCategories[catId];

          const newChannels = { ...s.channels };
          const newMessages = { ...s.messages };
          for (const chId of chIds) {
            delete newChannels[chId];
            delete newMessages[chId];
          }

          // Remove roles that belong to this server
          const newRoles = { ...s.roles };
          for (const [id, role] of Object.entries(newRoles)) {
            if (role.serverId === serverId) delete newRoles[id];
          }

          // Remove members that belong to this server
          const newMembers = { ...s.members };
          for (const [id, member] of Object.entries(newMembers)) {
            if (member.serverId === serverId) delete newMembers[id];
          }

          // Remove threads from deleted channels
          const newThreads = { ...s.threads };
          for (const [id, thread] of Object.entries(newThreads)) {
            if (chIds.includes(thread.channelId)) {
              delete newThreads[id];
              delete newMessages[id]; // thread messages
            }
          }

          return {
            servers: newServers,
            categories: newCategories,
            channels: newChannels,
            messages: newMessages,
            roles: newRoles,
            members: newMembers,
            threads: newThreads,
            activeServerId: s.activeServerId === serverId ? null : s.activeServerId,
            activeChannelId: chIds.includes(s.activeChannelId ?? '') ? null : s.activeChannelId,
            activeView: s.activeServerId === serverId ? 'dm' as const : s.activeView,
          };
        });
      },

      addServerEmoji: (serverId, name, url, animated) => {
        const state = get();
        const server = state.servers[serverId];
        if (!server) return;
        const emoji: import('@/types').ServerEmoji = {
          id: 'emoji-' + generateId(),
          name,
          url,
          animated,
          creatorId: state.currentUserId,
        };
        const existing = server.emojis ?? [];
        set((s) => ({
          servers: { ...s.servers, [serverId]: { ...server, emojis: [...existing, emoji] } },
        }));
      },

      removeServerEmoji: (serverId, emojiId) => {
        set((s) => {
          const server = s.servers[serverId];
          if (!server) return s;
          return {
            servers: { ...s.servers, [serverId]: { ...server, emojis: (server.emojis ?? []).filter((e) => e.id !== emojiId) } },
          };
        });
      },

      addServerSticker: (serverId, name, emoji, tags) => {
        const state = get();
        const server = state.servers[serverId];
        if (!server) return;
        const stickerId = 'sticker-' + generateId();
        const newSticker: Sticker = {
          id: stickerId,
          name,
          url: '',            // generated at render time via getStickerImageUrl
          emoji,              // emoji character for SVG generation
          tags: tags ?? [],
          serverId,
          creatorId: state.currentUserId,
        };
        // Store sticker globally and reference from server
        set((s) => ({
          stickers: [...s.stickers, newSticker],
          servers: {
            ...s.servers,
            [serverId]: { ...server, stickerIds: [...(server.stickerIds ?? []), stickerId] },
          },
        }));
      },

      removeServerSticker: (serverId, stickerId) => {
        set((s) => {
          const server = s.servers[serverId];
          if (!server) return s;
          return {
            stickers: s.stickers.filter((st) => st.id !== stickerId),
            servers: {
              ...s.servers,
              [serverId]: { ...server, stickerIds: (server.stickerIds ?? []).filter((id) => id !== stickerId) },
            },
          };
        });
      },

      // ─── Channels ───────────────────────────────────
      createChannel: (serverId, categoryId, name, type) => {
        const id = 'ch-' + generateId();
        const ch: Channel = { id, serverId, categoryId, name: name.toLowerCase().replace(/\s+/g, '-'), type, permissionOverrides: [] };
        set((s) => {
          const cat = s.categories[categoryId];
          if (!cat) return s;
          return {
            channels: { ...s.channels, [id]: ch },
            categories: {
              ...s.categories,
              [categoryId]: { ...cat, channelIds: [...cat.channelIds, id] },
            },
            messages: { ...s.messages, [id]: [] },
          };
        });
      },

      deleteChannel: (channelId) => {
        const ch = get().channels[channelId];
        if (!ch) return;
        set((s) => {
          const { [channelId]: _, ...restChannels } = s.channels;
          const { [channelId]: __, ...restMessages } = s.messages;
          const cat = s.categories[ch.categoryId];
          return {
            channels: restChannels,
            messages: restMessages,
            categories: cat
              ? { ...s.categories, [ch.categoryId]: { ...cat, channelIds: cat.channelIds.filter((c) => c !== channelId) } }
              : s.categories,
            activeChannelId: s.activeChannelId === channelId ? null : s.activeChannelId,
          };
        });
      },

      renameChannel: (channelId, name) => {
        set((s) => {
          const ch = s.channels[channelId];
          if (!ch) return s;
          return { channels: { ...s.channels, [channelId]: { ...ch, name: name.toLowerCase().replace(/\s+/g, '-') } } };
        });
      },

      updateChannelTopic: (channelId, topic) => {
        set((s) => {
          const ch = s.channels[channelId];
          if (!ch) return s;
          return { channels: { ...s.channels, [channelId]: { ...ch, topic } } };
        });
      },

      // ─── Forum Posts ────────────────────────────────
      createForumPost: (channelId, title, content, tagIds) => {
        const postId = 'fp-' + generateId();
        const state = get();
        const now = Date.now();
        const post: ForumPost = {
          id: postId,
          channelId,
          title,
          authorId: state.currentUserId,
          createdAt: now,
          lastActivityAt: now,
          pinned: false,
          locked: false,
          tagIds: tagIds ?? [],
          reactions: [],
          participantIds: [state.currentUserId],
        };
        // Create an initial message for the post (the post body)
        const msgId = 'msg-' + generateId();
        const msg: Message = {
          id: msgId,
          channelId: postId, // messages for a forum post are keyed by postId
          authorId: state.currentUserId,
          content,
          timestamp: now,
          pinned: false,
          reactions: [],
          attachments: [],
          type: 'default',
        };
        set((s) => ({
          forumPosts: { ...s.forumPosts, [postId]: post },
          messages: { ...s.messages, [postId]: [msg] },
          activeForumPostId: postId,
        }));
      },

      deleteForumPost: (postId) => {
        set((s) => {
          const { [postId]: _, ...restPosts } = s.forumPosts;
          const { [postId]: __, ...restMessages } = s.messages;
          return {
            forumPosts: restPosts,
            messages: restMessages,
            activeForumPostId: s.activeForumPostId === postId ? null : s.activeForumPostId,
          };
        });
      },

      toggleForumPostPin: (postId) => {
        set((s) => {
          const post = s.forumPosts[postId];
          if (!post) return s;
          return { forumPosts: { ...s.forumPosts, [postId]: { ...post, pinned: !post.pinned } } };
        });
      },

      toggleForumPostLock: (postId) => {
        set((s) => {
          const post = s.forumPosts[postId];
          if (!post) return s;
          return { forumPosts: { ...s.forumPosts, [postId]: { ...post, locked: !post.locked } } };
        });
      },

      setActiveForumPost: (postId) => set({ activeForumPostId: postId, sidePanel: null }),

      addForumPostReaction: (postId, emoji) => {
        set((s) => {
          const post = s.forumPosts[postId];
          if (!post) return s;
          const reactions = post.reactions || [];
          const existing = reactions.find((r) => r.emoji === emoji);
          let newReactions: typeof reactions;
          if (existing) {
            if (existing.userIds.includes(s.currentUserId)) return s; // already reacted
            newReactions = reactions.map((r) =>
              r.emoji === emoji ? { ...r, userIds: [...r.userIds, s.currentUserId] } : r
            );
          } else {
            newReactions = [...reactions, { emoji, userIds: [s.currentUserId] }];
          }
          return { forumPosts: { ...s.forumPosts, [postId]: { ...post, reactions: newReactions } } };
        });
      },

      removeForumPostReaction: (postId, emoji) => {
        set((s) => {
          const post = s.forumPosts[postId];
          if (!post) return s;
          const reactions = (post.reactions || [])
            .map((r) => r.emoji === emoji ? { ...r, userIds: r.userIds.filter((u) => u !== s.currentUserId) } : r)
            .filter((r) => r.userIds.length > 0);
          return { forumPosts: { ...s.forumPosts, [postId]: { ...post, reactions } } };
        });
      },

      joinForumPost: (postId) => {
        set((s) => {
          const post = s.forumPosts[postId];
          if (!post) return s;
          const participants = post.participantIds ?? [];
          if (participants.includes(s.currentUserId)) return s;
          return { forumPosts: { ...s.forumPosts, [postId]: { ...post, participantIds: [...participants, s.currentUserId] } } };
        });
      },

      leaveForumPost: (postId) => {
        set((s) => {
          const post = s.forumPosts[postId];
          if (!post) return s;
          const participants = post.participantIds ?? [];
          return { forumPosts: { ...s.forumPosts, [postId]: { ...post, participantIds: participants.filter((u) => u !== s.currentUserId) } } };
        });
      },

      updateForumPostTags: (postId, tagIds) => {
        set((s) => {
          const post = s.forumPosts[postId];
          if (!post) return s;
          return { forumPosts: { ...s.forumPosts, [postId]: { ...post, tagIds } } };
        });
      },

      addForumTag: (channelId, tag) => {
        set((s) => {
          const ch = s.channels[channelId];
          if (!ch) return s;
          return {
            channels: { ...s.channels, [channelId]: { ...ch, availableTags: [...(ch.availableTags ?? []), tag] } },
          };
        });
      },

      removeForumTag: (channelId, tagId) => {
        set((s) => {
          const ch = s.channels[channelId];
          if (!ch) return s;
          return {
            channels: { ...s.channels, [channelId]: { ...ch, availableTags: (ch.availableTags ?? []).filter((t) => t.id !== tagId) } },
          };
        });
      },

      // ─── Server Settings Extras ─────────────────────
      setRulesChannel: (serverId, channelId) => {
        set((s) => {
          const server = s.servers[serverId];
          if (!server) return s;
          return { servers: { ...s.servers, [serverId]: { ...server, rulesChannelId: channelId ?? undefined } } };
        });
      },

      // ─── Categories ─────────────────────────────────
      toggleCategory: (categoryId) => {
        set((s) => {
          const cat = s.categories[categoryId];
          if (!cat) return s;
          return {
            categories: { ...s.categories, [categoryId]: { ...cat, collapsed: !cat.collapsed } },
          };
        });
      },

      createCategory: (serverId, name) => {
        const id = 'cat-' + generateId();
        const cat: Category = { id, serverId, name, channelIds: [], collapsed: false, permissionOverrides: [] };
        set((s) => {
          const server = s.servers[serverId];
          if (!server) return s;
          return {
            categories: { ...s.categories, [id]: cat },
            servers: { ...s.servers, [serverId]: { ...server, categoryIds: [...server.categoryIds, id] } },
          };
        });
      },

      deleteCategory: (categoryId) => {
        const state = get();
        const cat = state.categories[categoryId];
        if (!cat) return;
        // Delete all channels in the category
        const chIds = cat.channelIds;
        set((s) => {
          const newCategories = { ...s.categories };
          delete newCategories[categoryId];

          const newChannels = { ...s.channels };
          const newMessages = { ...s.messages };
          for (const chId of chIds) {
            delete newChannels[chId];
            delete newMessages[chId];
          }

          // Remove from server
          const server = s.servers[cat.serverId];
          const newServers = server
            ? { ...s.servers, [cat.serverId]: { ...server, categoryIds: server.categoryIds.filter((c) => c !== categoryId) } }
            : s.servers;

          return {
            categories: newCategories,
            channels: newChannels,
            messages: newMessages,
            servers: newServers,
            activeChannelId: chIds.includes(s.activeChannelId ?? '') ? null : s.activeChannelId,
          };
        });
      },

      renameCategory: (categoryId, name) => {
        set((s) => {
          const cat = s.categories[categoryId];
          if (!cat) return s;
          return { categories: { ...s.categories, [categoryId]: { ...cat, name } } };
        });
      },

      // ─── Roles ──────────────────────────────────────
      createRole: (serverId, name, color) => {
        const id = 'role-' + generateId();
        const maxPos = Math.max(0, ...Object.values(get().roles).filter((r) => r.serverId === serverId).map((r) => r.position));
        const role: Role = { id, serverId, name, color, permissions: Permission.READ_MESSAGES | Permission.SEND_MESSAGES, position: maxPos + 1 };
        set((s) => ({ roles: { ...s.roles, [id]: role } }));
      },

      updateRole: (roleId, updates) => {
        set((s) => {
          const role = s.roles[roleId];
          if (!role) return s;
          return { roles: { ...s.roles, [roleId]: { ...role, ...updates } } };
        });
      },

      deleteRole: (roleId) => {
        set((s) => {
          const { [roleId]: _, ...rest } = s.roles;
          // Remove from members
          const newMembers = { ...s.members };
          for (const key of Object.keys(newMembers)) {
            if (newMembers[key].roleIds.includes(roleId)) {
              newMembers[key] = { ...newMembers[key], roleIds: newMembers[key].roleIds.filter((r) => r !== roleId) };
            }
          }
          return { roles: rest, members: newMembers };
        });
      },

      assignRole: (serverId, userId, roleId) => {
        const key = `${serverId}:${userId}`;
        set((s) => {
          const member = s.members[key];
          if (!member || member.roleIds.includes(roleId)) return s;
          return { members: { ...s.members, [key]: { ...member, roleIds: [...member.roleIds, roleId] } } };
        });
      },

      removeRole: (serverId, userId, roleId) => {
        const key = `${serverId}:${userId}`;
        set((s) => {
          const member = s.members[key];
          if (!member) return s;
          return { members: { ...s.members, [key]: { ...member, roleIds: member.roleIds.filter((r) => r !== roleId) } } };
        });
      },

      setChannelOverride: (channelId, override) => {
        set((s) => {
          const ch = s.channels[channelId];
          if (!ch) return s;
          const existing = ch.permissionOverrides.findIndex((o) => o.roleId === override.roleId);
          const newOverrides = [...ch.permissionOverrides];
          if (existing >= 0) newOverrides[existing] = override;
          else newOverrides.push(override);
          return { channels: { ...s.channels, [channelId]: { ...ch, permissionOverrides: newOverrides } } };
        });
      },

      removeChannelOverride: (channelId, roleId) => {
        set((s) => {
          const ch = s.channels[channelId];
          if (!ch) return s;
          return { channels: { ...s.channels, [channelId]: { ...ch, permissionOverrides: ch.permissionOverrides.filter((o) => o.roleId !== roleId) } } };
        });
      },

      setCategoryOverride: (categoryId, override) => {
        set((s) => {
          const cat = s.categories[categoryId];
          if (!cat) return s;
          const overrides = cat.permissionOverrides ?? [];
          const existing = overrides.findIndex((o) => o.roleId === override.roleId);
          const newOverrides = [...overrides];
          if (existing >= 0) newOverrides[existing] = override;
          else newOverrides.push(override);
          return { categories: { ...s.categories, [categoryId]: { ...cat, permissionOverrides: newOverrides } } };
        });
      },

      removeCategoryOverride: (categoryId, roleId) => {
        set((s) => {
          const cat = s.categories[categoryId];
          if (!cat) return s;
          const overrides = cat.permissionOverrides ?? [];
          return { categories: { ...s.categories, [categoryId]: { ...cat, permissionOverrides: overrides.filter((o) => o.roleId !== roleId) } } };
        });
      },

      // ─── Reorder ────────────────────────────────────
      reorderChannels: (categoryId, channelIds) => {
        set((s) => {
          const cat = s.categories[categoryId];
          if (!cat) return s;
          return { categories: { ...s.categories, [categoryId]: { ...cat, channelIds } } };
        });
      },

      reorderCategories: (serverId, categoryIds) => {
        set((s) => {
          const server = s.servers[serverId];
          if (!server) return s;
          return { servers: { ...s.servers, [serverId]: { ...server, categoryIds } } };
        });
      },

      moveChannelToCategory: (channelId, fromCategoryId, toCategoryId, newIndex) => {
        set((s) => {
          const fromCat = s.categories[fromCategoryId];
          const toCat = s.categories[toCategoryId];
          const ch = s.channels[channelId];
          if (!fromCat || !toCat || !ch) return s;
          const fromIds = fromCat.channelIds.filter((id) => id !== channelId);
          const toIds = fromCategoryId === toCategoryId ? fromIds : [...toCat.channelIds];
          toIds.splice(newIndex, 0, channelId);
          return {
            categories: {
              ...s.categories,
              [fromCategoryId]: { ...fromCat, channelIds: fromIds },
              ...(fromCategoryId !== toCategoryId ? { [toCategoryId]: { ...toCat, channelIds: toIds } } : { [fromCategoryId]: { ...fromCat, channelIds: toIds } }),
            },
            channels: { ...s.channels, [channelId]: { ...ch, categoryId: toCategoryId } },
          };
        });
      },

      reorderRoles: (serverId, roleIds) => {
        set((s) => {
          const newRoles = { ...s.roles };
          // roleIds are in order from highest position to lowest
          const total = roleIds.length;
          roleIds.forEach((id, i) => {
            if (newRoles[id] && newRoles[id].serverId === serverId) {
              newRoles[id] = { ...newRoles[id], position: total - 1 - i };
            }
          });
          return { roles: newRoles };
        });
      },

      // ─── Emoji / Sticker editing ───────────────────
      renameServerEmoji: (serverId, emojiId, newName) => {
        set((s) => {
          const server = s.servers[serverId];
          if (!server) return s;
          const emojis = (server.emojis ?? []).map((e) =>
            e.id === emojiId ? { ...e, name: newName.replace(/[^a-zA-Z0-9_]/g, '_') } : e
          );
          return { servers: { ...s.servers, [serverId]: { ...server, emojis } } };
        });
      },

      updateStickerImage: (stickerId, url) => {
        set((s) => ({
          stickers: s.stickers.map((st) => st.id === stickerId ? { ...st, url } : st),
        }));
      },

      // ─── Invites ────────────────────────────────────
      createInvite: (serverId, maxUses) => {
        const state = get();
        const code = generateId().slice(0, 8);
        const invite: ServerInvite = {
          id: 'inv-' + generateId(),
          serverId,
          creatorId: state.currentUserId,
          code,
          createdAt: Date.now(),
          maxUses,
          uses: 0,
        };
        set((s) => ({ invites: [...s.invites, invite] }));
        return invite;
      },

      deleteInvite: (inviteId) => {
        set((s) => ({ invites: s.invites.filter((inv) => inv.id !== inviteId) }));
      },

      useInvite: (code) => {
        const state = get();
        const invite = state.invites.find((inv) => inv.code === code);
        if (!invite) return false;
        if (invite.maxUses && invite.uses >= invite.maxUses) return false;
        // Check if already a member
        const memberKey = `${invite.serverId}:${state.currentUserId}`;
        if (state.members[memberKey]) return false;
        // Find @everyone role
        const everyoneRole = Object.values(state.roles).find((r) => r.serverId === invite.serverId && r.name === '@everyone');
        const roleIds = everyoneRole ? [everyoneRole.id] : [];
        const newMember: Member = { id: memberKey, serverId: invite.serverId, userId: state.currentUserId, roleIds, joinedAt: Date.now() };
        set((s) => ({
          members: { ...s.members, [memberKey]: newMember },
          invites: s.invites.map((inv) => inv.id === invite.id ? { ...inv, uses: inv.uses + 1 } : inv),
        }));
        get().setActiveServer(invite.serverId);
        return true;
      },

      // ─── Member management ──────────────────────────
      addMemberToServer: (serverId, userId) => {
        const state = get();
        const memberKey = `${serverId}:${userId}`;
        if (state.members[memberKey]) return;
        const everyoneRole = Object.values(state.roles).find((r) => r.serverId === serverId && r.name === '@everyone');
        const roleIds = everyoneRole ? [everyoneRole.id] : [];
        const newMember: Member = { id: memberKey, serverId, userId, roleIds, joinedAt: Date.now() };
        set((s) => ({ members: { ...s.members, [memberKey]: newMember } }));
      },

      removeMemberFromServer: (serverId, userId) => {
        const memberKey = `${serverId}:${userId}`;
        set((s) => {
          const { [memberKey]: _, ...rest } = s.members;
          return { members: rest };
        });
      },

      // ─── Threads ────────────────────────────────────
      createThread: (channelId, messageId, name) => {
        const id = 'thread-' + generateId();
        const state = get();
        const thread: Thread = { id, channelId, parentMessageId: messageId, name, archived: false, participantIds: [state.currentUserId] };
        set((s) => ({
          threads: { ...s.threads, [id]: thread },
          messages: { ...s.messages, [id]: [] },
          activeThreadId: id,
          pendingThread: null,
        }));
      },

      openThreadPreview: (channelId, messageId, name) => {
        // Don't create the thread yet — just show the panel in preview mode
        set({ pendingThread: { channelId, messageId, name }, activeThreadId: null });
      },

      cancelPendingThread: () => {
        set({ pendingThread: null });
      },

      joinThread: (threadId) => {
        set((s) => {
          const thread = s.threads[threadId];
          if (!thread || thread.participantIds.includes(s.currentUserId)) return s;
          return { threads: { ...s.threads, [threadId]: { ...thread, participantIds: [...thread.participantIds, s.currentUserId] } } };
        });
      },

      leaveThread: (threadId) => {
        set((s) => {
          const thread = s.threads[threadId];
          if (!thread) return s;
          return { threads: { ...s.threads, [threadId]: { ...thread, participantIds: thread.participantIds.filter((u) => u !== s.currentUserId) } } };
        });
      },

      // ─── Voice ──────────────────────────────────────
      joinVoice: (channelId) => {
        const state = get();
        // Leave current voice first
        if (state.currentVoiceChannelId) {
          get().leaveVoice();
        }
        set((s) => ({
          currentVoiceChannelId: channelId,
          currentMuted: false,
          currentDeafened: false,
          voiceParticipants: {
            ...s.voiceParticipants,
            [channelId]: [...(s.voiceParticipants[channelId] ?? []).filter((u) => u !== s.currentUserId), s.currentUserId],
          },
        }));
        eventBus.emit('voice:join', { channelId, userId: state.currentUserId });
      },

      leaveVoice: () => {
        const state = get();
        if (!state.currentVoiceChannelId) return;
        const chId = state.currentVoiceChannelId;
        set((s) => ({
          currentVoiceChannelId: null,
          voiceParticipants: {
            ...s.voiceParticipants,
            [chId]: (s.voiceParticipants[chId] ?? []).filter((u) => u !== s.currentUserId),
          },
        }));
        eventBus.emit('voice:leave', { channelId: chId, userId: state.currentUserId });
      },

      toggleMute: () => set((s) => {
        return { currentMuted: !s.currentMuted };
      }),
      toggleDeafen: () => set((s) => {
        return { currentDeafened: !s.currentDeafened };
      }),

      // ─── Presence / Typing ──────────────────────────
      setTyping: (channelId, userId, typing) => {
        set((s) => {
          const current = s.typingUsers[channelId] ?? [];
          const next = typing
            ? current.includes(userId) ? current : [...current, userId]
            : current.filter((u) => u !== userId);
          return { typingUsers: { ...s.typingUsers, [channelId]: next } };
        });
        eventBus.emit('typing:' + (typing ? 'start' : 'stop'), { channelId, userId });
      },

      setPresence: (userId, status) => {
        set((s) => {
          const user = s.users[userId];
          if (!user) return s;
          return { users: { ...s.users, [userId]: { ...user, status } } };
        });
        eventBus.emit('presence:update', { userId, status });
      },

      setMyStatus: (status) => {
        const uid = get().currentUserId;
        set((s) => {
          const user = s.users[uid];
          if (!user) return s;
          return { users: { ...s.users, [uid]: { ...user, status } } };
        });
      },

      updateProfile: (updates) => {
        const uid = get().currentUserId;
        set((s) => {
          const user = s.users[uid];
          if (!user) return s;
          return { users: { ...s.users, [uid]: { ...user, ...updates } } };
        });
      },

      // ─── Read State ─────────────────────────────────
      markChannelRead: (channelId) => {
        set((s) => ({
          lastReadTimestamps: { ...s.lastReadTimestamps, [channelId]: Date.now() },
        }));
      },

      getUnreadCount: (channelId) => {
        const s = get();
        const lastRead = s.lastReadTimestamps[channelId] ?? 0;
        return (s.messages[channelId] ?? []).filter(
          (m) => m.timestamp > lastRead && m.authorId !== s.currentUserId
        ).length;
      },

      getMentionCount: (channelId) => {
        const s = get();
        const lastRead = s.lastReadTimestamps[channelId] ?? 0;
        const uid = s.currentUserId;
        // Find user's role IDs in the active server
        const serverId = s.channels[channelId]?.serverId;
        const memberKey = serverId ? `${serverId}:${uid}` : '';
        const myRoleIds = s.members[memberKey]?.roleIds ?? [];
        return (s.messages[channelId] ?? []).filter((m) => {
          if (m.timestamp <= lastRead || m.authorId === uid) return false;
          const c = m.content;
          // @everyone or @here
          if (c.includes('@everyone') || c.includes('@here')) return true;
          // Direct user mention
          if (c.includes(`<@${uid}>`)) return true;
          // Role mentions
          for (const roleId of myRoleIds) {
            if (c.includes(`<@&${roleId}>`)) return true;
          }
          return false;
        }).length;
      },

      // ─── Theme ──────────────────────────────────────
      setTheme: (t) => set({ theme: t }),
      setDensity: (d) => set({ density: d }),
      setChatFontSize: (size) => set({ chatFontSize: Math.max(12, Math.min(24, size)) }),
      setCustomTheme: (patch) =>
        set((s) => ({ customTheme: { ...s.customTheme, ...patch } })),
      resetCustomTheme: () => set({ customTheme: {} as CustomTheme }),

      // ─── Toasts ─────────────────────────────────────
      addToast: (t) => {
        const toast: Toast = { ...t, id: generateId() };
        set((s) => ({ toasts: [...s.toasts, toast] }));
        setTimeout(() => get().removeToast(toast.id), t.duration ?? 4000);
      },
      removeToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

      // ─── UI Toggles ────────────────────────────────
      toggleMemberList: () => set((s) => ({ showMemberList: !s.showMemberList })),
      toggleSearch: () => set((s) => ({ showSearch: !s.showSearch })),
      toggleServerSettings: () => set((s) => ({ showServerSettings: !s.showServerSettings, editingRoleId: null })),
      toggleUserSettings: () => set((s) => ({ showUserSettings: !s.showUserSettings })),
      toggleCommandPalette: () => set((s) => ({ showCommandPalette: !s.showCommandPalette })),
      setEditingRole: (roleId) => set({ editingRoleId: roleId }),

      // ─── Bot ────────────────────────────────────────
      toggleBotActivity: () => set((s) => ({ botActive: !s.botActive })),

      // ─── Reset ──────────────────────────────────────
      resetData: () => {
        localStorage.removeItem('crystal-store');
        const fresh = getSeedData();
        set({
          ...fresh,
          activeServerId: 'server-1',
          activeChannelId: 'ch-2',
          activeView: 'server',
          activeThreadId: null,
          activeDmId: null,
          pendingThread: null,
          typingUsers: {},
          toasts: [],
          currentVoiceChannelId: null,
          currentMuted: false,
          currentDeafened: false,
          friends: [],
          friendRequests: [],
          blockedUsers: [],
          ignoredUsers: [],
          userNotes: {},
          customTheme: {} as CustomTheme,
        });
        get().addToast({ message: 'Demo data reset!', type: 'success' });
      },

      // ─── Social ─────────────────────────────────────
      sendFriendRequest: (toUserId) => {
        const state = get();
        if (toUserId === state.currentUserId) return;
        // Check if already friends
        if (state.friends.includes(toUserId)) return;
        // Check if request already exists
        const existing = state.friendRequests.find(
          (r) => r.status === 'pending' &&
            ((r.fromUserId === state.currentUserId && r.toUserId === toUserId) ||
             (r.fromUserId === toUserId && r.toUserId === state.currentUserId))
        );
        if (existing) return;
        const req: FriendRequest = {
          id: generateId(),
          fromUserId: state.currentUserId,
          toUserId,
          status: 'pending',
          timestamp: Date.now(),
        };
        set({ friendRequests: [...state.friendRequests, req] });
        get().addToast({ message: `Friend request sent to ${state.users[toUserId]?.displayName ?? toUserId}`, type: 'success' });
      },

      acceptFriendRequest: (requestId) => {
        const state = get();
        const req = state.friendRequests.find((r) => r.id === requestId);
        if (!req || req.status !== 'pending') return;
        const otherUserId = req.fromUserId === state.currentUserId ? req.toUserId : req.fromUserId;
        set({
          friendRequests: state.friendRequests.map((r) => r.id === requestId ? { ...r, status: 'accepted' as const } : r),
          friends: [...state.friends, otherUserId],
        });
        get().addToast({ message: `You are now friends with ${state.users[otherUserId]?.displayName ?? otherUserId}!`, type: 'success' });
      },

      declineFriendRequest: (requestId) => {
        const state = get();
        set({
          friendRequests: state.friendRequests.map((r) => r.id === requestId ? { ...r, status: 'declined' as const } : r),
        });
      },

      removeFriend: (userId) => {
        const state = get();
        set({ friends: state.friends.filter((id) => id !== userId) });
        get().addToast({ message: `Removed ${state.users[userId]?.displayName ?? userId} from friends`, type: 'info' });
      },

      blockUser: (userId) => {
        const state = get();
        if (state.blockedUsers.includes(userId)) return;
        set({
          blockedUsers: [...state.blockedUsers, userId],
          friends: state.friends.filter((id) => id !== userId), // un-friend on block
        });
        get().addToast({ message: `Blocked ${state.users[userId]?.displayName ?? userId}`, type: 'info' });
      },

      unblockUser: (userId) => {
        const state = get();
        set({ blockedUsers: state.blockedUsers.filter((id) => id !== userId) });
        get().addToast({ message: `Unblocked ${state.users[userId]?.displayName ?? userId}`, type: 'info' });
      },

      ignoreUser: (userId) => {
        const state = get();
        if (state.ignoredUsers.includes(userId)) return;
        set({ ignoredUsers: [...state.ignoredUsers, userId] });
        get().addToast({ message: `Ignored ${state.users[userId]?.displayName ?? userId}`, type: 'info' });
      },

      unignoreUser: (userId) => {
        const state = get();
        set({ ignoredUsers: state.ignoredUsers.filter((id) => id !== userId) });
        get().addToast({ message: `Unignored ${state.users[userId]?.displayName ?? userId}`, type: 'info' });
      },

      setUserNote: (userId, note) => {
        const state = get();
        set({ userNotes: { ...state.userNotes, [userId]: note } });
      },

      isFriend: (userId) => {
        return get().friends.includes(userId);
      },

      getFriendRequestStatus: (userId) => {
        const state = get();
        if (state.friends.includes(userId)) return 'friends';
        const pending = state.friendRequests.find(
          (r) => r.status === 'pending' &&
            ((r.fromUserId === state.currentUserId && r.toUserId === userId) ||
             (r.fromUserId === userId && r.toUserId === state.currentUserId))
        );
        if (!pending) return 'none';
        return pending.fromUserId === state.currentUserId ? 'sent' : 'received';
      },

      // ─── Search ─────────────────────────────────────
      searchMessages: (query, filters) => {
        const s = get();
        const q = query.toLowerCase();
        const results: Message[] = [];
        for (const [chId, msgs] of Object.entries(s.messages)) {
          for (const msg of msgs) {
            if (!msg.content.toLowerCase().includes(q)) continue;
            if (filters?.channelId && chId !== filters.channelId) continue;
            if (filters?.authorId && msg.authorId !== filters.authorId) continue;
            if (filters?.serverId) {
              const ch = s.channels[chId];
              if (!ch || ch.serverId !== filters.serverId) continue;
            }
            results.push(msg);
          }
        }
        return results.sort((a, b) => b.timestamp - a.timestamp);
      },
    }),
    {
      name: 'crystal-store',
      version: 2,
      partialize: (state) => ({
        currentUserId: state.currentUserId,
        users: state.users,
        servers: state.servers,
        categories: state.categories,
        channels: state.channels,
        messages: state.messages,
        roles: state.roles,
        members: state.members,
        threads: state.threads,
        stickers: state.stickers,
        forumPosts: state.forumPosts,
        dms: state.dms,
        voiceParticipants: state.voiceParticipants,
        lastReadTimestamps: state.lastReadTimestamps,
        theme: state.theme,
        density: state.density,
        chatFontSize: state.chatFontSize,
        botActive: state.botActive,
        activeServerId: state.activeServerId,
        activeChannelId: state.activeChannelId,
        activeView: state.activeView,
        activeDmId: state.activeDmId,
        friends: state.friends,
        friendRequests: state.friendRequests,
        blockedUsers: state.blockedUsers,
        ignoredUsers: state.ignoredUsers,
        userNotes: state.userNotes,
      }),
    }
  )
);
