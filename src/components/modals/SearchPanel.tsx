/* ═══════════════════════════════════════════════════════
   Search Panel – right-side search overlay
   ═══════════════════════════════════════════════════════ */

import React, { useState, useMemo } from 'react';
import { X, Search, Hash } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { Avatar } from '../ui/Avatar';
import { formatTimestamp } from '@/lib/utils';

export const SearchPanel: React.FC = () => {
  const show = useStore((s) => s.showSearch);
  const toggle = useStore((s) => s.toggleSearch);
  const searchMessages = useStore((s) => s.searchMessages);
  const users = useStore((s) => s.users);
  const channels = useStore((s) => s.channels);
  const servers = useStore((s) => s.servers);
  const setActiveServer = useStore((s) => s.setActiveServer);
  const setActiveChannel = useStore((s) => s.setActiveChannel);

  const [query, setQuery] = useState('');
  const [authorFilter, setAuthorFilter] = useState('');
  const [channelFilter, setChannelFilter] = useState('');

  const results = useMemo(() => {
    if (!query.trim()) return [];
    return searchMessages(query, {
      authorId: authorFilter || undefined,
      channelId: channelFilter || undefined,
    }).slice(0, 25);
  }, [query, authorFilter, channelFilter, searchMessages]);

  if (!show) return null;

  return (
    <div className="w-[420px] shrink-0 flex flex-col border-l border-dc bg-dc-secondary">
      {/* Header */}
      <div className="h-12 px-4 flex items-center justify-between border-b border-dc shrink-0">
        <div className="flex items-center gap-2">
          <Search size={16} className="text-dc-muted" />
          <span className="font-semibold text-dc-primary text-sm">Search</span>
        </div>
        <button onClick={toggle} className="p-1 rounded hover:bg-dc-hover text-dc-muted hover:text-dc-primary transition-colors">
          <X size={18} />
        </button>
      </div>

      {/* Search input */}
      <div className="px-4 py-3 space-y-2">
        <input
          type="text"
          placeholder="Search messages..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full px-3 py-2 rounded bg-dc-input text-dc-primary text-sm placeholder:text-dc-muted outline-none"
          autoFocus
        />
        <div className="flex gap-2">
          <select
            value={authorFilter}
            onChange={(e) => setAuthorFilter(e.target.value)}
            className="flex-1 px-2 py-1 rounded bg-dc-input text-dc-primary text-xs outline-none"
          >
            <option value="">Any author</option>
            {Object.values(users).map((u) => (
              <option key={u.id} value={u.id}>{u.displayName}</option>
            ))}
          </select>
          <select
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value)}
            className="flex-1 px-2 py-1 rounded bg-dc-input text-dc-primary text-xs outline-none"
          >
            <option value="">Any channel</option>
            {Object.values(channels)
              .filter((c) => c.type === 'text')
              .map((c) => (
                <option key={c.id} value={c.id}>#{c.name}</option>
              ))}
          </select>
        </div>
      </div>

      {/* Results */}
      <div className="flex-1 overflow-y-auto px-4 pb-4 scrollbar-thin">
        {query && results.length === 0 && (
          <div className="text-center text-dc-muted text-sm py-8">No results found</div>
        )}
        {results.map((msg) => {
          const author = users[msg.authorId];
          const ch = channels[msg.channelId];
          const srv = ch ? servers[ch.serverId] : null;

          return (
            <button
              key={msg.id}
              onClick={() => {
                if (ch) {
                  setActiveServer(ch.serverId);
                  setTimeout(() => setActiveChannel(ch.id), 50);
                }
                toggle();
              }}
              className="w-full text-left p-3 rounded-lg hover:bg-dc-hover transition-colors mb-2"
            >
              <div className="flex items-center gap-2 mb-1.5">
                {author && <Avatar name={author.displayName} color={author.avatarColor} size={20} />}
                <span className="text-sm font-medium text-dc-primary">{author?.displayName}</span>
                {ch && (
                  <span className="text-[11px] text-dc-muted flex items-center gap-0.5">
                    <Hash size={10} />{ch.name}
                  </span>
                )}
                <span className="text-[11px] text-dc-muted ml-auto">{formatTimestamp(msg.timestamp)}</span>
              </div>
              <div className="text-sm text-dc-secondary line-clamp-2">{msg.content}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
