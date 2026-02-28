/* Avatar with presence indicator */

import React from 'react';
import clsx from 'clsx';
import type { PresenceStatus } from '@/types';
import { getInitials } from '@/lib/utils';
import { StatusIcon } from './StatusIcon';

interface AvatarProps {
  name: string;
  color: string;
  size?: number;
  status?: PresenceStatus;
  isBot?: boolean;
  className?: string;
  /** URL of an uploaded avatar image */
  avatarUrl?: string;
  /** Color behind the status dot border – should match parent bg (default: var(--bg-secondary)) */
  statusBorderColor?: string;
}



export const Avatar: React.FC<AvatarProps> = ({ name, color, size = 40, status, isBot, className, avatarUrl, statusBorderColor = 'var(--bg-secondary)' }) => {
  const initials = getInitials(name);
  // Scale the dot proportionally: ~25% of avatar size, with sensible min/max
  const dotSize = Math.max(10, Math.round(size * 0.25));
  const borderW = Math.max(2, Math.round(size * 0.04));

  return (
    <div className={clsx('relative shrink-0', className)} style={{ width: size, height: size }}>
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt={name}
          className="rounded-full object-cover select-none"
          style={{ width: size, height: size }}
          draggable={false}
        />
      ) : (
        <div
          className="rounded-full flex items-center justify-center text-white font-semibold select-none"
          style={{
            width: size,
            height: size,
            backgroundColor: color,
            fontSize: size * 0.38,
            lineHeight: 1,
          }}
        >
          {isBot ? '🤖' : initials}
        </div>
      )}
      {status && (
        <div
          className="absolute flex items-center justify-center"
          style={{
            width: dotSize,
            height: dotSize,
            bottom: -borderW,
            right: -borderW,
            borderRadius: '50%',
            backgroundColor: statusBorderColor,
            boxShadow: `0 0 0 ${borderW}px ${statusBorderColor}`,
          }}
        >
          <StatusIcon status={status} size={dotSize} bgColor={statusBorderColor} />
        </div>
      )}
    </div>
  );
};
