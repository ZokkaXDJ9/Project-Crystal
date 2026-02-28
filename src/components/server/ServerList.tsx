/* ═══════════════════════════════════════════════════════
   Server List – leftmost icon bar
   ═══════════════════════════════════════════════════════ */

import React, { useState, useCallback } from 'react';
import clsx from 'clsx';
import { MessageCircle, Plus, Compass, Download, Settings, Pencil, Trash2, Copy, Bell, BellOff, Eye, LogOut } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { InputModal } from '../ui/InputModal';
import { ConfirmModal } from '../ui/InputModal';
import { useContextMenu, ContextMenu } from '../ui/ContextMenu';

export const ServerList: React.FC = () => {
  const servers = useStore((s) => s.servers);
  const activeServerId = useStore((s) => s.activeServerId);
  const activeView = useStore((s) => s.activeView);
  const setActiveServer = useStore((s) => s.setActiveServer);
  const goToDmView = useStore((s) => s.goToDmView);
  const createServer = useStore((s) => s.createServer);
  const getUnreadCount = useStore((s) => s.getUnreadCount);
  const getMentionCount = useStore((s) => s.getMentionCount);
  const channels = useStore((s) => s.channels);
  const categories = useStore((s) => s.categories);
  // Subscribe to messages & read timestamps so badges re-render reactively
  const messages = useStore((s) => s.messages);
  const lastReadTimestamps = useStore((s) => s.lastReadTimestamps);

  const [hovered, setHovered] = useState<string | null>(null);
  const [showCreateServer, setShowCreateServer] = useState(false);
  const [deletingServer, setDeletingServer] = useState<{ id: string; name: string } | null>(null);
  const ctxMenu = useContextMenu();
  const toggleServerSettings = useStore((s) => s.toggleServerSettings);
  const deleteServer = useStore((s) => s.deleteServer);
  const markChannelRead = useStore((s) => s.markChannelRead);

  const handleServerContext = useCallback((e: React.MouseEvent, serverId: string, serverName: string) => {
    ctxMenu.open(e, [
      {
        items: [
          {
            id: 'mark-read', label: 'Mark As Read', icon: <Eye size={16} />,
            onClick: () => {
              // Mark all text channels as read
              const srv = servers[serverId];
              if (!srv) return;
              for (const catId of srv.categoryIds) {
                const cat = categories[catId];
                if (!cat) continue;
                for (const chId of cat.channelIds) {
                  const ch = channels[chId];
                  if (ch?.type === 'text') markChannelRead(chId);
                }
              }
            },
          },
        ],
      },
      {
        items: [
          { id: 'settings', label: 'Server Settings', icon: <Settings size={16} />, onClick: () => { setActiveServer(serverId); toggleServerSettings(); } },
          { id: 'copy-id', label: 'Copy Server ID', icon: <Copy size={16} />, onClick: () => navigator.clipboard.writeText(serverId) },
        ],
      },
      {
        items: [
          { id: 'delete', label: 'Delete Server', icon: <Trash2 size={16} />, danger: true, onClick: () => setDeletingServer({ id: serverId, name: serverName }) },
        ],
      },
    ]);
  }, [ctxMenu, servers, categories, channels]);

  const getServerUnread = (serverId: string): number => {
    const server = servers[serverId];
    if (!server) return 0;
    let total = 0;
    for (const catId of server.categoryIds) {
      const cat = categories[catId];
      if (!cat) continue;
      for (const chId of cat.channelIds) {
        const ch = channels[chId];
        if (ch?.type === 'text') total += getUnreadCount(chId);
      }
    }
    return total;
  };

  const getServerMentions = (serverId: string): number => {
    const server = servers[serverId];
    if (!server) return 0;
    let total = 0;
    for (const catId of server.categoryIds) {
      const cat = categories[catId];
      if (!cat) continue;
      for (const chId of cat.channelIds) {
        const ch = channels[chId];
        if (ch?.type === 'text') total += getMentionCount(chId);
      }
    }
    return total;
  };

  return (
    <div
      className="flex flex-col items-center w-[72px] py-3 gap-2 overflow-y-auto scrollbar-thin shrink-0"
      style={{ backgroundColor: 'var(--bg-tertiary)' }}
    >
      {/* DM / Home button */}
      <ServerIcon
        active={activeView === 'dm'}
        hovered={hovered === 'home'}
        onHover={(h) => setHovered(h ? 'home' : null)}
        onClick={goToDmView}
        tooltip="Direct Messages"
        isHome
      >
        <MessageCircle size={24} />
      </ServerIcon>

      <div className="w-8 h-[2px] rounded-full mx-auto" style={{ backgroundColor: 'var(--border-subtle)' }} />

      {/* Servers */}
      {Object.values(servers).map((server) => {
        const unread = getServerUnread(server.id);
        const mentions = getServerMentions(server.id);
        return (
          <ServerIcon
            key={server.id}
            active={activeServerId === server.id}
            hovered={hovered === server.id}
            onHover={(h) => setHovered(h ? server.id : null)}
            onClick={() => setActiveServer(server.id)}
            onContextMenu={(e) => handleServerContext(e, server.id, server.name)}
            tooltip={server.name}
            unreadCount={unread}
            mentionCount={mentions}
          >
            <span className="text-lg">{server.icon}</span>
          </ServerIcon>
        );
      })}

      <div className="w-8 h-[2px] rounded-full mx-auto" style={{ backgroundColor: 'var(--border-subtle)' }} />

      {/* Add server */}
      <ServerIcon
        active={false}
        hovered={hovered === 'add'}
        onHover={(h) => setHovered(h ? 'add' : null)}
        onClick={() => setShowCreateServer(true)}
        tooltip="Add a Server"
        isGreen
      >
        <Plus size={24} />
      </ServerIcon>

      {/* Explore */}
      <ServerIcon
        active={false}
        hovered={hovered === 'explore'}
        onHover={(h) => setHovered(h ? 'explore' : null)}
        onClick={() => {}}
        tooltip="Explore Servers"
        isGreen
      >
        <Compass size={24} />
      </ServerIcon>

      {/* Download/app button at bottom */}
      <div className="mt-auto">
        <ServerIcon
          active={false}
          hovered={hovered === 'download'}
          onHover={(h) => setHovered(h ? 'download' : null)}
          onClick={() => {}}
          tooltip="Download Apps"
          isGreen
        >
          <Download size={20} />
        </ServerIcon>
      </div>

      {/* Create server modal */}
      <InputModal
        open={showCreateServer}
        onClose={() => setShowCreateServer(false)}
        title="Create a Server"
        label="Server Name"
        placeholder="My Awesome Server"
        confirmText="Create"
        onConfirm={(name) => createServer(name, '✨')}
      />

      {/* Delete server confirmation */}
      <ConfirmModal
        open={!!deletingServer}
        onClose={() => setDeletingServer(null)}
        title="Delete Server"
        description={`Are you sure you want to delete ${deletingServer?.name ?? ''}? This cannot be undone.`}
        confirmText="Delete Server"
        danger
        onConfirm={() => {
          if (deletingServer) deleteServer(deletingServer.id);
        }}
      />

      {/* Context menu */}
      {ctxMenu.menu && <ContextMenu state={ctxMenu.menu} onClose={ctxMenu.close} />}
    </div>
  );
};

