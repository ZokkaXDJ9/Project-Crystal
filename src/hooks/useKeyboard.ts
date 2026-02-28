/* Keyboard shortcuts manager */

import { useEffect } from 'react';
import { useStore } from '@/store/useStore';

export function useKeyboardShortcuts(): void {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Ctrl+K / Cmd+K – command palette
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        useStore.getState().toggleCommandPalette();
        return;
      }

      // Escape – close modals/panels
      if (e.key === 'Escape') {
        const s = useStore.getState();
        if (s.showCommandPalette) { useStore.getState().toggleCommandPalette(); return; }
        if (s.showUserSettings) { useStore.getState().toggleUserSettings(); return; }
        if (s.showServerSettings) { useStore.getState().toggleServerSettings(); return; }
        if (s.showSearch) { useStore.getState().toggleSearch(); return; }
        if (s.sidePanel) { useStore.getState().closeSidePanel(); return; }
        if (s.pendingThread) { useStore.getState().cancelPendingThread(); return; }
        if (s.activeThreadId) { useStore.getState().setActiveThread(null); return; }
        if (s.editingMessageId) { useStore.getState().setEditingMessage(null); return; }
        if (s.replyingToId) { useStore.getState().setReplyingTo(null); return; }
        return;
      }

      // Ctrl+Shift+M – toggle member list
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'M') {
        e.preventDefault();
        useStore.getState().toggleMemberList();
        return;
      }

      // Up arrow in empty composer – edit last message
      // (handled in MessageComposer component)
    };

    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);
}
