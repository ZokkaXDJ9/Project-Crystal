/* ═══════════════════════════════════════════════════════
   Server Settings – modal with roles editor
   ═══════════════════════════════════════════════════════ */

import React, { useState, useRef, useCallback } from 'react';
import clsx from 'clsx';
import { Trash2, Plus, X, Smile, Upload, StickerIcon, Link2, GripVertical, Pencil } from 'lucide-react';
import { useStore, ServerInvite } from '@/store/useStore';
import { Modal } from '../ui/Modal';
import { ConfirmModal } from '../ui/InputModal';
import { Avatar } from '../ui/Avatar';
import { getStickerImageUrl } from '../pickers/StickerPicker';
import { PERMISSION_GROUPS, hasPermission } from '@/lib/permissions';
import { usePermissions } from '@/lib/usePermissions';
import type { Role } from '@/types';

type Tab = 'overview' | 'roles' | 'members' | 'emojis' | 'stickers' | 'invites';

export const ServerSettings: React.FC = () => {
  const show = useStore((s) => s.showServerSettings);
  const toggle = useStore((s) => s.toggleServerSettings);
  const activeServerId = useStore((s) => s.activeServerId);
  const server = useStore((s) => (activeServerId ? s.servers[activeServerId] : null));

  if (!show || !server || !activeServerId) return null;

  return (
    <Modal open={show} onClose={toggle} wide>
      <ServerSettingsInner serverId={activeServerId} serverName={server.name} />
    </Modal>
  );
};

