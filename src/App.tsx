/* ═══════════════════════════════════════════════════════
   App – Root layout + initialization
   ═══════════════════════════════════════════════════════ */

import React, { useEffect, useRef } from 'react';
import { useStore } from '@/store/useStore';
import { useKeyboardShortcuts } from '@/hooks/useKeyboard';
import { startBotEngine, stopBotEngine } from '@/engine/botEngine';

import { useUrlNavigation } from '@/hooks/useUrlNavigation';
import { ServerList } from '@/components/server/ServerList';
import { ChannelSidebar } from '@/components/server/ChannelSidebar';
import { ChatArea } from '@/components/chat/ChatArea';
import { MemberList } from '@/components/server/MemberList';
import { DmMemberPanel } from '@/components/dm/DmMemberPanel';
import { DMList } from '@/components/dm/DMList';
import { SidePanel } from '@/components/layout/SidePanel';
import { SearchPanel } from '@/components/modals/SearchPanel';
import { CommandPalette } from '@/components/modals/CommandPalette';
import { ServerSettings } from '@/components/server/ServerSettings';
import { UserSettingsPanel } from '@/components/settings/UserSettingsPanel';
import { ToastContainer } from '@/components/layout/Toast';

const App: React.FC = () => {
  const theme = useStore((s) => s.theme);
  const density = useStore((s) => s.density);
  const chatFontSize = useStore((s) => s.chatFontSize);
  const customTheme = useStore((s) => s.customTheme);
  const activeView = useStore((s) => s.activeView);
  const activeThreadId = useStore((s) => s.activeThreadId);
  const activeForumPostId = useStore((s) => s.activeForumPostId);
  const pendingThread = useStore((s) => s.pendingThread);
  const showSearch = useStore((s) => s.showSearch);
  const sidePanel = useStore((s) => s.sidePanel);
  const threads = useStore((s) => s.threads);
  const forumPosts = useStore((s) => s.forumPosts);
  const botActive = useStore((s) => s.botActive);
  const addToast = useStore((s) => s.addToast);
  const botInitialized = useRef(false);

  // URL ↔ store sync
  useUrlNavigation();

  // Apply theme
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-density', density);
  }, [density]);

  useEffect(() => {
    document.documentElement.style.setProperty('--chat-font-size', `${chatFontSize}px`);
  }, [chatFontSize]);

  // Apply custom theme overrides
  useEffect(() => {
    const root = document.documentElement;
    const map: Record<string, string | undefined> = {
      '--brand': customTheme.brand,
      '--brand-hover': customTheme.brandHover,
      '--bg-primary': customTheme.bgPrimary,
      '--bg-secondary': customTheme.bgSecondary,
      '--bg-tertiary': customTheme.bgTertiary,
      '--bg-floating': customTheme.bgFloating,
      '--text-primary': customTheme.textPrimary,
      '--text-secondary': customTheme.textSecondary,
      '--text-muted': customTheme.textMuted,
      '--green': customTheme.accentGreen,
      '--yellow': customTheme.accentYellow,
      '--red': customTheme.accentRed,
    };
    for (const [prop, val] of Object.entries(map)) {
      if (val) root.style.setProperty(prop, val);
      else root.style.removeProperty(prop);
    }
    // Font family
    if (customTheme.fontFamily) {
      root.style.setProperty('--custom-font', customTheme.fontFamily);
      document.body.style.fontFamily = `${customTheme.fontFamily}, 'Noto Sans', sans-serif`;
      // Load from Google Fonts
      const fontId = 'custom-font-link';
      let link = document.getElementById(fontId) as HTMLLinkElement | null;
      if (!link) {
        link = document.createElement('link');
        link.id = fontId;
        link.rel = 'stylesheet';
        document.head.appendChild(link);
      }
      link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(customTheme.fontFamily)}:wght@300;400;500;600;700&display=swap`;
    } else {
      root.style.removeProperty('--custom-font');
      document.body.style.fontFamily = '';
      const link = document.getElementById('custom-font-link');
      if (link) link.remove();
    }
    // Gradient
    if (customTheme.gradientEnabled && customTheme.gradientFrom) {
      const angle = customTheme.gradientAngle ?? 135;
      const stops = [customTheme.gradientFrom, customTheme.gradientVia, customTheme.gradientTo].filter(Boolean).join(', ');
      root.style.setProperty('--bg-gradient', `linear-gradient(${angle}deg, ${stops})`);
    } else {
      root.style.removeProperty('--bg-gradient');
    }
  }, [customTheme]);

  // Keyboard shortcuts
  useKeyboardShortcuts();

  // Disable default browser context menu globally
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      // Allow context menu on input/textarea/select elements
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable) return;
      e.preventDefault();
    };
    document.addEventListener('contextmenu', handler);
    return () => document.removeEventListener('contextmenu', handler);
  }, []);

  // Bot engine
  useEffect(() => {
    if (botActive) {
      startBotEngine();
      if (botInitialized.current) {
        // Only show toast on toggle, not on initial load
      }
    } else {
      stopBotEngine();
    }
    botInitialized.current = true;
    return () => stopBotEngine();
  }, [botActive]);

  // Simulated "reconnect" toast
  useEffect(() => {
    const interval = setInterval(() => {
      if (Math.random() < 0.08) {
        addToast({ message: 'Reconnecting...', type: 'warning', duration: 2000 });
        setTimeout(() => {
          addToast({ message: 'Connected!', type: 'success', duration: 2000 });
        }, 1500);
      }
    }, 60000);
    return () => clearInterval(interval);
  }, [addToast]);

  return (
    <div
      className="h-full flex"
      style={
        customTheme.gradientEnabled && customTheme.gradientFrom
          ? { background: `var(--bg-gradient, none)` }
          : undefined
      }
    >
      {/* Server list (always visible) */}
      <ServerList />

      {/* Channel / DM sidebar */}
      {activeView === 'dm' ? <DMList /> : <ChannelSidebar />}

      {/* Main content area */}
      <div className="flex-1 flex min-w-0">
        <ChatArea />

        {/* Side panel for threads/posts/pending-threads */}
        {(sidePanel || pendingThread) && <SidePanel />}

        {/* Search panel */}
        {showSearch && <SearchPanel />}

        {/* Member list – filtered to thread/post participants in full view */}
        {activeView === 'server' && !sidePanel && !pendingThread && !showSearch && (() => {
          if (activeThreadId && threads[activeThreadId]) {
            return <MemberList participantIds={threads[activeThreadId].participantIds ?? []} />;
          }
          if (activeForumPostId && forumPosts[activeForumPostId]) {
            return <MemberList participantIds={forumPosts[activeForumPostId].participantIds ?? []} />;
          }
          return <MemberList />;
        })()}

        {/* DM member panel – profile for 1-on-1, member list for group */}
        {activeView === 'dm' && !showSearch && <DmMemberPanel />}
      </div>

      {/* Modals */}
      <CommandPalette />
      <ServerSettings />
      <UserSettingsPanel />

      {/* Toasts */}
      <ToastContainer />
    </div>
  );
};

export default App;
