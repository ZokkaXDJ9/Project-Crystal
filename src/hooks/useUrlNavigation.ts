/* ═══════════════════════════════════════════════════════
   useUrlNavigation – Sync browser URL ↔ store navigation
   URL scheme:
     /channels/@me            → DM list
     /channels/@me/{dmId}     → specific DM
     /channels/{serverId}/{channelId}  → server channel
   ═══════════════════════════════════════════════════════ */

import { useEffect, useRef } from 'react';
import { useStore } from '@/store/useStore';

// ── Helpers ──────────────────────────────────────────────

/** Vite injects import.meta.env.BASE_URL (e.g. "/DiscordClone/" or "/"). Strip trailing slash for easy concat. */
const BASE = (
  (import.meta as ImportMeta & { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/'
).replace(/\/$/, '');

interface NavState {
  activeView: 'server' | 'dm';
  activeServerId: string | null;
  activeChannelId: string | null;
  activeDmId: string | null;
  /** 3rd path segment – could be a messageId or a forum postId */
  extra1?: string | null;
  /** 4th path segment – messageId within a forum post */
  extra2?: string | null;
}

function buildPath(s: NavState): string {
  let path: string;
  if (s.activeView === 'dm') {
    path = s.activeDmId ? `/channels/@me/${s.activeDmId}` : '/channels/@me';
  } else if (s.activeServerId && s.activeChannelId) {
    path = `/channels/${s.activeServerId}/${s.activeChannelId}`;
  } else if (s.activeServerId) {
    path = `/channels/${s.activeServerId}`;
  } else {
    path = '/channels/@me';
  }
  return BASE + path;
}

/** Strip the base prefix from a raw pathname so regexes only see /channels/... */
function stripBase(pathname: string): string {
  if (BASE && pathname.startsWith(BASE)) return pathname.slice(BASE.length) || '/';
  return pathname;
}

function parsePath(pathname: string): NavState | null {
  const path = stripBase(pathname);
  // /invite/{code} – handle invite links
  const inviteMatch = path.match(/^\/invite\/([^/]+)$/);
  if (inviteMatch) {
    const code = inviteMatch[1];
    const state = useStore.getState();
    const success = state.useInvite(code);
    if (success) {
      state.addToast({ message: 'Successfully joined server!', type: 'success' });
    } else {
      // Check if already a member
      const invite = state.invites.find((inv) => inv.code === code);
      if (invite) {
        const memberKey = `${invite.serverId}:${state.currentUserId}`;
        if (state.members[memberKey]) {
          state.setActiveServer(invite.serverId);
          state.addToast({ message: 'You are already a member of this server.', type: 'info' });
        } else {
          state.addToast({ message: 'This invite is invalid or has expired.', type: 'error' });
        }
      } else {
        state.addToast({ message: 'Invalid invite link.', type: 'error' });
      }
    }
    // Return null so it falls through to the default path redirect
    return null;
  }

  // /channels/@me or /channels/@me/{dmId}
  const dmMatch = path.match(/^\/channels\/@me(?:\/([^/]+))?$/);
  if (dmMatch) {
    return {
      activeView: 'dm',
      activeServerId: null,
      activeChannelId: null,
      activeDmId: dmMatch[1] ?? null,
    };
  }
  // /channels/{serverId}/{channelId}/{extra1}/{extra2}
  const serverMatch = path.match(/^\/channels\/([^@][^/]*)(?:\/([^/]+))?(?:\/([^/]+))?(?:\/([^/]+))?$/);
  if (serverMatch) {
    return {
      activeView: 'server',
      activeServerId: serverMatch[1],
      activeChannelId: serverMatch[2] ?? null,
      activeDmId: null,
      extra1: serverMatch[3] ?? null,
      extra2: serverMatch[4] ?? null,
    };
  }
  return null;
}

// ── Hook ─────────────────────────────────────────────────

export function useUrlNavigation() {
  // Flag to suppress store→URL push when we're driving from URL→store
  const suppressPush = useRef(false);
  // Track last path we pushed so we don't push duplicates
  const lastPushedPath = useRef<string | null>(null);

  // ── 1. On mount: apply URL → store (if URL has a valid path) ──
  useEffect(() => {
    const parsed = parsePath(window.location.pathname);
    if (!parsed) {
      // Unknown path – replace with current store state
      const state = useStore.getState();
      const path = buildPath({
        activeView: state.activeView,
        activeServerId: state.activeServerId,
        activeChannelId: state.activeChannelId,
        activeDmId: state.activeDmId,
      });
      window.history.replaceState(null, '', path);
      lastPushedPath.current = path;
      return;
    }

    const state = useStore.getState();

    // Only navigate if URL differs from current state
    const storeNow = buildPath({
      activeView: state.activeView,
      activeServerId: state.activeServerId,
      activeChannelId: state.activeChannelId,
      activeDmId: state.activeDmId,
    });

    if (storeNow !== buildPath(parsed)) {
      suppressPush.current = true;
      applyNavState(parsed);
      suppressPush.current = false;
    }

    // Ensure the URL is clean
    lastPushedPath.current = window.location.pathname;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── 2. Subscribe to store changes → push URL ──
  useEffect(() => {
    const unsub = useStore.subscribe(
      (state, prevState) => {
        if (suppressPush.current) return;

        // Only react to navigation-relevant changes
        if (
          state.activeView === prevState.activeView &&
          state.activeServerId === prevState.activeServerId &&
          state.activeChannelId === prevState.activeChannelId &&
          state.activeDmId === prevState.activeDmId
        ) {
          return;
        }

        const path = buildPath({
          activeView: state.activeView,
          activeServerId: state.activeServerId,
          activeChannelId: state.activeChannelId,
          activeDmId: state.activeDmId,
        });

        if (path !== lastPushedPath.current) {
          window.history.pushState(null, '', path);
          lastPushedPath.current = path;
        }
      }
    );
    return unsub;
  }, []);

  // ── 3. Listen to popstate (back / forward / mouse side buttons) ──
  useEffect(() => {
    const onPopState = () => {
      const parsed = parsePath(window.location.pathname);
      if (!parsed) return;

      suppressPush.current = true;
      applyNavState(parsed);
      lastPushedPath.current = window.location.pathname;
      suppressPush.current = false;
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);
}

// ── Apply NavState to store ────────────────────────────────

function applyNavState(nav: NavState) {
  const state = useStore.getState();

  if (nav.activeView === 'dm') {
    if (nav.activeDmId) {
      // Verify DM exists
      if (state.dms[nav.activeDmId]) {
        useStore.setState({
          activeView: 'dm',
          activeDmId: nav.activeDmId,
          activeServerId: null,
          activeChannelId: null,
          activeThreadId: null,
        });
      } else {
        // DM doesn't exist – just go to DM view
        useStore.setState({
          activeView: 'dm',
          activeDmId: null,
          activeServerId: null,
          activeChannelId: null,
          activeThreadId: null,
        });
      }
    } else {
      useStore.setState({
        activeView: 'dm',
        activeDmId: null,
        activeServerId: null,
        activeChannelId: null,
        activeThreadId: null,
      });
    }
    return;
  }

  // Server view
  const server = nav.activeServerId ? state.servers[nav.activeServerId] : null;
  if (!server) {
    // Server not found — fall back to default
    return;
  }

  let channelId = nav.activeChannelId;
  // Verify channel exists and belongs to this server
  if (channelId) {
    const ch = state.channels[channelId];
    if (!ch || ch.serverId !== nav.activeServerId) {
      channelId = null;
    }
  }

  // If no valid channel, pick the first text channel
  if (!channelId) {
    for (const catId of server.categoryIds) {
      const cat = state.categories[catId];
      if (cat) {
        for (const chId of cat.channelIds) {
          const ch = state.channels[chId];
          if (ch && ch.type === 'text') {
            channelId = chId;
            break;
          }
        }
      }
      if (channelId) break;
    }
  }

  if (state.activeChannelId) {
    state.markChannelRead(state.activeChannelId);
  }

  // Determine if extra1 is a forum post ID
  let forumPostId: string | null = null;
  if (nav.extra1 && channelId) {
    const ch = state.channels[channelId];
    if (ch?.type === 'forum') {
      // extra1 is the forum post ID
      const post = state.forumPosts[nav.extra1];
      if (post && post.channelId === channelId) {
        forumPostId = nav.extra1;
      }
    }
  }

  useStore.setState({
    activeView: 'server',
    activeServerId: nav.activeServerId,
    activeChannelId: channelId,
    activeThreadId: null,
    activeForumPostId: forumPostId,
    activeDmId: null,
  });
}
