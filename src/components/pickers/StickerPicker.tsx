/* ═══════════════════════════════════════════════════════
   Sticker Picker – sticker browser
   Shows server stickers (if in a server) + default stickers
   ═══════════════════════════════════════════════════════ */

import React, { useState, useMemo, useCallback } from 'react';
import clsx from 'clsx';
import { useStore } from '@/store/useStore';
import { useClickOutside } from '@/hooks/useClickOutside';
import type { Sticker } from '@/types';

/* Generate SVG-based sticker images with emoji + label.
   Uses encodeURIComponent instead of btoa to avoid crashes on
   multi-byte Unicode characters (emoji). */
function makeStickerSvg(emoji: string, label: string, bg: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
    <rect width="160" height="160" rx="16" fill="${bg}"/>
    <text x="80" y="75" text-anchor="middle" font-size="56">${emoji}</text>
    <text x="80" y="115" text-anchor="middle" fill="white" font-family="sans-serif" font-size="13" font-weight="600">${label}</text>
  </svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const STICKER_DATA: Record<string, { emoji: string; bg: string }> = {
  'sticker-wave':     { emoji: '👋', bg: '#5865f2' },
  'sticker-heart':    { emoji: '❤️', bg: '#eb459e' },
  'sticker-laugh':    { emoji: '😂', bg: '#57f287' },
  'sticker-cry':      { emoji: '😢', bg: '#5865f2' },
  'sticker-fire':     { emoji: '🔥', bg: '#f47b23' },
  'sticker-cool':     { emoji: '😎', bg: '#3ba55d' },
  'sticker-party':    { emoji: '🎉', bg: '#faa61a' },
  'sticker-thumbsup': { emoji: '👍', bg: '#5865f2' },
  'sticker-think':    { emoji: '🤔', bg: '#9b84ec' },
  'sticker-gg':       { emoji: '🏆', bg: '#ed4245' },
  'sticker-sleep':    { emoji: '😴', bg: '#4f545c' },
  'sticker-sparkle':  { emoji: '✨', bg: '#e67e22' },
};

export function getStickerImageUrl(sticker: Sticker): string {
  if (sticker.url) return sticker.url;
  // Use emoji from sticker data or from the sticker's own emoji field
  const data = STICKER_DATA[sticker.id];
  const emoji = sticker.emoji ?? data?.emoji ?? '📋';
  const bg = data?.bg ?? '#5865f2';
  return makeStickerSvg(emoji, sticker.name, bg);
}

interface StickerPickerProps {
  onSelect: (sticker: Sticker) => void;
  onClose: () => void;
}

export const StickerPicker: React.FC<StickerPickerProps> = ({ onSelect, onClose }) => {
  const rootRef = useClickOutside<HTMLDivElement>(useCallback(() => onClose(), [onClose]));
  const stickers = useStore((s) => s.stickers);
  const activeServerId = useStore((s) => s.activeServerId);
  const servers = useStore((s) => s.servers);
  const [search, setSearch] = useState('');

  const { serverStickers, defaultStickers } = useMemo(() => {
    const all = search.trim()
      ? stickers.filter(
          (s) =>
            s.name.toLowerCase().includes(search.toLowerCase()) ||
            s.tags?.some((t) => t.toLowerCase().includes(search.toLowerCase()))
        )
      : stickers;

    return {
      serverStickers: activeServerId
        ? all.filter((s) => s.serverId === activeServerId)
        : [],
      defaultStickers: all.filter((s) => !s.serverId),
    };
  }, [search, stickers, activeServerId]);

  const serverName = activeServerId ? servers[activeServerId]?.name : null;
  const totalCount = serverStickers.length + defaultStickers.length;

  return (
    <div
      ref={rootRef}
      className="absolute bottom-full right-0 mb-2 w-[360px] rounded-lg shadow-xl overflow-hidden animate-slide-up z-50"
      style={{ backgroundColor: 'var(--bg-floating)', border: '1px solid var(--border-subtle)' }}
    >
      {/* Header */}
      <div className="p-2 border-b border-dc">
        <div className="flex items-center gap-2 px-2 mb-2">
          <span className="text-sm font-semibold text-dc-primary">Stickers</span>
        </div>
        <input
          type="text"
          placeholder="Search stickers..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full px-3 py-1.5 rounded text-sm bg-dc-input text-dc-primary placeholder:text-dc-muted outline-none"
          autoFocus
        />
      </div>

      {/* Sticker grid */}
      <div className="max-h-[320px] overflow-y-auto p-2">
        {totalCount === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-dc-muted">
            <span className="text-3xl mb-2">🔍</span>
            <span className="text-sm">No stickers found</span>
          </div>
        ) : (
          <>
            {/* Server stickers section */}
            {serverStickers.length > 0 && (
              <div className="mb-3">
                <div className="px-1 py-1 text-[11px] font-semibold uppercase tracking-wider text-dc-muted">
                  {serverName ?? 'Server'} Stickers
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {serverStickers.map((sticker) => (
                    <button
                      key={sticker.id}
                      onClick={() => { onSelect(sticker); onClose(); }}
                      className={clsx(
                        'flex flex-col items-center gap-1 p-2 rounded-lg',
                        'hover:bg-dc-hover transition-colors cursor-pointer',
                        'group'
                      )}
                    >
                      <img
                        src={getStickerImageUrl(sticker)}
                        alt={sticker.name}
                        className="w-[80px] h-[80px] rounded-lg object-cover group-hover:scale-110 transition-transform"
                      />
                      <span className="text-[11px] text-dc-muted truncate max-w-full">{sticker.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Default stickers section */}
            {defaultStickers.length > 0 && (
              <div>
                {serverStickers.length > 0 && (
                  <div className="px-1 py-1 text-[11px] font-semibold uppercase tracking-wider text-dc-muted">
                    Default Stickers
                  </div>
                )}
                <div className="grid grid-cols-3 gap-2">
                  {defaultStickers.map((sticker) => (
                    <button
                      key={sticker.id}
                      onClick={() => { onSelect(sticker); onClose(); }}
                      className={clsx(
                        'flex flex-col items-center gap-1 p-2 rounded-lg',
                        'hover:bg-dc-hover transition-colors cursor-pointer',
                        'group'
                      )}
                    >
                      <img
                        src={getStickerImageUrl(sticker)}
                        alt={sticker.name}
                        className="w-[80px] h-[80px] rounded-lg object-cover group-hover:scale-110 transition-transform"
                      />
                      <span className="text-[11px] text-dc-muted truncate max-w-full">{sticker.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
