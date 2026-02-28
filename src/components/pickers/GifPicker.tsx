/* ═══════════════════════════════════════════════════════
   GIF Picker – Real Tenor GIF browser
   Fetches trending & search results from Tenor v2 API.
   Falls back to offline placeholder SVGs when the API is
   unreachable or no key is configured.
   ═══════════════════════════════════════════════════════ */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import clsx from 'clsx';
import { Search, TrendingUp, X, Loader2 } from 'lucide-react';
import { useClickOutside } from '@/hooks/useClickOutside';

/* ── Tenor v2 API config ─────────────────────────────── */
const TENOR_KEY = 'AIzaSyAyimkuYQYF_FXVALexPuGQctUWRURdCYQ';
const TENOR_BASE = 'https://tenor.googleapis.com/v2';
const LIMIT = 30;
const CLIENT_KEY = 'project_crystal';

/* ── Types ───────────────────────────────────────────── */
interface TenorMedia {
  url: string;
  dims: [number, number];
  size: number;
}

interface TenorResult {
  id: string;
  title: string;
  content_description: string;
  media_formats: {
    gif?: TenorMedia;
    tinygif?: TenorMedia;
    nanogif?: TenorMedia;
    mediumgif?: TenorMedia;
    gifpreview?: TenorMedia;
    tinygifpreview?: TenorMedia;
  };
  url: string;
}

interface GifItem {
  id: string;
  title: string;
  url: string;        // full-quality URL (sent in message)
  previewUrl: string;  // tiny preview for the grid
  width: number;
  height: number;
}

