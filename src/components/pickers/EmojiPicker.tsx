/* Simple emoji picker */

import React, { useState, useCallback } from 'react';
import clsx from 'clsx';
import { useStore } from '@/store/useStore';
import { useClickOutside } from '@/hooks/useClickOutside';

const EMOJI_CATEGORIES: Record<string, string[]> = {
  'Smileys': ['😀', '😂', '🥹', '😍', '🤩', '😎', '🤔', '😏', '😭', '🥺', '😤', '🤯', '💀', '👻', '🤖'],
  'Gestures': ['👍', '👎', '👋', '🤝', '👏', '🙌', '✌️', '🤞', '💪', '🫡'],
  'Hearts': ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '💔', '💕', '💝'],
  'Objects': ['🔥', '✨', '⭐', '💫', '🎉', '🎊', '🎮', '🎧', '💻', '📱', '☕', '🍕', '🍺', '🚀', '💡'],
  'Symbols': ['✅', '❌', '⚠️', '💯', '🏆', '🎯', '🔔', '📌', '🔗', '💬'],
};

interface EmojiPickerProps {
  onSelect: (emoji: string) => void;
  onClose: () => void;
  direction?: 'up' | 'down';
  align?: 'left' | 'right';
}

export const EmojiPicker: React.FC<EmojiPickerProps> = ({ onSelect, onClose, direction = 'up', align = 'right' }) => {
  const [search, setSearch] = useState('');
  const rootRef = useClickOutside<HTMLDivElement>(useCallback(() => onClose(), [onClose]));
  const categories = Object.entries(EMOJI_CATEGORIES);

  // Server-specific custom emojis
  const activeServerId = useStore((s) => s.activeServerId);
  const servers = useStore((s) => s.servers);
  const server = activeServerId ? servers[activeServerId] : null;
  const serverEmojis = server?.emojis ?? [];

  // Filter server emojis by search
  const filteredServerEmojis = search
    ? serverEmojis.filter((e) => e.name.toLowerCase().includes(search.toLowerCase()))
    : serverEmojis;

  return (
    <div
      ref={rootRef}
      className={clsx(
        'absolute w-[320px] rounded-lg shadow-xl overflow-hidden z-50',
        direction === 'down' ? 'top-full mt-2 animate-slide-down' : 'bottom-full mb-2 animate-slide-up',
        align === 'left' ? 'left-0' : 'right-0'
      )}
      style={{ backgroundColor: 'var(--bg-floating)', border: '1px solid var(--border-subtle)' }}
    >
      <div className="p-2 border-b border-dc">
        <input
          type="text"
          placeholder="Search emoji..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full px-3 py-1.5 rounded text-sm bg-dc-input text-dc-primary placeholder:text-dc-muted outline-none"
          autoFocus
        />
      </div>
      <div className="max-h-[260px] overflow-y-auto p-2">
        {/* Server emojis section */}
        {filteredServerEmojis.length > 0 && (
          <div>
            <div className="text-xs font-semibold text-dc-muted uppercase tracking-wide px-1 py-1.5 mt-1">
              {server?.name ?? 'Server'} Emojis
            </div>
            <div className="flex flex-wrap gap-0.5">
              {filteredServerEmojis.map((emoji) => (
                <button
                  key={emoji.id}
                  onClick={() => { onSelect(`:${emoji.name}:`); onClose(); }}
                  className={clsx(
                    'w-9 h-9 flex items-center justify-center rounded',
                    'hover:bg-dc-hover transition-colors cursor-pointer'
                  )}
                  title={`:${emoji.name}:`}
                >
                  <img src={emoji.url} alt={emoji.name} className="w-6 h-6 object-contain" />
                </button>
              ))}
            </div>
          </div>
        )}

        {categories.map(([cat, emojis]) => {
          const filtered = search
            ? emojis.filter(() => cat.toLowerCase().includes(search.toLowerCase()))
            : emojis;
          if (filtered.length === 0 && search) return null;
          const displayEmojis = search ? emojis : filtered;
          return (
            <div key={cat}>
              <div className="text-xs font-semibold text-dc-muted uppercase tracking-wide px-1 py-1.5 mt-1">
                {cat}
              </div>
              <div className="flex flex-wrap gap-0.5">
                {displayEmojis.map((emoji) => (
                  <button
                    key={emoji}
                    onClick={() => { onSelect(emoji); onClose(); }}
                    className={clsx(
                      'w-9 h-9 flex items-center justify-center rounded text-xl',
                      'hover:bg-dc-hover transition-colors cursor-pointer'
                    )}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
