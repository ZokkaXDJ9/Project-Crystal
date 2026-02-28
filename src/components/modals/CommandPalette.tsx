/* ═══════════════════════════════════════════════════════
   Command Palette – Ctrl+K quick nav
   ═══════════════════════════════════════════════════════ */

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Hash, Volume2, MessageCircle, Server, Moon, Sun, RotateCcw } from 'lucide-react';
import { useStore } from '@/store/useStore';

interface PaletteItem {
  id: string;
  label: string;
  sublabel?: string;
  icon: React.ReactNode;
  action: () => void;
  category: string;
}

export const CommandPalette: React.FC = () => {
  const show = useStore((s) => s.showCommandPalette);
  const togglePalette = useStore((s) => s.toggleCommandPalette);
  const servers = useStore((s) => s.servers);
  const channels = useStore((s) => s.channels);
  const categories = useStore((s) => s.categories);
  const dms = useStore((s) => s.dms);
  const users = useStore((s) => s.users);
  const currentUserId = useStore((s) => s.currentUserId);
  const setActiveServer = useStore((s) => s.setActiveServer);
  const setActiveChannel = useStore((s) => s.setActiveChannel);
  const setActiveDm = useStore((s) => s.setActiveDm);
  const theme = useStore((s) => s.theme);
  const setTheme = useStore((s) => s.setTheme);
  const resetData = useStore((s) => s.resetData);

  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // Build items
  const items = useMemo<PaletteItem[]>(() => {
    const list: PaletteItem[] = [];

    // Servers
    for (const s of Object.values(servers)) {
      list.push({
        id: `server-${s.id}`,
        label: s.name,
        icon: <Server size={16} />,
        action: () => { setActiveServer(s.id); togglePalette(); },
        category: 'Servers',
      });
    }

    // Channels
    for (const ch of Object.values(channels)) {
      const server = servers[ch.serverId];
      list.push({
        id: `channel-${ch.id}`,
        label: `#${ch.name}`,
        sublabel: server?.name,
        icon: ch.type === 'text' ? <Hash size={16} /> : <Volume2 size={16} />,
        action: () => { setActiveServer(ch.serverId); setActiveChannel(ch.id); togglePalette(); },
        category: 'Channels',
      });
    }

    // DMs
    for (const dm of Object.values(dms)) {
      const otherIds = dm.participantIds.filter((p) => p !== currentUserId);
      const names = otherIds.map((id) => users[id]?.displayName ?? '?').join(', ');
      list.push({
        id: `dm-${dm.id}`,
        label: dm.name ?? names,
        icon: <MessageCircle size={16} />,
        action: () => { setActiveDm(dm.id); togglePalette(); },
        category: 'Direct Messages',
      });
    }

    // Actions
    list.push({
      id: 'action-theme',
      label: theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme',
      icon: theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />,
      action: () => { setTheme(theme === 'dark' ? 'light' : 'dark'); togglePalette(); },
      category: 'Actions',
    });

    list.push({
      id: 'action-reset',
      label: 'Reset Demo Data',
      icon: <RotateCcw size={16} />,
      action: () => { resetData(); togglePalette(); },
      category: 'Actions',
    });

    return list;
  }, [servers, channels, dms, users, currentUserId, theme]);

  const filtered = useMemo(() => {
    if (!query) return items;
    const q = query.toLowerCase();
    return items.filter(
      (i) => i.label.toLowerCase().includes(q) || i.sublabel?.toLowerCase().includes(q) || i.category.toLowerCase().includes(q)
    );
  }, [items, query]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query]);

  useEffect(() => {
    if (show) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [show]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIdx((i) => Math.min(i + 1, filtered.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIdx((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filtered[selectedIdx]) filtered[selectedIdx].action();
    } else if (e.key === 'Escape') {
      togglePalette();
    }
  };

  if (!show) return null;

  // Group by category
  const grouped = filtered.reduce<Record<string, PaletteItem[]>>((acc, item) => {
    if (!acc[item.category]) acc[item.category] = [];
    acc[item.category].push(item);
    return acc;
  }, {});

  let flatIdx = 0;

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center pt-[20vh] animate-fade-in" onContextMenu={(e) => e.preventDefault()}>
      <div className="absolute inset-0 bg-black/60" onClick={togglePalette} />
      <div
        className="relative z-10 w-[540px] max-w-[90vw] rounded-lg shadow-2xl overflow-hidden animate-slide-up"
        style={{ backgroundColor: 'var(--bg-floating)', border: '1px solid var(--border-subtle)' }}
      >
        {/* Search */}
        <div className="px-4 py-3 border-b border-dc">
          <input
            ref={inputRef}
            type="text"
            placeholder="Where would you like to go?"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            className="w-full bg-transparent text-lg text-dc-primary placeholder:text-dc-muted outline-none"
          />
        </div>

        {/* Results */}
        <div className="max-h-[40vh] overflow-y-auto py-2 scrollbar-thin">
          {filtered.length === 0 && (
            <div className="px-4 py-8 text-center text-dc-muted text-sm">No results found</div>
          )}
          {Object.entries(grouped).map(([cat, items2]) => (
            <div key={cat}>
              <div className="px-4 py-1 text-[11px] font-semibold uppercase text-dc-muted">{cat}</div>
              {items2.map((item) => {
                const idx = flatIdx++;
                return (
                  <button
                    key={item.id}
                    onClick={item.action}
                    onMouseEnter={() => setSelectedIdx(idx)}
                    className={`w-full flex items-center gap-3 px-4 py-2 text-sm transition-colors ${
                      idx === selectedIdx ? 'bg-dc-brand text-white' : 'text-dc-primary hover:bg-dc-hover'
                    }`}
                  >
                    <span className={idx === selectedIdx ? 'text-white' : 'text-dc-muted'}>{item.icon}</span>
                    <span className="flex-1 text-left truncate">{item.label}</span>
                    {item.sublabel && (
                      <span className={`text-xs ${idx === selectedIdx ? 'text-white/70' : 'text-dc-muted'}`}>
                        {item.sublabel}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="px-4 py-2 border-t border-dc flex items-center gap-4 text-[11px] text-dc-muted">
          <span><kbd className="px-1 py-0.5 rounded bg-dc-tertiary text-dc-secondary">↑↓</kbd> navigate</span>
          <span><kbd className="px-1 py-0.5 rounded bg-dc-tertiary text-dc-secondary">↵</kbd> select</span>
          <span><kbd className="px-1 py-0.5 rounded bg-dc-tertiary text-dc-secondary">esc</kbd> close</span>
        </div>
      </div>
    </div>
  );
};
