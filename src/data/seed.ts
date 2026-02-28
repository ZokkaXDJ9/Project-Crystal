/* ═══════════════════════════════════════════════════════
   Seed Data – initial demo state
   ═══════════════════════════════════════════════════════ */

import type {
  User, Server, Category, Channel, Message, Role,
  Member, DM, Thread, ForumPost
} from '@/types';
import { Permission, DEFAULT_PERMISSIONS, ADMIN_PERMISSIONS } from '@/lib/permissions';

const now = Date.now();
const min = (n: number) => now - n * 60_000;

// ─── Users ────────────────────────────────────────────
const users: Record<string, User> = {
  'user-1': {
    id: 'user-1', username: 'you', displayName: 'You',
    avatarColor: '#5865f2', status: 'online',
  },
  'user-2': {
    id: 'user-2', username: 'alexchen', displayName: 'Alex Chen',
    avatarColor: '#57f287', status: 'online', customStatus: 'Coding all night 🌙',
  },
  'user-3': {
    id: 'user-3', username: 'jordanlee', displayName: 'Jordan Lee',
    avatarColor: '#fee75c', status: 'idle',
  },
  'user-4': {
    id: 'user-4', username: 'samrivers', displayName: 'Sam Rivers',
    avatarColor: '#eb459e', status: 'dnd', customStatus: 'In a meeting',
  },
  'user-5': {
    id: 'user-5', username: 'taylorkim', displayName: 'Taylor Kim',
    avatarColor: '#ed4245', status: 'offline',
  },
  'bot-1': {
    id: 'bot-1', username: 'discobot', displayName: 'DiscoBot',
    avatarColor: '#9b84ec', status: 'online', isBot: true,
  },
};

