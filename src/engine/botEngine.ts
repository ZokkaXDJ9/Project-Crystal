/* ═══════════════════════════════════════════════════════
   Bot Engine – simulates other users' activity
   ═══════════════════════════════════════════════════════ */

import { useStore } from '@/store/useStore';
import { randomChoice } from '@/lib/utils';

const BOT_USERS = ['user-2', 'user-3', 'user-4', 'bot-1'];

const BOT_MESSAGES = [
  'Anyone up for a game?',
  'Just found a cool new library! 🚀',
  'brb, grabbing coffee ☕',
  'That\'s what I was thinking too',
  'Has anyone tried the new update?',
  'lol 😂',
  '**Important**: meeting moved to 3pm',
  'Nice work on that feature!',
  'I\'ll review the PR after lunch',
  'The deployment looks good 👍',
  'We should refactor that module',
  'Who else is running into this bug?',
  'New playlist dropped: https://example.com/playlist',
  'GG everyone! 🎮',
  '@everyone standup in 5 min',
  'Does anyone have the Figma link?',
  'Just merged the PR, thanks for the review!',
  'This meme is *too* accurate 💀',
  'Working on the `auth` module today',
  'Ship it! 🚢',
];

const PRESENCE_CYCLE: Array<'online' | 'idle' | 'dnd'> = ['online', 'idle', 'online', 'dnd', 'online'];

let messageInterval: ReturnType<typeof setInterval> | null = null;
let typingInterval: ReturnType<typeof setInterval> | null = null;
let presenceInterval: ReturnType<typeof setInterval> | null = null;
let typingTimeouts: Record<string, ReturnType<typeof setTimeout>> = {};

function getRandomTextChannel(): string | null {
  const state = useStore.getState();
  const textChannels = Object.values(state.channels).filter((c) => c.type === 'text');
  if (textChannels.length === 0) return null;
  return randomChoice(textChannels).id;
}

export function startBotEngine(): void {
  stopBotEngine();

  // Post a message every 15-30 seconds
  messageInterval = setInterval(() => {
    if (!useStore.getState().botActive) return;
    const channelId = getRandomTextChannel();
    if (!channelId) return;
    const authorId = randomChoice(BOT_USERS);
    const content = randomChoice(BOT_MESSAGES);

    // Show typing first
    useStore.getState().setTyping(channelId, authorId, true);

    // Then send after a delay (simulating typing)
    const delay = 1000 + Math.random() * 2000;
    typingTimeouts[`msg-${authorId}`] = setTimeout(() => {
      useStore.getState().setTyping(channelId, authorId, false);
      useStore.getState().sendMessage(channelId, content, authorId);
    }, delay);
  }, 15000 + Math.random() * 15000);

  // Random typing indicators
  typingInterval = setInterval(() => {
    if (!useStore.getState().botActive) return;
    const channelId = getRandomTextChannel();
    if (!channelId) return;
    const userId = randomChoice(BOT_USERS);
    useStore.getState().setTyping(channelId, userId, true);

    typingTimeouts[`typ-${userId}`] = setTimeout(() => {
      useStore.getState().setTyping(channelId, userId, false);
    }, 2000 + Math.random() * 3000);
  }, 8000 + Math.random() * 12000);

  // Presence changes every 30-60 seconds
  presenceInterval = setInterval(() => {
    if (!useStore.getState().botActive) return;
    const userId = randomChoice(BOT_USERS.filter((u) => u !== 'bot-1'));
    const status = randomChoice(PRESENCE_CYCLE);
    useStore.getState().setPresence(userId, status);
  }, 30000 + Math.random() * 30000);
}

export function stopBotEngine(): void {
  if (messageInterval) clearInterval(messageInterval);
  if (typingInterval) clearInterval(typingInterval);
  if (presenceInterval) clearInterval(presenceInterval);
  messageInterval = null;
  typingInterval = null;
  presenceInterval = null;
  for (const key of Object.keys(typingTimeouts)) {
    clearTimeout(typingTimeouts[key]);
  }
  typingTimeouts = {};
}
