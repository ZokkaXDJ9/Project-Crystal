/* ═══════════════════════════════════════════════════════
   StatusIcon – consistent status indicator
   Used by Avatar, StatusPicker, popups, modals, etc.
   ═══════════════════════════════════════════════════════ */

import React from 'react';
import type { PresenceStatus } from '@/types';

const STATUS_COLORS: Record<PresenceStatus, string> = {
  online: 'var(--status-online)',
  idle: 'var(--status-idle)',
  dnd: 'var(--status-dnd)',
  offline: 'var(--status-offline)',
};

interface StatusIconProps {
  status: PresenceStatus;
  /** Size in pixels (default 10) */
  size?: number;
  /** Background color behind the icon for cut-out effects (default: var(--bg-secondary)) */
  bgColor?: string;
}

/**
 * Renders a status icon using CSS divs.
 * - Online: solid green circle
 * - Idle: yellow circle with a crescent cut-out (moon shape)
 * - DND: red circle with a white horizontal bar
 * - Offline: grey circle with a hollow center
 */
export const StatusIcon: React.FC<StatusIconProps> = ({ status, size = 10, bgColor = 'var(--bg-secondary)' }) => {
  const color = STATUS_COLORS[status];

  return (
    <div
      className="relative shrink-0 rounded-full"
      style={{ width: size, height: size, backgroundColor: color }}
    >
      {status === 'idle' && (
        <div
          className="absolute rounded-full"
          style={{
            width: size * 0.6,
            height: size * 0.6,
            top: 0,
            left: 0,
            backgroundColor: bgColor,
          }}
        />
      )}
      {status === 'dnd' && (
        <div
          className="absolute rounded-sm"
          style={{
            width: size * 0.5,
            height: size * 0.2,
            minHeight: 2,
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            backgroundColor: bgColor,
          }}
        />
      )}
      {status === 'offline' && (
        <div
          className="absolute rounded-full"
          style={{
            width: size * 0.5,
            height: size * 0.5,
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            backgroundColor: bgColor,
          }}
        />
      )}
    </div>
  );
};
