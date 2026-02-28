/* ═══════════════════════════════════════════════════════
   ContextMenu – right-click context menu
   ═══════════════════════════════════════════════════════ */

import React, { useEffect, useRef, useState, useCallback } from 'react';
import clsx from 'clsx';
import { ChevronRight } from 'lucide-react';

/* ── Types ── */
export interface ContextMenuItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  danger?: boolean;
  disabled?: boolean;
  /** Keyboard shortcut text shown right-aligned */
  shortcut?: string;
  onClick?: () => void;
  /** Submenu items – when set, hovering shows a flyout */
  subItems?: ContextMenuItem[];
}

export interface ContextMenuSection {
  items: ContextMenuItem[];
}

interface ContextMenuState {
  x: number;
  y: number;
  sections: ContextMenuSection[];
}

/* ── Hook: useContextMenu ── */
export function useContextMenu() {
  const [menu, setMenu] = useState<ContextMenuState | null>(null);

  const open = useCallback((e: React.MouseEvent, sections: ContextMenuSection[]) => {
    e.preventDefault();
    e.stopPropagation();
    setMenu({ x: e.clientX, y: e.clientY, sections });
  }, []);

  const close = useCallback(() => setMenu(null), []);

  return { menu, open, close };
}

/* ── Component: ContextMenu ── */
interface ContextMenuProps {
  state: ContextMenuState;
  onClose: () => void;
}

export const ContextMenu: React.FC<ContextMenuProps> = ({ state, onClose }) => {
  const menuRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x: state.x, y: state.y });
  const [activeIndex, setActiveIndex] = useState(-1);
  const [hoveredSubmenu, setHoveredSubmenu] = useState<string | null>(null);

  // All flat items for keyboard navigation
  const allItems = state.sections.flatMap((s) => s.items);

  // Position adjustment so menu stays in viewport
  useEffect(() => {
    if (!menuRef.current) return;
    const rect = menuRef.current.getBoundingClientRect();
    let { x, y } = state;
    if (x + rect.width > window.innerWidth - 8) x = window.innerWidth - rect.width - 8;
    if (y + rect.height > window.innerHeight - 8) y = window.innerHeight - rect.height - 8;
    if (x < 8) x = 8;
    if (y < 8) y = 8;
    setPos({ x, y });
  }, [state]);

  // Close on outside click or right-click elsewhere
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleContext = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleScroll = () => onClose();
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { onClose(); return; }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => {
          let next = i + 1;
          while (next < allItems.length && allItems[next].disabled) next++;
          return next < allItems.length ? next : i;
        });
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) => {
          let next = i - 1;
          while (next >= 0 && allItems[next].disabled) next--;
          return next >= 0 ? next : i;
        });
      }
      if (e.key === 'Enter' && activeIndex >= 0 && activeIndex < allItems.length) {
        const item = allItems[activeIndex];
        if (!item.disabled && item.onClick) {
          item.onClick();
          onClose();
        }
      }
    };

    document.addEventListener('mousedown', handleClick);
    document.addEventListener('contextmenu', handleContext);
    document.addEventListener('scroll', handleScroll, true);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('contextmenu', handleContext);
      document.removeEventListener('scroll', handleScroll, true);
      document.removeEventListener('keydown', handleKey);
    };
  }, [onClose, allItems, activeIndex]);

  let flatIdx = -1;

  return (
    <div className="context-menu-overlay" style={{ position: 'fixed', inset: 0, zIndex: 9999 }}>
      <div
        ref={menuRef}
        className="context-menu"
        style={{
          position: 'fixed',
          left: pos.x,
          top: pos.y,
        }}
      >
        {state.sections.map((section, si) => (
          <React.Fragment key={si}>
            {si > 0 && <div className="context-menu-separator" />}
            {section.items.map((item) => {
              flatIdx++;
              const idx = flatIdx;
              const hasSubmenu = item.subItems && item.subItems.length > 0;
              return (
                <div key={item.id} className="relative" onMouseEnter={() => { setActiveIndex(idx); if (hasSubmenu) setHoveredSubmenu(item.id); }} onMouseLeave={() => { setActiveIndex(-1); if (hasSubmenu) setHoveredSubmenu(null); }}>
                  <button
                    className={clsx(
                      'context-menu-item',
                      item.danger && 'context-menu-item--danger',
                      item.disabled && 'context-menu-item--disabled',
                      (activeIndex === idx || hoveredSubmenu === item.id) && 'context-menu-item--active',
                    )}
                    onClick={() => {
                      if (!item.disabled && item.onClick && !hasSubmenu) {
                        item.onClick();
                        onClose();
                      }
                    }}
                    disabled={item.disabled}
                  >
                    {item.icon && <span className="context-menu-icon">{item.icon}</span>}
                    <span className="flex-1 text-left">{item.label}</span>
                    {hasSubmenu && <ChevronRight size={14} className="text-dc-muted ml-1" />}
                    {item.shortcut && !hasSubmenu && <span className="context-menu-shortcut">{item.shortcut}</span>}
                  </button>
                  {/* Submenu flyout */}
                  {hasSubmenu && hoveredSubmenu === item.id && (
                    <SubmenuFlyout items={item.subItems!} onClose={onClose} />
                  )}
                </div>
              );
            })}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};

/* ── Submenu flyout ── */
const SubmenuFlyout: React.FC<{ items: ContextMenuItem[]; onClose: () => void }> = ({ items, onClose }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [side, setSide] = useState<'right' | 'left'>('right');

  useEffect(() => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    if (rect.right > window.innerWidth - 8) setSide('left');
  }, []);

  return (
    <div
      ref={ref}
      className="context-menu absolute top-0"
      style={side === 'right' ? { left: '100%', marginLeft: 2 } : { right: '100%', marginRight: 2 }}
    >
      {items.map((sub) => (
        <button
          key={sub.id}
          className={clsx(
            'context-menu-item',
            sub.danger && 'context-menu-item--danger',
            sub.disabled && 'context-menu-item--disabled',
          )}
          onClick={() => {
            if (!sub.disabled && sub.onClick) {
              sub.onClick();
              onClose();
            }
          }}
          disabled={sub.disabled}
        >
          {sub.icon && <span className="context-menu-icon">{sub.icon}</span>}
          <span className="flex-1 text-left">{sub.label}</span>
        </button>
      ))}
    </div>
  );
};
