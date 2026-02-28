/* ═══════════════════════════════════════════════════════
   DM Member Panel – member list for group DMs,
   profile overview for 1-on-1 DMs
   ═══════════════════════════════════════════════════════ */

import React, { useState, useCallback, useRef } from 'react';
import { Crown, Users } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { Avatar } from '../ui/Avatar';
import { UserProfilePopup } from '../user/UserProfilePopup';
import { FullProfileModal } from '../user/FullProfileModal';
import { useContextMenu, ContextMenu } from '../ui/ContextMenu';
import { buildUserContextSections } from '../user/UserContextMenu';

export const DmMemberPanel: React.FC = () => {
  const activeDmId = useStore((s) => s.activeDmId);
  const dms = useStore((s) => s.dms);
  const users = useStore((s) => s.users);
  const currentUserId = useStore((s) => s.currentUserId);
  const showMemberList = useStore((s) => s.showMemberList);

  if (!showMemberList || !activeDmId) return null;

  const dm = dms[activeDmId];
  if (!dm) return null;

  if (dm.type === 'dm') {
    // 1-on-1 DM: show profile overview of the other user
    const otherId = dm.participantIds.find((id) => id !== currentUserId);
    if (!otherId) return null;
    return <DmProfileOverview userId={otherId} />;
  }

  // Group DM: show member list
  return <GroupDmMemberList participantIds={dm.participantIds} />;
};

/* ── Profile overview for 1-on-1 DMs ──────────────── */
const DmProfileOverview: React.FC<{ userId: string }> = ({ userId }) => {
  const user = useStore((s) => s.users[userId]);
  const friends = useStore((s) => s.friends);
  const [showFull, setShowFull] = useState(false);

  if (!user) return null;

  const isFriend = friends.includes(userId);

  const statusColors: Record<string, string> = {
    online: '#3ba55c',
    idle: '#faa61a',
    dnd: '#ed4245',
    offline: '#747f8d',
  };

  return (
    <div
      className="w-60 shrink-0 overflow-y-auto py-4 px-3 scrollbar-thin"
      style={{ backgroundColor: 'var(--bg-secondary)' }}
    >
      {/* Banner area */}
      <div
        className="h-16 rounded-t-lg"
        style={{ backgroundColor: user.avatarColor }}
      />

      {/* Avatar + name */}
      <div className="relative -mt-8 flex flex-col items-center pb-3 border-b border-dc">
        <div className="cursor-pointer" onClick={() => setShowFull(true)}>
          <Avatar
            name={user.displayName}
            color={user.avatarColor}
            size={64}
            status={user.status}
            isBot={user.isBot}
            avatarUrl={user.avatarUrl}
          />
        </div>
        <div
          className="text-base font-semibold text-dc-primary mt-2 cursor-pointer hover:underline"
          onClick={() => setShowFull(true)}
        >
          {user.displayName}
          {user.isBot && (
            <span className="ml-1 text-[10px] px-1 py-0.5 rounded font-medium" style={{ backgroundColor: 'var(--brand)', color: 'white' }}>
              BOT
            </span>
          )}
        </div>
        {user.customStatus && (
          <div className="text-xs text-dc-muted mt-0.5">{user.customStatus}</div>
        )}
        <div className="flex items-center gap-1.5 mt-1">
          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: statusColors[user.status] }} />
          <span className="text-xs text-dc-secondary capitalize">{user.status}</span>
        </div>
      </div>

      {/* Info section */}
      <div className="pt-3 space-y-3">
        {user.bio && (
          <div>
            <div className="text-[11px] font-semibold text-dc-muted uppercase mb-1">About Me</div>
            <p className="text-sm text-dc-primary">{user.bio}</p>
          </div>
        )}

        <div>
          <div className="text-[11px] font-semibold text-dc-muted uppercase mb-1">Relationship</div>
          <p className="text-sm text-dc-secondary">
            {isFriend ? '✓ Friends' : 'Not friends'}
          </p>
        </div>

        {user.pronouns && (
          <div>
            <div className="text-[11px] font-semibold text-dc-muted uppercase mb-1">Pronouns</div>
            <p className="text-sm text-dc-secondary">{user.pronouns}</p>
          </div>
        )}
      </div>

      {showFull && (
        <FullProfileModal userId={userId} onClose={() => setShowFull(false)} />
      )}
    </div>
  );
};

