/* ═══════════════════════════════════════════════════════
   Member List – right sidebar
   ═══════════════════════════════════════════════════════ */

import React, { useState, useCallback, useRef } from 'react';
import { Crown } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { Avatar } from '../ui/Avatar';
import { UserProfilePopup } from '../user/UserProfilePopup';
import { FullProfileModal } from '../user/FullProfileModal';
import { useContextMenu, ContextMenu } from '../ui/ContextMenu';
import { buildUserContextSections } from '../user/UserContextMenu';
import type { Role } from '@/types';

interface MemberListProps {
  /** When provided, only show members whose userId is in this set */
  participantIds?: string[];
}

export const MemberList: React.FC<MemberListProps> = ({ participantIds }) => {
  const activeServerId = useStore((s) => s.activeServerId);
  const members = useStore((s) => s.members);
  const users = useStore((s) => s.users);
  const roles = useStore((s) => s.roles);
  const showMemberList = useStore((s) => s.showMemberList);

  if (!showMemberList || !activeServerId) return null;

  // Get members of this server, optionally filtered to thread/post participants
  const participantSet = participantIds ? new Set(participantIds) : null;
  const serverMembers = Object.values(members).filter(
    (m) => m.serverId === activeServerId && (!participantSet || participantSet.has(m.userId)),
  );
  const serverRoles = Object.values(roles)
    .filter((r) => r.serverId === activeServerId && r.name !== '@everyone')
    .sort((a, b) => b.position - a.position);

  // Group by highest role
  const grouped: Record<string, typeof serverMembers> = {};
  const noRole: typeof serverMembers = [];

  for (const member of serverMembers) {
    const highestRole = serverRoles.find((r) => member.roleIds.includes(r.id));
    if (highestRole) {
      if (!grouped[highestRole.id]) grouped[highestRole.id] = [];
      grouped[highestRole.id].push(member);
    } else {
      noRole.push(member);
    }
  }

  // Separate online/offline
  const isOnline = (userId: string) => {
    const u = users[userId];
    return u && u.status !== 'offline';
  };

  return (
    <div
      className="w-60 shrink-0 overflow-y-auto py-4 px-2 scrollbar-thin"
      style={{ backgroundColor: 'var(--bg-secondary)' }}
    >
      {serverRoles.map((role) => {
        const members2 = grouped[role.id];
        if (!members2 || members2.length === 0) return null;
        const onlineMembers = members2.filter((m) => isOnline(m.userId));
        const offlineMembers = members2.filter((m) => !isOnline(m.userId));
        return (
          <React.Fragment key={role.id}>
            {onlineMembers.length > 0 && (
              <RoleGroup role={role} members={onlineMembers} users={users} />
            )}
            {offlineMembers.length > 0 && (
              <RoleGroup role={role} members={offlineMembers} users={users} />
            )}
          </React.Fragment>
        );
      })}
      {noRole.length > 0 && (
        <RoleGroup role={null} members={noRole} users={users} />
      )}
    </div>
  );
};

interface RoleGroupProps {
  role: Role | null;
  members: Array<{ userId: string }>;
  users: Record<string, { id: string; displayName: string; avatarColor: string; status: 'online' | 'idle' | 'dnd' | 'offline'; customStatus?: string; isBot?: boolean }>;
}

const RoleGroup: React.FC<RoleGroupProps> = ({ role, members: membersList, users }) => {
  const online = membersList.filter((m) => users[m.userId]?.status !== 'offline');
  const offline = membersList.filter((m) => users[m.userId]?.status === 'offline');

  return (
    <>
      <div className="text-[11px] font-semibold uppercase tracking-[0.02em] text-dc-muted px-2 mt-4 mb-1">
        {role?.name ?? 'Online'} — {online.length}
      </div>
      {online.map((m) => {
        const user = users[m.userId];
        if (!user) return null;
        return <MemberRow key={m.userId} user={user} roleColor={role?.color} />;
      })}
      {offline.map((m) => {
        const user = users[m.userId];
        if (!user) return null;
        return <MemberRow key={m.userId} user={user} roleColor={role?.color} offline />;
      })}
    </>
  );
};

const MemberRow: React.FC<{
  user: { id: string; displayName: string; avatarColor: string; status: 'online' | 'idle' | 'dnd' | 'offline'; customStatus?: string; isBot?: boolean; avatarUrl?: string };
  roleColor?: string;
  offline?: boolean;
}> = ({ user, roleColor, offline }) => {
  const [profileRect, setProfileRect] = useState<{ top: number; left: number; bottom: number } | null>(null);
  const [showFullProfile, setShowFullProfile] = useState(false);
  const ctxMenu = useContextMenu();
  const activeServerId = useStore((s) => s.activeServerId);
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
      serverId: activeServerId ?? undefined,
    });
    ctxMenu.open(e, sections);
  }, [user, ctxMenu, activeServerId]);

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
          <div className="text-sm font-medium truncate" style={{ color: roleColor ?? 'var(--text-primary)' }}>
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
      {/* Full profile modal (context menu Profile / Add Note) */}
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