/* ── Offline fallback SVGs ───────────────────────────── */
function makePlaceholderGif(label: string, color1: string, color2: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="150" viewBox="0 0 200 150">
    <defs><linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:${color1}"/>
      <stop offset="100%" style="stop-color:${color2}"/>
    </linearGradient></defs>
    <rect width="200" height="150" rx="8" fill="url(#g)"/>
    <text x="100" y="70" text-anchor="middle" fill="white" font-family="sans-serif" font-size="16" font-weight="bold">${label}</text>
    <text x="100" y="95" text-anchor="middle" fill="rgba(255,255,255,0.6)" font-family="sans-serif" font-size="11">GIF</text>
  </svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const FALLBACK_GIFS: GifItem[] = [
  'Happy Dance', 'Slow Clap', 'Mind Blown', 'Eye Roll', 'Thumbs Up',
  'Facepalm', 'LOL', 'Crying', 'High Five', 'Shocked',
  'Peace Out', 'Nope', 'Deal With It', 'Heart Eyes', 'Mic Drop',
  'Popcorn', 'Thinking', 'Thank You', 'OMG', 'RIP',
].map((title, i) => {
  const colors: [string, string][] = [
    ['#667eea', '#764ba2'], ['#f093fb', '#f5576c'], ['#4facfe', '#00f2fe'],
    ['#43e97b', '#38f9d7'], ['#fa709a', '#fee140'], ['#a18cd1', '#fbc2eb'],
    ['#fccb90', '#d57eeb'], ['#e0c3fc', '#8ec5fc'], ['#f5af19', '#f12711'],
    ['#667eea', '#38f9d7'],
  ];
  const url = makePlaceholderGif(title, ...colors[i % colors.length]);
  return { id: `fallback-${i}`, title, url, previewUrl: url, width: 200, height: 150 };
});

/* ── Tenor API helpers ───────────────────────────────── */
function tenorResultToGif(r: TenorResult): GifItem {
  const full = r.media_formats.gif ?? r.media_formats.mediumgif ?? r.media_formats.tinygif;
  const preview = r.media_formats.tinygif ?? r.media_formats.nanogif ?? full;
  return {
    id: r.id,
    title: r.content_description || r.title || 'GIF',
    url: full?.url ?? '',
    previewUrl: preview?.url ?? '',
    width: preview?.dims?.[0] ?? 200,
    height: preview?.dims?.[1] ?? 150,
  };
}

async function fetchTenor(endpoint: string, params: Record<string, string>): Promise<TenorResult[]> {
  const searchParams = new URLSearchParams({
    key: TENOR_KEY,
    client_key: CLIENT_KEY,
    ...params,
  });
  const res = await fetch(`${TENOR_BASE}/${endpoint}?${searchParams}`);
  if (!res.ok) throw new Error(`Tenor API ${res.status}`);
  const data = await res.json();
  return data.results ?? [];
}

/* ── Suggested search terms ──────────────────────────── */
const DEFAULT_TRENDING = [
  'happy', 'sad', 'angry', 'love', 'wow', 'dance',
  'thumbs up', 'facepalm', 'celebrate', 'bye',
  'no', 'yes', 'confused', 'scared', 'bored',
];

/* ── Category tags with emoji ────────────────────────── */
const CATEGORIES: { label: string; emoji: string; query: string }[] = [
  { label: 'Trending', emoji: '🔥', query: '' },
  { label: 'Reactions', emoji: '😲', query: 'reaction' },
  { label: 'Love', emoji: '❤️', query: 'love' },
  { label: 'Happy', emoji: '😄', query: 'happy' },
  { label: 'Sad', emoji: '😢', query: 'sad' },
  { label: 'Angry', emoji: '😡', query: 'angry' },
  { label: 'Dance', emoji: '💃', query: 'dance' },
  { label: 'Celebrate', emoji: '🎉', query: 'celebrate' },
  { label: 'Animals', emoji: '🐱', query: 'cute animals' },
  { label: 'Anime', emoji: '✨', query: 'anime' },
];

/* ═════════════════════════════════════════════════════ */

interface GifPickerProps {
  onSelect: (gifUrl: string, title: string) => void;
  onClose: () => void;
}

export const GifPicker: React.FC<GifPickerProps> = ({ onSelect, onClose }) => {
  const rootRef = useClickOutside<HTMLDivElement>(useCallback(() => onClose(), [onClose]));
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('Trending');
  const [gifs, setGifs] = useState<GifItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(true);
  const [trendingTerms, setTrendingTerms] = useState<string[]>(DEFAULT_TRENDING);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();
  const searchInputRef = useRef<HTMLInputElement>(null);

  /* ── Fetch trending on mount ─────────────────────── */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        // Fetch trending search terms
        try {
          const termRes = await fetch(
            `${TENOR_BASE}/trending_terms?${new URLSearchParams({ key: TENOR_KEY, client_key: CLIENT_KEY, limit: '15' })}`
          );
          if (termRes.ok) {
            const termData = await termRes.json();
            if (!cancelled && termData.results?.length) {
              setTrendingTerms(termData.results);
            }
          }
        } catch { /* use defaults */ }

        // Fetch featured/trending gifs
        const results = await fetchTenor('featured', { limit: String(LIMIT) });
        if (!cancelled) {
          setGifs(results.map(tenorResultToGif));
          setLoading(false);
        }
      } catch {
        if (!cancelled) {
          setIsOnline(false);
          setGifs(FALLBACK_GIFS);
          setLoading(false);
        }
      }
    })();
    return () => { cancelled = true; };
  }, []);

  /* ── Search handler with debounce ────────────────── */
  const doSearch = useCallback((query: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (!query.trim()) {
      // Back to trending
      setLoading(true);
      (async () => {
        try {
          const results = await fetchTenor('featured', { limit: String(LIMIT) });
          setGifs(results.map(tenorResultToGif));
          setIsOnline(true);
        } catch {
          setGifs(FALLBACK_GIFS);
          setIsOnline(false);
        }
        setLoading(false);
      })();
      return;
    }

    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const results = await fetchTenor('search', { q: query, limit: String(LIMIT) });
        setGifs(results.map(tenorResultToGif));
        setIsOnline(true);
      } catch {
        // Offline fallback: filter placeholders by title
        const q = query.toLowerCase();
        setGifs(FALLBACK_GIFS.filter(g => g.title.toLowerCase().includes(q)));
        setIsOnline(false);
      }
      setLoading(false);
    }, 350);
  }, []);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    setSearch(v);
    setActiveCategory('');
    doSearch(v);
  };

  const handleCategoryClick = (cat: { label: string; query: string }) => {
    setActiveCategory(cat.label);
    if (cat.query) {
      setSearch(cat.query);
      doSearch(cat.query);
    } else {
      setSearch('');
      doSearch('');
    }
  };

  const handleTagClick = (term: string) => {
    setSearch(term);
    setActiveCategory('');
    doSearch(term);
    searchInputRef.current?.focus();
  };

  /* ── Show trending tags when search is empty ─────── */
  const showTrending = !search.trim() && activeCategory === 'Trending';

  return (
    <div
      ref={rootRef}
      className="absolute bottom-full right-0 mb-2 w-[440px] rounded-lg shadow-xl overflow-hidden animate-slide-up z-50"
      style={{ backgroundColor: 'var(--bg-floating)', border: '1px solid var(--border-subtle)' }}
    >
      {/* Header */}
      <div className="p-3 pb-2">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>GIFs</span>
          {!isOnline && (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--yellow)]/20 text-[var(--yellow)] font-medium">
              Offline
            </span>
          )}
          <span className="ml-auto flex items-center gap-1 text-[10px]" style={{ color: 'var(--text-muted)' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="opacity-60">
              <rect x="2" y="2" width="20" height="20" rx="5" />
              <path d="M8 12h4M12 8v8M16 12h0" />
            </svg>
            Tenor
          </span>
        </div>

        {/* Search bar */}
        <div className="relative">
          <Search size={16} className="absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
          <input
            ref={searchInputRef}
            type="text"
            placeholder="Search Tenor"
            value={search}
            onChange={handleSearchChange}
            className="w-full pl-8 pr-8 py-1.5 rounded text-sm outline-none"
            style={{ backgroundColor: 'var(--input-bg)', color: 'var(--text-primary)' }}
            autoFocus
          />
          {search && (
            <button
              onClick={() => { setSearch(''); setActiveCategory('Trending'); doSearch(''); }}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded hover:bg-[var(--bg-modifier-hover)] transition-colors"
              style={{ color: 'var(--text-muted)' }}
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Category pills */}
      <div className="flex gap-1 px-3 pb-2 overflow-x-auto scrollbar-none">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.label}
            onClick={() => handleCategoryClick(cat)}
            className={clsx(
              'flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0',
              activeCategory === cat.label
                ? 'bg-[var(--brand)] text-white'
                : 'hover:bg-[var(--bg-modifier-hover)]'
            )}
            style={activeCategory === cat.label ? undefined : { color: 'var(--text-muted)' }}
          >
            <span className="text-[13px]">{cat.emoji}</span>
            {cat.label}
          </button>
        ))}
      </div>

      {/* Trending search tags (pill cloud) */}
      {showTrending && isOnline && (
        <div className="px-3 pb-2 flex items-center gap-1.5 flex-wrap">
          <TrendingUp size={13} className="shrink-0" style={{ color: 'var(--text-muted)' }} />
          {trendingTerms.slice(0, 10).map((term) => (
            <button
              key={term}
              onClick={() => handleTagClick(term)}
              className="px-2 py-0.5 rounded text-[11px] font-medium transition-colors hover:bg-[var(--bg-modifier-hover)]"
              style={{ backgroundColor: 'var(--bg-modifier-selected)', color: 'var(--text-secondary)' }}
            >
              {term}
            </button>
          ))}
        </div>
      )}

      {/* GIF grid */}
      <div className="max-h-[340px] overflow-y-auto px-2 pb-2 scrollbar-thin">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-12" style={{ color: 'var(--text-muted)' }}>
            <Loader2 size={24} className="animate-spin mb-2" />
            <span className="text-sm">Loading GIFs...</span>
          </div>
        ) : gifs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12" style={{ color: 'var(--text-muted)' }}>
            <span className="text-3xl mb-2">🔍</span>
            <span className="text-sm">No GIFs found for &ldquo;{search}&rdquo;</span>
          </div>
        ) : (
          <div className="columns-2 gap-1.5 [column-fill:_balance]">
            {gifs.map((gif) => (
              <button
                key={gif.id}
                onClick={() => {
                  onSelect(gif.url, gif.title);
                  onClose();
                }}
                className="relative w-full mb-1.5 rounded-md overflow-hidden group cursor-pointer hover:ring-2 hover:ring-[var(--brand)] transition-all break-inside-avoid inline-block"
                style={{ aspectRatio: `${gif.width} / ${gif.height}` }}
              >
                <img
                  src={gif.previewUrl}
                  alt={gif.title}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end">
                  <span className="text-white text-[11px] font-medium p-1.5 leading-tight truncate w-full">
                    {gif.title}
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