/* ── Member list for group DMs ────────────────────── */
const GroupDmMemberList: React.FC<{ participantIds: string[] }> = ({ participantIds }) => {
  const users = useStore((s) => s.users);

  const online = participantIds.filter((id) => users[id]?.status !== 'offline');
  const offline = participantIds.filter((id) => users[id]?.status === 'offline');

  return (
    <div
      className="w-60 shrink-0 overflow-y-auto py-4 px-2 scrollbar-thin"
      style={{ backgroundColor: 'var(--bg-secondary)' }}
    >
      {/* Online section */}
      <div className="text-[11px] font-semibold uppercase tracking-[0.02em] text-dc-muted px-2 mt-1 mb-1">
        Members — {participantIds.length}
      </div>
      {online.map((uid) => {
        const user = users[uid];
        if (!user) return null;
        return <DmMemberRow key={uid} user={user} />;
      })}
      {offline.map((uid) => {
        const user = users[uid];
        if (!user) return null;
        return <DmMemberRow key={uid} user={user} offline />;
      })}
    </div>
  );
};

/* ── Single member row ────────────────────────────── */
const DmMemberRow: React.FC<{
  user: { id: string; displayName: string; avatarColor: string; status: 'online' | 'idle' | 'dnd' | 'offline'; customStatus?: string; isBot?: boolean; avatarUrl?: string };
  offline?: boolean;
}> = ({ user, offline }) => {
  const [profileRect, setProfileRect] = useState<{ top: number; left: number; bottom: number } | null>(null);
  const [showFullProfile, setShowFullProfile] = useState(false);
  const ctxMenu = useContextMenu();
  const rowRef = useRef<HTMLDivElement>(null);

  const handleClick = useCallback(() => {
    if (rowRef.current) {
      const rect = rowRef.current.getBoundingClientRect();
      setProfileRect({ top: rect.top, left: rect.left, bottom: rect.bottom });
    }
  }, []);

  const handleContext = useCallback((e: React.MouseEvent) => {
    const sections = buildUserContextSections({
      userId: user.id,
      onProfile: () => setShowFullProfile(true),
      onOpenNote: () => setShowFullProfile(true),
    });
    ctxMenu.open(e, sections);
  }, [user, ctxMenu]);

  return (
    <>
      <div
        ref={rowRef}
        className="flex items-center gap-3 px-2 py-1 rounded hover:bg-dc-hover transition-colors cursor-pointer group"
        style={{ opacity: offline ? 0.4 : 1 }}
        onClick={handleClick}
        onContextMenu={handleContext}
      >
        <Avatar
          name={user.displayName}
          color={user.avatarColor}
          size={32}
          status={user.status}
          isBot={user.isBot}
          avatarUrl={user.avatarUrl}
        />
        <div className="min-w-0 flex-1">
          <div className="text-sm font-medium truncate text-dc-primary">
            {user.displayName}
            {user.isBot && (
              <span className="ml-1 text-[10px] px-1 py-0.5 rounded font-medium" style={{ backgroundColor: 'var(--brand)', color: 'white' }}>
                BOT
              </span>
            )}
          </div>
          {user.customStatus && (
            <div className="text-[11px] text-dc-muted truncate">{user.customStatus}</div>
          )}
        </div>
      </div>
      {/* Small profile popup (left-click) */}
      {profileRect && (
        <UserProfilePopup
          userId={user.id}
          anchorRect={profileRect}
          onClose={() => setProfileRect(null)}
        />
      )}
      {/* Full profile modal (context menu) */}
      {showFullProfile && (
        <FullProfileModal
          userId={user.id}
          onClose={() => setShowFullProfile(false)}
        />
      )}
      {ctxMenu.menu && <ContextMenu state={ctxMenu.menu} onClose={ctxMenu.close} />}
    </>
  );
};