/* ── Single Server Icon ────────────────────────────── */
interface ServerIconProps {
  children: React.ReactNode;
  active: boolean;
  hovered: boolean;
  onHover: (h: boolean) => void;
  onClick: () => void;
  onContextMenu?: (e: React.MouseEvent) => void;
  tooltip: string;
  isHome?: boolean;
  isGreen?: boolean;
  unreadCount?: number;
  mentionCount?: number;
}

const ServerIcon: React.FC<ServerIconProps> = ({
  children, active, hovered, onHover, onClick, onContextMenu, tooltip, isHome, isGreen, unreadCount, mentionCount,
}) => {
  const borderRadius = active || hovered ? '35%' : '50%';
  const bg = active
    ? isHome ? 'var(--brand)' : 'var(--brand)'
    : hovered
      ? isGreen ? 'var(--green)' : 'var(--brand)'
      : 'var(--bg-primary)';
  const color = active || hovered ? 'white' : isGreen ? 'var(--green)' : 'var(--text-primary)';

  const hasUnread = (unreadCount ?? 0) > 0;
  const hasMention = (mentionCount ?? 0) > 0;
  const pillHeight = active ? 40 : hovered ? 20 : hasUnread ? 8 : 0;

  return (
    <div className="relative group w-full flex items-center justify-center" onMouseEnter={() => onHover(true)} onMouseLeave={() => onHover(false)} onContextMenu={onContextMenu}>
      {/* Activity pill */}
      <div
        className="absolute left-0 w-[4px] rounded-r-full transition-all duration-200 z-10"
        style={{
          height: pillHeight,
          backgroundColor: 'var(--text-primary)',
          top: '50%',
          transform: 'translateY(-50%)',
          opacity: pillHeight > 0 ? 1 : 0,
        }}
      />

      {/* Icon wrapper – keeps badge visible outside the clipped circle */}
      <div className="relative">
        <button
          onClick={onClick}
          className="relative flex items-center justify-center w-12 h-12 transition-all duration-200 overflow-hidden"
          style={{ borderRadius, backgroundColor: bg, color }}
          aria-label={tooltip}
        >
          {children}
        </button>

        {/* Mention badge – red, only shows for @mentions */}
        {hasMention && !active && (
          <div className="absolute -bottom-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--red)] text-white text-[11px] font-bold flex items-center justify-center border-2 z-20 pointer-events-none" style={{ borderColor: 'var(--bg-tertiary)' }}>
            {mentionCount! > 99 ? '99+' : mentionCount}
          </div>
        )}
      </div>

      {/* Tooltip */}
      {hovered && (
        <div className="absolute left-full ml-3 px-3 py-1.5 rounded-md shadow-lg text-sm font-medium whitespace-nowrap z-50 bg-dc-floating text-dc-primary animate-fade-in" style={{ border: '1px solid var(--border-subtle)' }}>
          {tooltip}
        </div>
      )}
    </div>
  );
};