// ─── Servers ──────────────────────────────────────────
const servers: Record<string, Server> = {
  'server-1': {
    id: 'server-1', name: 'Gaming Hub', icon: '🎮',
    ownerId: 'user-1', categoryIds: ['cat-1', 'cat-2', 'cat-3'],
    description: 'A community for gamers of all kinds!',
    emojis: [
      { id: 'emoji-1', name: 'poggers', url: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36"><text y="32" font-size="32">😮</text></svg>', creatorId: 'user-1' },
      { id: 'emoji-2', name: 'gg', url: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36"><text y="32" font-size="32">🏆</text></svg>', creatorId: 'user-1' },
      { id: 'emoji-3', name: 'sadge', url: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36"><text y="32" font-size="32">😢</text></svg>', creatorId: 'user-2' },
    ],
  },
  'server-2': {
    id: 'server-2', name: 'Dev Team', icon: '💻',
    ownerId: 'user-2', categoryIds: ['cat-4', 'cat-5', 'cat-6'],
    description: 'Ship fast, break things, fix them faster.',
    rulesChannelId: 'ch-8',
    emojis: [
      { id: 'emoji-4', name: 'lgtm', url: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36"><text y="32" font-size="32">👍</text></svg>', creatorId: 'user-2' },
      { id: 'emoji-5', name: 'shipit', url: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36"><text y="32" font-size="32">🚀</text></svg>', creatorId: 'user-2' },
    ],
  },
  'server-3': {
    id: 'server-3', name: 'Music Lounge', icon: '🎵',
    ownerId: 'user-3', categoryIds: ['cat-7', 'cat-8'],
    description: 'Share and discover amazing music together.',
    emojis: [
      { id: 'emoji-6', name: 'vibing', url: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36"><text y="32" font-size="32">🎶</text></svg>', creatorId: 'user-3' },
    ],
  },
};

// ─── Categories ───────────────────────────────────────
const categories: Record<string, Category> = {
  'cat-1': { id: 'cat-1', serverId: 'server-1', name: 'General', channelIds: ['ch-1', 'ch-2', 'ch-3', 'ch-21'], collapsed: false, permissionOverrides: [] },
  'cat-2': { id: 'cat-2', serverId: 'server-1', name: 'Game Channels', channelIds: ['ch-4', 'ch-5', 'ch-22'], collapsed: false, permissionOverrides: [] },
  'cat-3': { id: 'cat-3', serverId: 'server-1', name: 'Voice', channelIds: ['ch-6', 'ch-7'], collapsed: false, permissionOverrides: [] },
  'cat-4': { id: 'cat-4', serverId: 'server-2', name: 'General', channelIds: ['ch-8', 'ch-9', 'ch-10'], collapsed: false, permissionOverrides: [] },
  'cat-5': { id: 'cat-5', serverId: 'server-2', name: 'Projects', channelIds: ['ch-11', 'ch-12', 'ch-13'], collapsed: false, permissionOverrides: [] },
  'cat-6': { id: 'cat-6', serverId: 'server-2', name: 'Voice', channelIds: ['ch-14', 'ch-15'], collapsed: false, permissionOverrides: [] },
  'cat-7': { id: 'cat-7', serverId: 'server-3', name: 'General', channelIds: ['ch-16', 'ch-17'], collapsed: false, permissionOverrides: [] },
  'cat-8': { id: 'cat-8', serverId: 'server-3', name: 'Genres', channelIds: ['ch-18', 'ch-19', 'ch-20'], collapsed: false, permissionOverrides: [] },
};

// ─── Channels ─────────────────────────────────────────
const channels: Record<string, Channel> = {
  // Gaming Hub
  'ch-1': { id: 'ch-1', serverId: 'server-1', categoryId: 'cat-1', name: 'welcome', type: 'text', topic: 'Welcome to Gaming Hub! Say hi 👋', permissionOverrides: [] },
  'ch-2': { id: 'ch-2', serverId: 'server-1', categoryId: 'cat-1', name: 'general', type: 'text', topic: 'General chat for anything', permissionOverrides: [] },
  'ch-3': { id: 'ch-3', serverId: 'server-1', categoryId: 'cat-1', name: 'memes', type: 'text', topic: 'Only the dankest', permissionOverrides: [] },
  'ch-4': { id: 'ch-4', serverId: 'server-1', categoryId: 'cat-2', name: 'minecraft', type: 'text', topic: 'Block game discussion', permissionOverrides: [] },
  'ch-5': { id: 'ch-5', serverId: 'server-1', categoryId: 'cat-2', name: 'valorant', type: 'text', topic: 'Tactical FPS talk', permissionOverrides: [] },
  'ch-6': { id: 'ch-6', serverId: 'server-1', categoryId: 'cat-3', name: 'General Voice', type: 'voice', permissionOverrides: [] },
  'ch-7': { id: 'ch-7', serverId: 'server-1', categoryId: 'cat-3', name: 'Gaming', type: 'voice', permissionOverrides: [] },
  // Gaming Hub – extra channels
  'ch-21': { id: 'ch-21', serverId: 'server-1', categoryId: 'cat-1', name: 'announcements', type: 'announcement', topic: 'Server news and updates 📢', permissionOverrides: [] },
  'ch-22': {
    id: 'ch-22', serverId: 'server-1', categoryId: 'cat-2', name: 'game-discussion', type: 'forum',
    topic: 'Create a post to discuss your favorite games, share tips, or ask for help!',
    permissionOverrides: [],
    availableTags: [
      { id: 'tag-1', name: 'Discussion', emoji: '💬' },
      { id: 'tag-2', name: 'Question', emoji: '❓' },
      { id: 'tag-3', name: 'Guide', emoji: '📖' },
      { id: 'tag-4', name: 'Clip', emoji: '🎬' },
      { id: 'tag-5', name: 'Meme', emoji: '😂' },
    ],
  },
  // Dev Team
  'ch-8':  { id: 'ch-8',  serverId: 'server-2', categoryId: 'cat-4', name: 'announcements', type: 'announcement', topic: 'Important updates', permissionOverrides: [] },
  'ch-9':  { id: 'ch-9',  serverId: 'server-2', categoryId: 'cat-4', name: 'general', type: 'text', topic: 'Dev team general chat', permissionOverrides: [] },
  'ch-10': { id: 'ch-10', serverId: 'server-2', categoryId: 'cat-4', name: 'random', type: 'text', topic: 'Off-topic banter', permissionOverrides: [] },
  'ch-11': { id: 'ch-11', serverId: 'server-2', categoryId: 'cat-5', name: 'frontend', type: 'text', topic: 'React, Vue, Angular...', permissionOverrides: [] },
  'ch-12': { id: 'ch-12', serverId: 'server-2', categoryId: 'cat-5', name: 'backend', type: 'text', topic: 'APIs, databases, infra', permissionOverrides: [] },
  'ch-13': { id: 'ch-13', serverId: 'server-2', categoryId: 'cat-5', name: 'devops', type: 'text', topic: 'CI/CD, Docker, K8s', permissionOverrides: [] },
  'ch-14': { id: 'ch-14', serverId: 'server-2', categoryId: 'cat-6', name: 'Standup', type: 'voice', permissionOverrides: [] },
  'ch-15': { id: 'ch-15', serverId: 'server-2', categoryId: 'cat-6', name: 'Pair Programming', type: 'voice', permissionOverrides: [] },
  // Music Lounge
  'ch-16': { id: 'ch-16', serverId: 'server-3', categoryId: 'cat-7', name: 'chat', type: 'text', topic: 'Music chatter', permissionOverrides: [] },
  'ch-17': { id: 'ch-17', serverId: 'server-3', categoryId: 'cat-7', name: 'recommendations', type: 'text', topic: 'Share your finds', permissionOverrides: [] },
  'ch-18': { id: 'ch-18', serverId: 'server-3', categoryId: 'cat-8', name: 'rock', type: 'text', permissionOverrides: [] },
  'ch-19': { id: 'ch-19', serverId: 'server-3', categoryId: 'cat-8', name: 'electronic', type: 'text', permissionOverrides: [] },
  'ch-20': { id: 'ch-20', serverId: 'server-3', categoryId: 'cat-8', name: 'hip-hop', type: 'text', permissionOverrides: [] },
};

// ─── Roles ────────────────────────────────────────────
const roles: Record<string, Role> = {
  // Gaming Hub
  'role-1-everyone': { id: 'role-1-everyone', serverId: 'server-1', name: '@everyone', color: '#99aab5', permissions: DEFAULT_PERMISSIONS, position: 0 },
  'role-1-admin':    { id: 'role-1-admin',    serverId: 'server-1', name: 'Admin',     color: '#e74c3c', permissions: ADMIN_PERMISSIONS,   position: 3 },
  'role-1-mod':      { id: 'role-1-mod',      serverId: 'server-1', name: 'Moderator', color: '#e67e22', permissions: DEFAULT_PERMISSIONS | Permission.MANAGE_MESSAGES | Permission.MENTION_EVERYONE | Permission.MANAGE_THREADS | Permission.MODERATE_MEMBERS | Permission.KICK_MEMBERS | Permission.PIN_MESSAGES, position: 2 },
  'role-1-member':   { id: 'role-1-member',   serverId: 'server-1', name: 'Member',    color: '#3498db', permissions: DEFAULT_PERMISSIONS, position: 1 },
  // Dev Team
  'role-2-everyone': { id: 'role-2-everyone', serverId: 'server-2', name: '@everyone', color: '#99aab5', permissions: DEFAULT_PERMISSIONS, position: 0 },
  'role-2-admin':    { id: 'role-2-admin',    serverId: 'server-2', name: 'Admin',     color: '#e74c3c', permissions: ADMIN_PERMISSIONS,   position: 3 },
  'role-2-dev':      { id: 'role-2-dev',      serverId: 'server-2', name: 'Developer', color: '#2ecc71', permissions: DEFAULT_PERMISSIONS | Permission.MENTION_EVERYONE | Permission.MANAGE_THREADS | Permission.PIN_MESSAGES, position: 2 },
  'role-2-member':   { id: 'role-2-member',   serverId: 'server-2', name: 'Member',    color: '#3498db', permissions: DEFAULT_PERMISSIONS, position: 1 },
  // Music Lounge
  'role-3-everyone': { id: 'role-3-everyone', serverId: 'server-3', name: '@everyone', color: '#99aab5', permissions: DEFAULT_PERMISSIONS, position: 0 },
  'role-3-admin':    { id: 'role-3-admin',    serverId: 'server-3', name: 'Admin',     color: '#e74c3c', permissions: ADMIN_PERMISSIONS,   position: 2 },
  'role-3-member':   { id: 'role-3-member',   serverId: 'server-3', name: 'Member',    color: '#9b59b6', permissions: DEFAULT_PERMISSIONS, position: 1 },
};

// ─── Members ──────────────────────────────────────────
const members: Record<string, Member> = {
  // Gaming Hub
  'server-1:user-1': { id: 'server-1:user-1', serverId: 'server-1', userId: 'user-1', roleIds: ['role-1-everyone', 'role-1-admin'],  joinedAt: min(10000) },
  'server-1:user-2': { id: 'server-1:user-2', serverId: 'server-1', userId: 'user-2', roleIds: ['role-1-everyone', 'role-1-mod'],    joinedAt: min(9000) },
  'server-1:user-3': { id: 'server-1:user-3', serverId: 'server-1', userId: 'user-3', roleIds: ['role-1-everyone', 'role-1-member'], joinedAt: min(8000) },
  'server-1:user-4': { id: 'server-1:user-4', serverId: 'server-1', userId: 'user-4', roleIds: ['role-1-everyone', 'role-1-member'], joinedAt: min(7000) },
  'server-1:user-5': { id: 'server-1:user-5', serverId: 'server-1', userId: 'user-5', roleIds: ['role-1-everyone', 'role-1-member'], joinedAt: min(1000) },
  'server-1:bot-1':  { id: 'server-1:bot-1',  serverId: 'server-1', userId: 'bot-1',  roleIds: ['role-1-everyone'],                  joinedAt: min(10000) },
  // Dev Team
  'server-2:user-1': { id: 'server-2:user-1', serverId: 'server-2', userId: 'user-1', roleIds: ['role-2-everyone', 'role-2-dev'],    joinedAt: min(9000) },
  'server-2:user-2': { id: 'server-2:user-2', serverId: 'server-2', userId: 'user-2', roleIds: ['role-2-everyone', 'role-2-admin'],  joinedAt: min(10000) },
  'server-2:user-3': { id: 'server-2:user-3', serverId: 'server-2', userId: 'user-3', roleIds: ['role-2-everyone', 'role-2-dev'],    joinedAt: min(8000) },
  'server-2:user-4': { id: 'server-2:user-4', serverId: 'server-2', userId: 'user-4', roleIds: ['role-2-everyone', 'role-2-member'], joinedAt: min(7000) },
  'server-2:bot-1':  { id: 'server-2:bot-1',  serverId: 'server-2', userId: 'bot-1',  roleIds: ['role-2-everyone'],                  joinedAt: min(10000) },
  // Music Lounge
  'server-3:user-1': { id: 'server-3:user-1', serverId: 'server-3', userId: 'user-1', roleIds: ['role-3-everyone', 'role-3-member'], joinedAt: min(5000) },
  'server-3:user-3': { id: 'server-3:user-3', serverId: 'server-3', userId: 'user-3', roleIds: ['role-3-everyone', 'role-3-admin'],  joinedAt: min(10000) },
  'server-3:user-5': { id: 'server-3:user-5', serverId: 'server-3', userId: 'user-5', roleIds: ['role-3-everyone', 'role-3-member'], joinedAt: min(4000) },
  'server-3:bot-1':  { id: 'server-3:bot-1',  serverId: 'server-3', userId: 'bot-1',  roleIds: ['role-3-everyone'],                  joinedAt: min(10000) },
};

// ─── Messages ─────────────────────────────────────────
const messages: Record<string, Message[]> = {
  'ch-2': [
    { id: 'msg-1',  channelId: 'ch-2', authorId: 'bot-1',  content: '👋 Welcome to **Gaming Hub**! Set up your roles and start chatting.', timestamp: min(120), pinned: true, reactions: [{ emoji: '👋', userIds: ['user-1', 'user-2', 'user-3'] }], attachments: [], type: 'system' },
    { id: 'msg-2',  channelId: 'ch-2', authorId: 'user-2', content: 'Hey everyone! Just got here. What games are you all playing?', timestamp: min(100), pinned: false, reactions: [], attachments: [], type: 'default' },
    { id: 'msg-3',  channelId: 'ch-2', authorId: 'user-3', content: 'Mainly **Minecraft** and **Valorant** these days', timestamp: min(95), pinned: false, reactions: [{ emoji: '🎮', userIds: ['user-2'] }], attachments: [], type: 'default' },
    { id: 'msg-4',  channelId: 'ch-2', authorId: 'user-4', content: 'Same here! We should play together sometime', timestamp: min(90), pinned: false, reactions: [], attachments: [], type: 'default' },
    { id: 'msg-5',  channelId: 'ch-2', authorId: 'user-1', content: 'I\'m down for Valorant tonight! Anyone else?', timestamp: min(60), pinned: false, reactions: [{ emoji: '✅', userIds: ['user-2', 'user-3'] }, { emoji: '🔥', userIds: ['user-4'] }], attachments: [], type: 'default' },
    { id: 'msg-6',  channelId: 'ch-2', authorId: 'user-2', content: 'Count me in! What time?', timestamp: min(55), pinned: false, reactions: [], attachments: [], type: 'default', replyToId: 'msg-5' },
    { id: 'msg-7',  channelId: 'ch-2', authorId: 'user-1', content: 'Around 8pm? <@user-3> <@user-4> you in?', timestamp: min(50), pinned: false, reactions: [], attachments: [], type: 'default' },
    { id: 'msg-8',  channelId: 'ch-2', authorId: 'user-3', content: 'Yep, 8pm works for me 👍', timestamp: min(45), pinned: false, reactions: [], attachments: [], type: 'default' },
    { id: 'msg-9',  channelId: 'ch-2', authorId: 'bot-1',  content: '**Game Night** starts in 1 hour! Join the voice channel 🎧', timestamp: min(30), pinned: false, reactions: [{ emoji: '🎉', userIds: ['user-1', 'user-2', 'user-3', 'user-4'] }], attachments: [], type: 'default' },
    { id: 'msg-10', channelId: 'ch-2', authorId: 'user-4', content: 'lol who changed the server icon to a potato 🥔', timestamp: min(15), pinned: false, reactions: [{ emoji: '😂', userIds: ['user-1', 'user-3'] }], attachments: [], type: 'default' },
    { id: 'msg-11', channelId: 'ch-2', authorId: 'user-2', content: 'Check out this clip from yesterday:\n```\nPlayer: *misses easy shot*\nTeammate: "Nice aim"\nPlayer: "Thanks"\n```\n💀', timestamp: min(10), pinned: false, reactions: [{ emoji: '💀', userIds: ['user-1', 'user-3', 'user-4'] }], attachments: [], type: 'default' },
    { id: 'msg-12', channelId: 'ch-2', authorId: 'user-1', content: 'That was literally me last night 😭', timestamp: min(5), editedAt: min(4), pinned: false, reactions: [], attachments: [], type: 'default' },
  ],
  'ch-9': [
    { id: 'msg-20', channelId: 'ch-9', authorId: 'user-2', content: 'Morning team! Daily standup in 10 min', timestamp: min(180), pinned: false, reactions: [{ emoji: '☕', userIds: ['user-1', 'user-3'] }], attachments: [], type: 'default' },
    { id: 'msg-21', channelId: 'ch-9', authorId: 'user-1', content: 'Just pushed the latest changes to the repo 🎉', timestamp: min(150), pinned: false, reactions: [{ emoji: '🎉', userIds: ['user-2', 'user-3'] }], attachments: [], type: 'default' },
    { id: 'msg-22', channelId: 'ch-9', authorId: 'user-3', content: 'Nice work! I\'ll review it after lunch', timestamp: min(140), pinned: false, reactions: [], attachments: [], type: 'default' },
    { id: 'msg-23', channelId: 'ch-9', authorId: 'user-4', content: 'Has anyone tried the new API endpoint?', timestamp: min(120), pinned: false, reactions: [], attachments: [], type: 'default' },
    { id: 'msg-24', channelId: 'ch-9', authorId: 'user-2', content: '<@user-4> yeah I tested it, works great. The response format is:\n```json\n{\n  "status": "ok",\n  "data": { "users": [...] }\n}\n```', timestamp: min(110), pinned: false, reactions: [{ emoji: '👍', userIds: ['user-4'] }], attachments: [], type: 'default' },
    { id: 'msg-25', channelId: 'ch-9', authorId: 'user-1', content: 'The build is failing on main, looking into it now', timestamp: min(60), pinned: false, reactions: [], attachments: [], type: 'default' },
    { id: 'msg-26', channelId: 'ch-9', authorId: 'user-1', content: 'Fixed! Was a TypeScript config issue with the new `strict` flag', timestamp: min(45), pinned: false, reactions: [{ emoji: '🙏', userIds: ['user-2', 'user-3', 'user-4'] }], attachments: [], type: 'default' },
    { id: 'msg-27', channelId: 'ch-9', authorId: 'bot-1',  content: '📊 **Daily Stats**: 12 commits, 3 PRs merged, 0 bugs (allegedly)', timestamp: min(20), pinned: true, reactions: [{ emoji: '😂', userIds: ['user-1'] }], attachments: [], type: 'default' },
  ],
  'ch-16': [
    { id: 'msg-30', channelId: 'ch-16', authorId: 'user-3', content: 'Anyone heard the new Radiohead album?', timestamp: min(200), pinned: false, reactions: [{ emoji: '🎵', userIds: ['user-1'] }], attachments: [], type: 'default' },
    { id: 'msg-31', channelId: 'ch-16', authorId: 'user-5', content: 'Yes! It\'s incredible. *In Rainbows* vibes', timestamp: min(190), pinned: false, reactions: [], attachments: [], type: 'default' },
    { id: 'msg-32', channelId: 'ch-16', authorId: 'user-1', content: 'Adding it to my playlist right now 🎧', timestamp: min(185), pinned: false, reactions: [], attachments: [], type: 'default' },
  ],
};

// ─── Threads ──────────────────────────────────────────
const threads: Record<string, Thread> = {
  'thread-1': { id: 'thread-1', channelId: 'ch-2', parentMessageId: 'msg-5', name: 'Valorant Tonight', archived: false, participantIds: ['user-2', 'user-3', 'user-1'] },
};

// Thread messages
messages['thread-1'] = [
  { id: 'tmsg-1', channelId: 'thread-1', authorId: 'user-2', content: 'I can bring one more if needed', timestamp: min(48), pinned: false, reactions: [], attachments: [], type: 'default' },
  { id: 'tmsg-2', channelId: 'thread-1', authorId: 'user-3', content: 'The more the merrier!', timestamp: min(46), pinned: false, reactions: [{ emoji: '❤️', userIds: ['user-2'] }], attachments: [], type: 'default' },
  { id: 'tmsg-3', channelId: 'thread-1', authorId: 'user-1', content: 'Let\'s do a full 5-stack then', timestamp: min(44), pinned: false, reactions: [], attachments: [], type: 'default' },
];

// ─── Forum Posts ──────────────────────────────────────
const forumPosts: Record<string, ForumPost> = {
  'fp-1': {
    id: 'fp-1', channelId: 'ch-22', title: 'Best Valorant agents for beginners?',
    authorId: 'user-3', createdAt: min(500), lastActivityAt: min(200),
    pinned: true, locked: false, tagIds: ['tag-1', 'tag-2'],
    reactions: [{ emoji: '🔥', userIds: ['user-1', 'user-2'] }],
    participantIds: ['user-3', 'user-2', 'user-1', 'user-4'],
  },
  'fp-2': {
    id: 'fp-2', channelId: 'ch-22', title: 'Minecraft 1.21 - What\'s new?',
    authorId: 'user-2', createdAt: min(400), lastActivityAt: min(150),
    pinned: false, locked: false, tagIds: ['tag-1'],
    reactions: [{ emoji: '⛏️', userIds: ['user-1'] }],
    participantIds: ['user-2', 'user-1', 'user-3'],
  },
  'fp-3': {
    id: 'fp-3', channelId: 'ch-22', title: 'Ultimate guide to CS2 economy',
    authorId: 'user-1', createdAt: min(800), lastActivityAt: min(800),
    pinned: false, locked: true, tagIds: ['tag-3'],
    reactions: [{ emoji: '🧠', userIds: ['user-2', 'user-3'] }],
    participantIds: ['user-1'],
  },
};

// Forum post messages
messages['fp-1'] = [
  { id: 'fmsg-1', channelId: 'fp-1', authorId: 'user-3', content: 'I just started playing Valorant and I\'m overwhelmed by the agent selection. Which agents would you recommend for someone who is new to the game? I have some FPS experience but not much with abilities.', timestamp: min(500), pinned: false, reactions: [], attachments: [], type: 'default' },
  { id: 'fmsg-2', channelId: 'fp-1', authorId: 'user-2', content: 'I\'d recommend **Sage** for support — her heal and wall are very straightforward. For duelists, **Phoenix** is great because his abilities are self-explanatory and forgiving.', timestamp: min(400), pinned: false, reactions: [{ emoji: '👍', userIds: ['user-3'] }], attachments: [], type: 'default' },
  { id: 'fmsg-3', channelId: 'fp-1', authorId: 'user-1', content: '**Brimstone** is my pick for controllers. His smokes are easy to place and his ult is devastating. Way easier than Omen or Viper.', timestamp: min(300), pinned: false, reactions: [{ emoji: '🔥', userIds: ['user-2', 'user-3'] }], attachments: [], type: 'default' },
  { id: 'fmsg-4', channelId: 'fp-1', authorId: 'user-4', content: 'Also **Killjoy** for sentinels. Her turret gives you info while you focus on aiming.', timestamp: min(200), pinned: false, reactions: [], attachments: [], type: 'default' },
];

messages['fp-2'] = [
  { id: 'fmsg-5', channelId: 'fp-2', authorId: 'user-2', content: 'The new Minecraft update is incredible! Here\'s what caught my eye:\n- New mobs\n- Trial chambers\n- Wind charges\nAnyone else excited about these changes?', timestamp: min(400), pinned: false, reactions: [{ emoji: '⛏️', userIds: ['user-1'] }], attachments: [], type: 'default' },
  { id: 'fmsg-6', channelId: 'fp-2', authorId: 'user-1', content: 'The trial chambers are so much fun! Great loot too.', timestamp: min(300), pinned: false, reactions: [], attachments: [], type: 'default' },
  { id: 'fmsg-7', channelId: 'fp-2', authorId: 'user-3', content: 'Wind charges are game-changing for PvP. The knockback is insane.', timestamp: min(150), pinned: false, reactions: [{ emoji: '💨', userIds: ['user-2'] }], attachments: [], type: 'default' },
];

messages['fp-3'] = [
  { id: 'fmsg-8', channelId: 'fp-3', authorId: 'user-1', content: '# CS2 Economy Guide\n\nUnderstanding the economy is crucial for winning rounds. Here are the key rules:\n\n## Buy Rounds\n- Full buy: $4,100+ for rifles, armor, utility\n- Always buy as a team\n\n## Eco Rounds\n- Save money for future rounds\n- Only buy pistol + utility at most\n\n## Force Buy\n- When you need to win this round\n- Partial buy with SMGs + armor\n\n**Golden rule**: Never buy alone. If your team ecos, you eco too.', timestamp: min(800), pinned: false, reactions: [{ emoji: '🧠', userIds: ['user-2', 'user-3'] }], attachments: [], type: 'default' },
];

// ─── DMs ──────────────────────────────────────────────
const dms: Record<string, DM> = {
  'dm-1': { id: 'dm-1', type: 'dm', participantIds: ['user-1', 'user-2'], lastMessageAt: min(30) },
  'dm-2': { id: 'dm-2', type: 'group', participantIds: ['user-1', 'user-3', 'user-4'], name: 'Project Alpha', lastMessageAt: min(60) },
};

messages['dm-1'] = [
  { id: 'dmsg-1', channelId: 'dm-1', authorId: 'user-2', content: 'Hey, can you review my PR?', timestamp: min(35), pinned: false, reactions: [], attachments: [], type: 'default' },
  { id: 'dmsg-2', channelId: 'dm-1', authorId: 'user-1', content: 'Sure! I\'ll look at it now', timestamp: min(30), pinned: false, reactions: [{ emoji: '🙌', userIds: ['user-2'] }], attachments: [], type: 'default' },
];

messages['dm-2'] = [
  { id: 'dmsg-3', channelId: 'dm-2', authorId: 'user-3', content: 'Team check-in: how\'s everyone doing on their tasks?', timestamp: min(65), pinned: false, reactions: [], attachments: [], type: 'default' },
  { id: 'dmsg-4', channelId: 'dm-2', authorId: 'user-4', content: 'Almost done with the designs, should have them by EOD', timestamp: min(62), pinned: false, reactions: [], attachments: [], type: 'default' },
  { id: 'dmsg-5', channelId: 'dm-2', authorId: 'user-1', content: 'Frontend is 80% done. Need the API specs from <@user-4>', timestamp: min(60), pinned: false, reactions: [], attachments: [], type: 'default' },
];

// ─── Voice States ─────────────────────────────────────
const voiceParticipants: Record<string, string[]> = {
  'ch-6': ['user-3'],
};

// ─── Read timestamps ──────────────────────────────────
const lastReadTimestamps: Record<string, number> = {
  'ch-2': min(15),
  'ch-9': min(50),
};

interface SeedData {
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
  forumPosts: Record<string, ForumPost>;
  voiceParticipants: Record<string, string[]>;
  lastReadTimestamps: Record<string, number>;
}

export function getSeedData(): SeedData {
  return {
    currentUserId: 'user-1',
    users,
    servers,
    categories,
    channels,
    messages,
    roles,
    members,
    threads,
    dms,
    forumPosts,
    voiceParticipants,
    lastReadTimestamps,
  };
}