const ServerSettingsInner: React.FC<{ serverId: string; serverName: string }> = ({ serverId, serverName }) => {
  const [tab, setTab] = useState<Tab>('overview');

  return (
    <div className="flex h-[70vh]">
      {/* Sidebar */}
      <div className="w-48 shrink-0 p-3 space-y-0.5 border-r border-dc bg-dc-secondary">
        <div className="text-[11px] font-semibold uppercase text-dc-muted px-2 py-1 mb-1">{serverName}</div>
        {(['overview', 'roles', 'members', 'emojis', 'stickers', 'invites'] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={clsx(
              'w-full text-left px-2 py-1.5 rounded text-sm capitalize transition-colors',
              tab === t ? 'bg-dc-selected text-dc-primary font-medium' : 'text-dc-secondary hover:bg-dc-hover'
            )}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6">
        {tab === 'overview' && <OverviewTab serverId={serverId} />}
        {tab === 'roles' && <RolesTab serverId={serverId} />}
        {tab === 'members' && <MembersTab serverId={serverId} />}
        {tab === 'emojis' && <EmojisTab serverId={serverId} />}
        {tab === 'stickers' && <StickersTab serverId={serverId} />}
        {tab === 'invites' && <InvitesTab serverId={serverId} />}
      </div>
    </div>
  );
};

/* ── Overview ──────────────────────────────────────── */
const OverviewTab: React.FC<{ serverId: string }> = ({ serverId }) => {
  const server = useStore((s) => s.servers[serverId]);
  const categories = useStore((s) => s.categories);
  const channels = useStore((s) => s.channels);
  const members = useStore((s) => s.members);
  const updateServer = useStore((s) => s.updateServer);
  const deleteServer = useStore((s) => s.deleteServer);
  const toggleServerSettings = useStore((s) => s.toggleServerSettings);
  const setRulesChannel = useStore((s) => s.setRulesChannel);

  const [serverName, setServerName] = useState(server?.name ?? '');
  const [serverIcon, setServerIcon] = useState(server?.icon ?? '');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  if (!server) return null;

  const serverCats = server.categoryIds.map((id) => categories[id]).filter(Boolean);
  const memberCount = Object.values(members).filter((m) => m.serverId === serverId).length;
  const channelCount = serverCats.reduce((a, c) => a + c.channelIds.length, 0);

  const hasChanges = serverName !== server.name || serverIcon !== server.icon;

  return (
    <div>
      <h3 className="text-xl font-bold text-dc-primary mb-4">Server Overview</h3>
      <div className="grid grid-cols-3 gap-4 mb-6">
        <StatCard label="Members" value={memberCount} />
        <StatCard label="Channels" value={channelCount} />
        <StatCard label="Categories" value={serverCats.length} />
      </div>

      {/* Edit server name / icon */}
      <div className="space-y-4 mb-6">
        <div>
          <label className="block text-xs font-semibold text-dc-muted uppercase mb-1">Server Name</label>
          <input
            type="text"
            value={serverName}
            onChange={(e) => setServerName(e.target.value)}
            className="w-full px-3 py-2 rounded bg-dc-input text-dc-primary text-sm outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-dc-muted uppercase mb-1">Server Icon (emoji)</label>
          <input
            type="text"
            value={serverIcon}
            onChange={(e) => setServerIcon(e.target.value)}
            maxLength={4}
            className="w-20 px-3 py-2 rounded bg-dc-input text-dc-primary text-lg outline-none text-center"
          />
        </div>
        {hasChanges && (
          <div className="flex gap-2">
            <button
              onClick={() => {
                updateServer(serverId, { name: serverName.trim() || server.name, icon: serverIcon || server.icon });
              }}
              className="px-4 py-1.5 rounded text-sm font-medium text-white bg-dc-brand hover:bg-dc-brand-hover transition-colors"
            >
              Save Changes
            </button>
            <button
              onClick={() => { setServerName(server.name); setServerIcon(server.icon); }}
              className="px-4 py-1.5 rounded text-sm font-medium text-dc-secondary hover:text-dc-primary transition-colors"
            >
              Reset
            </button>
          </div>
        )}
      </div>

      <div className="text-sm text-dc-muted mb-6">Server ID: {serverId}</div>

      {/* Rules Channel */}
      <div className="mb-6">
        <label className="block text-xs font-semibold text-dc-muted uppercase mb-1">Rules Channel</label>
        <p className="text-xs text-dc-muted mb-2">
          Designate a channel for your server's rules. It will be shown with a special icon.
        </p>
        <select
          value={server.rulesChannelId ?? ''}
          onChange={(e) => setRulesChannel(serverId, e.target.value || null)}
          className="w-full px-3 py-2 rounded bg-dc-input text-dc-primary text-sm outline-none cursor-pointer"
          style={{ appearance: 'auto' }}
        >
          <option value="">None</option>
          {serverCats.map((cat) =>
            cat.channelIds
              .map((chId) => channels[chId])
              .filter((ch) => ch && (ch.type === 'text' || ch.type === 'announcement'))
              .map((ch) => (
                <option key={ch.id} value={ch.id}>
                  #{ch.name} ({cat.name})
                </option>
              ))
          )}
        </select>
      </div>

      {/* Danger zone */}
      <div className="border-t border-dc pt-4">
        <h4 className="text-sm font-semibold text-[var(--red)] mb-2">Danger Zone</h4>
        <button
          onClick={() => setShowDeleteConfirm(true)}
          className="flex items-center gap-2 px-4 py-2 rounded text-sm font-medium text-[var(--red)] border border-[var(--red)] hover:bg-[rgba(237,66,69,0.1)] transition-colors"
        >
          <Trash2 size={16} /> Delete Server
        </button>
      </div>

      <ConfirmModal
        open={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        title="Delete Server"
        description={`Are you sure you want to delete "${server.name}"? This will remove all channels, messages, and roles. This action cannot be undone.`}
        confirmText="Delete Server"
        danger
        onConfirm={() => {
          toggleServerSettings();
          deleteServer(serverId);
        }}
      />
    </div>
  );
};

const StatCard: React.FC<{ label: string; value: number }> = ({ label, value }) => (
  <div className="rounded-lg p-4 bg-dc-secondary text-center">
    <div className="text-2xl font-bold text-dc-primary">{value}</div>
    <div className="text-xs text-dc-muted mt-1">{label}</div>
  </div>
);

/* ── Roles ─────────────────────────────────────────── */
const RolesTab: React.FC<{ serverId: string }> = ({ serverId }) => {
  const roles = useStore((s) => s.roles);
  const createRole = useStore((s) => s.createRole);
  const updateRole = useStore((s) => s.updateRole);
  const deleteRole = useStore((s) => s.deleteRole);
  const reorderRoles = useStore((s) => s.reorderRoles);

  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(null);
  const dragRoleRef = useRef<string | null>(null);
  const [dropRoleId, setDropRoleId] = useState<string | null>(null);

  const serverRoles = Object.values(roles)
    .filter((r) => r.serverId === serverId)
    .sort((a, b) => b.position - a.position);

  const selectedRole = selectedRoleId ? roles[selectedRoleId] : null;

  const handleRoleDragStart = (e: React.DragEvent, roleId: string) => {
    dragRoleRef.current = roleId;
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleRoleDragOver = (e: React.DragEvent, roleId: string) => {
    if (!dragRoleRef.current) return;
    e.preventDefault();
    setDropRoleId(roleId);
  };

  const handleRoleDrop = () => {
    if (!dragRoleRef.current || !dropRoleId || dragRoleRef.current === dropRoleId) {
      dragRoleRef.current = null;
      setDropRoleId(null);
      return;
    }
    const ids = serverRoles.map((r) => r.id);
    const srcIdx = ids.indexOf(dragRoleRef.current);
    const destIdx = ids.indexOf(dropRoleId);
    if (srcIdx === -1 || destIdx === -1) { dragRoleRef.current = null; setDropRoleId(null); return; }
    ids.splice(srcIdx, 1);
    ids.splice(destIdx, 0, dragRoleRef.current);
    reorderRoles(serverId, ids);
    dragRoleRef.current = null;
    setDropRoleId(null);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xl font-bold text-dc-primary">Roles</h3>
        <button
          onClick={() => createRole(serverId, 'New Role', '#99aab5')}
          className="flex items-center gap-1 px-3 py-1.5 rounded text-sm font-medium text-white transition-colors bg-dc-brand hover:bg-dc-brand-hover"
        >
          <Plus size={14} /> Create Role
        </button>
      </div>

      <p className="text-xs text-dc-muted mb-3">Drag roles to reorder. Higher roles inherit permissions from lower roles. Members get the combined permissions of all their roles.</p>

      <div className="flex gap-4">
        {/* Role list */}
        <div className="w-48 shrink-0 space-y-1">
          {serverRoles.map((role) => (
            <button
              key={role.id}
              onClick={() => setSelectedRoleId(role.id)}
              draggable={role.name !== '@everyone'}
              onDragStart={(e) => handleRoleDragStart(e, role.id)}
              onDragOver={(e) => handleRoleDragOver(e, role.id)}
              onDrop={handleRoleDrop}
              onDragEnd={() => { dragRoleRef.current = null; setDropRoleId(null); }}
              className={clsx(
                'w-full flex items-center gap-2 px-2 py-1.5 rounded text-sm transition-colors text-left',
                selectedRoleId === role.id ? 'bg-dc-selected text-dc-primary' : 'text-dc-secondary hover:bg-dc-hover',
                dropRoleId === role.id && 'border-t-2 border-[var(--brand)]',
              )}
            >
              {role.name !== '@everyone' && <GripVertical size={12} className="text-dc-muted shrink-0 cursor-grab" />}
              <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: role.color }} />
              <span className="truncate">{role.name}</span>
            </button>
          ))}
        </div>

        {/* Role editor */}
        {selectedRole && (
          <div className="flex-1 space-y-4 max-h-[55vh] overflow-y-auto pr-2 scrollbar-thin">
            <div>
              <label className="block text-xs font-semibold text-dc-muted uppercase mb-1">Role Name</label>
              <input
                type="text"
                value={selectedRole.name}
                onChange={(e) => updateRole(selectedRole.id, { name: e.target.value })}
                className="w-full px-3 py-2 rounded bg-dc-input text-dc-primary text-sm outline-none"
                disabled={selectedRole.name === '@everyone'}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-dc-muted uppercase mb-1">Color</label>
              <input
                type="color"
                value={selectedRole.color}
                onChange={(e) => updateRole(selectedRole.id, { color: e.target.value })}
                className="w-10 h-10 rounded cursor-pointer"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-dc-muted uppercase mb-2">Permissions</label>
              {PERMISSION_GROUPS.map((group) => (
                <div key={group.label} className="mb-4">
                  <div className="text-[11px] font-semibold text-dc-muted uppercase tracking-wide mb-1.5 pb-1 border-b border-dc">{group.label}</div>
                  <div className="space-y-1">
                    {group.bits.map(({ bit, label, description }) => {
                      const allowed = hasPermission(selectedRole.permissions, bit);
                      return (
                        <div key={bit} className="flex items-center justify-between py-1">
                          <div className="flex-1 mr-3">
                            <span className="text-sm text-dc-primary">{label}</span>
                            {description && <p className="text-[11px] text-dc-muted mt-0.5 leading-tight">{description}</p>}
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => {
                                if (!allowed) updateRole(selectedRole.id, { permissions: ((selectedRole.permissions | bit) >>> 0) });
                              }}
                              className={clsx('px-2 py-0.5 rounded text-[11px] font-medium transition-colors', allowed ? 'bg-[#3ba55c] text-white' : 'bg-dc-hover text-dc-muted hover:text-dc-primary')}
                            >✓</button>
                            <button
                              onClick={() => {
                                if (allowed) updateRole(selectedRole.id, { permissions: ((selectedRole.permissions & ~bit) >>> 0) });
                              }}
                              className={clsx('px-2 py-0.5 rounded text-[11px] font-medium transition-colors', !allowed ? 'bg-[var(--red)] text-white' : 'bg-dc-hover text-dc-muted hover:text-dc-primary')}
                            >✕</button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {selectedRole.name !== '@everyone' && (
              <button
                onClick={() => { deleteRole(selectedRole.id); setSelectedRoleId(null); }}
                className="flex items-center gap-1 px-3 py-1.5 rounded text-sm text-[var(--red)] hover:bg-[rgba(237,66,69,0.1)] transition-colors"
              >
                <Trash2 size={14} /> Delete Role
              </button>
            )}
          </div>
        )}

        {!selectedRole && (
          <div className="flex-1 flex items-center justify-center text-dc-muted text-sm">
            Select a role to edit
          </div>
        )}
      </div>
    </div>
  );
};

/* ── Members ───────────────────────────────────────── */
const MembersTab: React.FC<{ serverId: string }> = ({ serverId }) => {
  const members = useStore((s) => s.members);
  const users = useStore((s) => s.users);
  const roles = useStore((s) => s.roles);
  const assignRole = useStore((s) => s.assignRole);
  const removeRole = useStore((s) => s.removeRole);

  const serverMembers = Object.values(members).filter((m) => m.serverId === serverId);
  const serverRoles = Object.values(roles)
    .filter((r) => r.serverId === serverId && r.name !== '@everyone')
    .sort((a, b) => b.position - a.position);

  return (
    <div>
      <h3 className="text-xl font-bold text-dc-primary mb-4">Members ({serverMembers.length})</h3>
      <div className="space-y-2">
        {serverMembers.map((member) => {
          const user = users[member.userId];
          if (!user) return null;
          return (
            <div key={member.id} className="flex items-center gap-3 p-3 rounded-lg bg-dc-secondary">
              <Avatar name={user.displayName} color={user.avatarColor} size={36} status={user.status} isBot={user.isBot} />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-dc-primary">{user.displayName}</div>
                <div className="text-[11px] text-dc-muted">@{user.username}</div>
              </div>
              <div className="flex flex-wrap gap-1">
                {member.roleIds
                  .map((rid) => roles[rid])
                  .filter((r) => r && r.name !== '@everyone')
                  .map((role) => (
                    <span
                      key={role.id}
                      className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-medium bg-dc-hover cursor-pointer group/role"
                      onClick={() => removeRole(serverId, member.userId, role.id)}
                    >
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: role.color }} />
                      {role.name}
                      <X size={10} className="opacity-0 group-hover/role:opacity-100 text-dc-muted" />
                    </span>
                  ))}
                {/* Add role dropdown */}
                <RoleAssignDropdown
                  serverRoles={serverRoles}
                  memberRoleIds={member.roleIds}
                  onAssign={(roleId) => assignRole(serverId, member.userId, roleId)}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const RoleAssignDropdown: React.FC<{
  serverRoles: Role[];
  memberRoleIds: string[];
  onAssign: (roleId: string) => void;
}> = ({ serverRoles, memberRoleIds, onAssign }) => {
  const [open, setOpen] = useState(false);
  const available = serverRoles.filter((r) => !memberRoleIds.includes(r.id));

  if (available.length === 0) return null;

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="px-1.5 py-0.5 rounded text-[11px] text-dc-muted hover:bg-dc-hover transition-colors"
      >
        <Plus size={12} />
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-1 w-40 rounded-md shadow-lg py-1 z-20 bg-dc-floating border border-dc">
          {available.map((role) => (
            <button
              key={role.id}
              onClick={() => { onAssign(role.id); setOpen(false); }}
              className="w-full flex items-center gap-2 px-3 py-1.5 text-sm text-dc-primary hover:bg-dc-hover transition-colors"
            >
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: role.color }} />
              {role.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

/* ── Emojis ────────────────────────────────────────── */
const EmojisTab: React.FC<{ serverId: string }> = ({ serverId }) => {
  const server = useStore((s) => s.servers[serverId]);
  const users = useStore((s) => s.users);
  const addServerEmoji = useStore((s) => s.addServerEmoji);
  const removeServerEmoji = useStore((s) => s.removeServerEmoji);
  const renameServerEmoji = useStore((s) => s.renameServerEmoji);
  const addToast = useStore((s) => s.addToast);

  const [newEmojiName, setNewEmojiName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!server) return null;

  const emojis = server.emojis ?? [];

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      addToast({ message: 'Please upload an image file', type: 'error' });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const url = reader.result as string;
      const name = newEmojiName.trim() || file.name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_]/g, '_');
      addServerEmoji(serverId, name, url, file.type === 'image/gif');
      setNewEmojiName('');
      addToast({ message: `Emoji :${name}: added!`, type: 'success' });
    };
    reader.readAsDataURL(file);

    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const startRename = (emoji: { id: string; name: string }) => {
    setEditingId(emoji.id);
    setEditName(emoji.name);
  };

  const commitRename = () => {
    if (editingId && editName.trim()) {
      const sanitized = editName.trim().replace(/[^a-zA-Z0-9_]/g, '_');
      renameServerEmoji(serverId, editingId, sanitized);
      addToast({ message: `Emoji renamed to :${sanitized}:`, type: 'success' });
    }
    setEditingId(null);
    setEditName('');
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-xl font-bold text-dc-primary">Emojis</h3>
          <p className="text-sm text-dc-muted mt-1">
            Unlimited emoji slots — no Nitro required! Upload as many as you want.
          </p>
        </div>
        <div className="text-sm text-dc-muted">
          <span className="text-dc-primary font-semibold">{emojis.length}</span> emoji{emojis.length !== 1 ? 's' : ''}
        </div>
      </div>

      {/* Upload new emoji */}
      <div className="flex items-end gap-3 mb-6 p-4 rounded-lg" style={{ backgroundColor: 'var(--bg-secondary)' }}>
        <div className="flex-1">
          <label className="block text-xs font-semibold text-dc-muted uppercase mb-1">Emoji Name</label>
          <input
            type="text"
            value={newEmojiName}
            onChange={(e) => setNewEmojiName(e.target.value.replace(/[^a-zA-Z0-9_]/g, '_'))}
            placeholder="my_cool_emoji"
            maxLength={32}
            className="w-full px-3 py-2 rounded bg-dc-input text-dc-primary text-sm outline-none"
          />
        </div>
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-2 px-4 py-2 rounded text-sm font-medium text-white bg-dc-brand hover:bg-dc-brand-hover transition-colors"
          >
            <Upload size={14} /> Upload Emoji
          </button>
        </div>
      </div>

      {/* Emoji list */}
      {emojis.length === 0 ? (
        <div className="text-center py-8">
          <Smile size={48} className="mx-auto text-dc-muted mb-3 opacity-50" />
          <p className="text-sm text-dc-muted">No custom emojis yet. Upload one to get started!</p>
        </div>
      ) : (
        <div className="space-y-1">
          <div className="grid grid-cols-[48px_1fr_1fr_60px] gap-3 px-3 py-2 text-[11px] font-semibold text-dc-muted uppercase tracking-wide">
            <span>Image</span>
            <span>Name</span>
            <span>Uploaded by</span>
            <span></span>
          </div>
          {emojis.map((emoji) => {
            const creator = emoji.creatorId ? users[emoji.creatorId] : null;
            const isEditing = editingId === emoji.id;
            return (
              <div
                key={emoji.id}
                className="grid grid-cols-[48px_1fr_1fr_60px] gap-3 items-center px-3 py-2 rounded hover:bg-dc-hover transition-colors group"
              >
                <img src={emoji.url} alt={emoji.name} className="w-8 h-8 object-contain rounded" />
                {isEditing ? (
                  <div className="flex items-center gap-1">
                    <span className="text-sm text-dc-muted font-mono">:</span>
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value.replace(/[^a-zA-Z0-9_]/g, '_'))}
                      onBlur={commitRename}
                      onKeyDown={(e) => { if (e.key === 'Enter') commitRename(); if (e.key === 'Escape') { setEditingId(null); setEditName(''); } }}
                      autoFocus
                      maxLength={32}
                      className="flex-1 px-1 py-0.5 rounded bg-dc-input text-dc-primary text-sm font-mono outline-none"
                    />
                    <span className="text-sm text-dc-muted font-mono">:</span>
                  </div>
                ) : (
                  <button
                    onClick={() => startRename(emoji)}
                    className="text-sm text-dc-primary font-mono text-left hover:underline cursor-pointer flex items-center gap-1"
                    title="Click to rename"
                  >
                    :{emoji.name}: <Pencil size={10} className="opacity-0 group-hover:opacity-60 text-dc-muted" />
                  </button>
                )}
                <span className="text-sm text-dc-muted">{creator?.displayName ?? 'Unknown'}</span>
                <button
                  onClick={() => removeServerEmoji(serverId, emoji.id)}
                  className="p-1 rounded opacity-0 group-hover:opacity-100 text-dc-muted hover:text-[var(--red)] transition-all"
                >
                  <X size={14} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* ── Stickers ──────────────────────────────────────── */
const STICKER_EMOJIS = [
  '😀','😂','😍','🥺','😎','🤔','😴','🔥','❤️','👋',
  '👍','👎','🎉','🏆','✨','💀','🤡','🐱','🐶','🦊',
  '🎮','🎵','🎨','⚡','💎','🌟','🍕','☕','🚀','🌈',
];

const StickersTab: React.FC<{ serverId: string }> = ({ serverId }) => {
  const server = useStore((s) => s.servers[serverId]);
  const stickers = useStore((s) => s.stickers);
  const users = useStore((s) => s.users);
  const addServerSticker = useStore((s) => s.addServerSticker);
  const removeServerSticker = useStore((s) => s.removeServerSticker);
  const updateStickerImage = useStore((s) => s.updateStickerImage);
  const addToast = useStore((s) => s.addToast);

  const [newName, setNewName] = useState('');
  const [newEmoji, setNewEmoji] = useState('😀');
  const [newTags, setNewTags] = useState('');
  const [showEmojiGrid, setShowEmojiGrid] = useState(false);
  const stickerImageRef = useRef<HTMLInputElement>(null);
  const [uploadingStickerId, setUploadingStickerId] = useState<string | null>(null);

  if (!server) return null;

  const serverStickers = stickers.filter((s) => s.serverId === serverId);

  const handleAdd = () => {
    const name = newName.trim();
    if (!name) {
      addToast({ message: 'Please enter a sticker name', type: 'error' });
      return;
    }
    const tags = newTags.split(',').map((t) => t.trim()).filter(Boolean);
    addServerSticker(serverId, name, newEmoji, tags);
    addToast({ message: `Sticker "${name}" added!`, type: 'success' });
    setNewName('');
    setNewTags('');
    setNewEmoji('😀');
  };

  const handleStickerImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !uploadingStickerId) return;
    if (!file.type.startsWith('image/')) {
      addToast({ message: 'Please upload an image file', type: 'error' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      updateStickerImage(uploadingStickerId, reader.result as string);
      addToast({ message: 'Sticker image updated!', type: 'success' });
      setUploadingStickerId(null);
    };
    reader.readAsDataURL(file);
    if (stickerImageRef.current) stickerImageRef.current.value = '';
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-xl font-bold text-dc-primary">Stickers</h3>
          <p className="text-sm text-dc-muted mt-1">
            Create custom stickers for your server. Members can send them in chat!
          </p>
        </div>
        <div className="text-sm text-dc-muted">
          <span className="text-dc-primary font-semibold">{serverStickers.length}</span> sticker{serverStickers.length !== 1 ? 's' : ''}
        </div>
      </div>

      {/* Create new sticker */}
      <div className="mb-6 p-4 rounded-lg space-y-3" style={{ backgroundColor: 'var(--bg-secondary)' }}>
        <div className="flex items-end gap-3">
          {/* Emoji selector */}
          <div className="relative">
            <label className="block text-xs font-semibold text-dc-muted uppercase mb-1">Emoji</label>
            <button
              onClick={() => setShowEmojiGrid(!showEmojiGrid)}
              className="w-12 h-10 rounded bg-dc-input text-2xl flex items-center justify-center hover:bg-dc-hover transition-colors"
            >
              {newEmoji}
            </button>
            {showEmojiGrid && (
              <div
                className="absolute top-full left-0 mt-1 z-50 p-2 rounded-lg shadow-lg grid grid-cols-6 gap-1 w-[220px]"
                style={{ backgroundColor: 'var(--bg-floating)', border: '1px solid var(--border-subtle)' }}
              >
                {STICKER_EMOJIS.map((e) => (
                  <button
                    key={e}
                    onClick={() => { setNewEmoji(e); setShowEmojiGrid(false); }}
                    className="w-8 h-8 rounded flex items-center justify-center text-lg hover:bg-dc-hover transition-colors"
                  >
                    {e}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex-1">
            <label className="block text-xs font-semibold text-dc-muted uppercase mb-1">Sticker Name</label>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="my_cool_sticker"
              maxLength={32}
              className="w-full px-3 py-2 rounded bg-dc-input text-dc-primary text-sm outline-none"
              onKeyDown={(e) => { if (e.key === 'Enter') handleAdd(); }}
            />
          </div>

          <div className="flex-1">
            <label className="block text-xs font-semibold text-dc-muted uppercase mb-1">Tags (comma-separated)</label>
            <input
              type="text"
              value={newTags}
              onChange={(e) => setNewTags(e.target.value)}
              placeholder="happy, cute, reaction"
              className="w-full px-3 py-2 rounded bg-dc-input text-dc-primary text-sm outline-none"
              onKeyDown={(e) => { if (e.key === 'Enter') handleAdd(); }}
            />
          </div>

          <button
            onClick={handleAdd}
            className="flex items-center gap-2 px-4 py-2 rounded text-sm font-medium text-white bg-dc-brand hover:bg-dc-brand-hover transition-colors whitespace-nowrap"
          >
            <Plus size={14} /> Add Sticker
          </button>
        </div>
      </div>

      {/* Sticker list */}
      {serverStickers.length === 0 ? (
        <div className="text-center py-8">
          <StickerIcon size={48} className="mx-auto text-dc-muted mb-3 opacity-50" />
          <p className="text-sm text-dc-muted">No custom stickers yet. Create one above!</p>
        </div>
      ) : (
        <div className="space-y-1">
          <input ref={stickerImageRef} type="file" accept="image/*" onChange={handleStickerImageUpload} className="hidden" />
          <div className="grid grid-cols-[48px_1fr_1fr_1fr_80px] gap-3 px-3 py-2 text-[11px] font-semibold text-dc-muted uppercase tracking-wide">
            <span>Preview</span>
            <span>Name</span>
            <span>Tags</span>
            <span>Created by</span>
            <span></span>
          </div>
          {serverStickers.map((sticker) => {
            const creator = sticker.creatorId ? users[sticker.creatorId] : null;
            return (
              <div
                key={sticker.id}
                className="grid grid-cols-[48px_1fr_1fr_1fr_80px] gap-3 items-center px-3 py-2 rounded hover:bg-dc-hover transition-colors group"
              >
                <img src={getStickerImageUrl(sticker)} alt={sticker.name} className="w-10 h-10 object-contain rounded" />
                <span className="text-sm text-dc-primary font-medium">{sticker.name}</span>
                <span className="text-sm text-dc-muted truncate">{sticker.tags?.join(', ') || '—'}</span>
                <span className="text-sm text-dc-muted">{creator?.displayName ?? 'Unknown'}</span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => { setUploadingStickerId(sticker.id); setTimeout(() => stickerImageRef.current?.click(), 0); }}
                    className="p-1 rounded opacity-0 group-hover:opacity-100 text-dc-muted hover:text-dc-primary transition-all"
                    title="Upload custom image"
                  >
                    <Upload size={14} />
                  </button>
                  <button
                    onClick={() => removeServerSticker(serverId, sticker.id)}
                    className="p-1 rounded opacity-0 group-hover:opacity-100 text-dc-muted hover:text-[var(--red)] transition-all"
                  >
                    <X size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
/* ── Invites ───────────────────────────────────────── */
const InvitesTab: React.FC<{ serverId: string }> = ({ serverId }) => {
  const invites = useStore((s) => s.invites);
  const users = useStore((s) => s.users);
  const currentUserId = useStore((s) => s.currentUserId);
  const createInvite = useStore((s) => s.createInvite);
  const deleteInvite = useStore((s) => s.deleteInvite);
  const addToast = useStore((s) => s.addToast);
  const { canCreateInvite } = usePermissions();

  const [maxUses, setMaxUses] = useState<number | undefined>(undefined);
  const serverInvites = invites.filter((i) => i.serverId === serverId);

  const handleCreate = () => {
    createInvite(serverId, maxUses);
    addToast({ message: 'Invite link created!', type: 'success' });
  };

  const copyCode = (code: string) => {
    const link = `${window.location.origin}/invite/${code}`;
    navigator.clipboard.writeText(link).then(() => {
      addToast({ message: 'Invite link copied to clipboard!', type: 'success' });
    }).catch(() => {
      addToast({ message: `Invite link: ${link}`, type: 'info' });
    });
  };

  return (
    <div>
      <h3 className="text-xl font-bold text-dc-primary mb-1">Invites</h3>
      <p className="text-sm text-dc-muted mb-4">Create invite links to share with friends. They can use the code to join this server.</p>

      {/* Create invite */}
      <div className="flex items-end gap-3 mb-6 p-4 rounded-lg" style={{ backgroundColor: 'var(--bg-secondary)' }}>
        <div className="flex-1">
          <label className="block text-xs font-semibold text-dc-muted uppercase mb-1">Max Uses (blank = unlimited)</label>
          <input
            type="number"
            min={1}
            value={maxUses ?? ''}
            onChange={(e) => setMaxUses(e.target.value ? parseInt(e.target.value, 10) : undefined)}
            placeholder="Unlimited"
            className="w-full px-3 py-2 rounded bg-dc-input text-dc-primary text-sm outline-none"
          />
        </div>
        <button
          onClick={handleCreate}
          disabled={!canCreateInvite}
          className={clsx(
            'flex items-center gap-2 px-4 py-2 rounded text-sm font-medium text-white transition-colors whitespace-nowrap',
            canCreateInvite ? 'bg-dc-brand hover:bg-dc-brand-hover' : 'bg-dc-brand/50 cursor-not-allowed'
          )}
        >
          <Link2 size={14} /> Generate Invite
        </button>
      </div>

      {/* Invite list */}
      {serverInvites.length === 0 ? (
        <div className="text-center py-8">
          <Link2 size={48} className="mx-auto text-dc-muted mb-3 opacity-50" />
          <p className="text-sm text-dc-muted">No invites yet. Generate one above!</p>
        </div>
      ) : (
        <div className="space-y-1">
          <div className="grid grid-cols-[1fr_120px_80px_80px_60px] gap-3 px-3 py-2 text-[11px] font-semibold text-dc-muted uppercase tracking-wide">
            <span>Invite Link</span>
            <span>Created by</span>
            <span>Uses</span>
            <span>Max uses</span>
            <span></span>
          </div>
          {serverInvites.map((invite) => {
            const creator = users[invite.creatorId];
            return (
              <div
                key={invite.id}
                className="grid grid-cols-[1fr_120px_80px_80px_60px] gap-3 items-center px-3 py-2 rounded hover:bg-dc-hover transition-colors group"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <code className="text-sm text-dc-primary font-mono bg-dc-input px-2 py-0.5 rounded select-all truncate">{`${window.location.origin}/invite/${invite.code}`}</code>
                  <button
                    onClick={() => copyCode(invite.code)}
                    className="p-1 rounded text-dc-muted hover:text-dc-primary opacity-0 group-hover:opacity-100 transition-all shrink-0"
                    title="Copy invite link"
                  >
                    <Link2 size={12} />
                  </button>
                </div>
                <span className="text-sm text-dc-muted truncate">{creator?.displayName ?? 'Unknown'}</span>
                <span className="text-sm text-dc-muted">{invite.uses}</span>
                <span className="text-sm text-dc-muted">{invite.maxUses ?? '∞'}</span>
                <button
                  onClick={() => deleteInvite(invite.id)}
                  className="p-1 rounded opacity-0 group-hover:opacity-100 text-dc-muted hover:text-[var(--red)] transition-all"
                >
                  <X size={14} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* ── Channel Permissions ───────────────────────────── */
