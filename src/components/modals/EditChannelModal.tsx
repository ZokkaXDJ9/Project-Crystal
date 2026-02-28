/* ═══════════════════════════════════════════════════════
   Edit Channel Modal – General + Permissions tabs
   ═══════════════════════════════════════════════════════ */

import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { Modal } from '../ui/Modal';
import { CHANNEL_OVERRIDE_GROUPS, Permission } from '@/lib/permissions';
import clsx from 'clsx';

interface Props {
  channelId: string;
  initialName: string;
  initialTopic: string;
  onClose: () => void;
}

export const EditChannelModal: React.FC<Props> = ({ channelId, initialName, initialTopic, onClose }) => {
  const channels = useStore((s) => s.channels);
  const roles = useStore((s) => s.roles);
  const renameChannel = useStore((s) => s.renameChannel);
  const updateChannelTopic = useStore((s) => s.updateChannelTopic);
  const setChannelOverride = useStore((s) => s.setChannelOverride);
  const removeChannelOverride = useStore((s) => s.removeChannelOverride);
  const addToast = useStore((s) => s.addToast);

  const channel = channels[channelId];
  const serverId = channel?.serverId;
  const serverRoles = Object.values(roles).filter((r) => r.serverId === serverId).sort((a, b) => b.position - a.position);
  const overrides = channel?.permissionOverrides ?? [];
  const rolesWithOverrides = overrides.map((o) => o.roleId);
  const availableRoles = serverRoles.filter((r) => !rolesWithOverrides.includes(r.id));

  const [name, setName] = useState(initialName);
  const [topic, setTopic] = useState(initialTopic);
  const [tab, setTab] = useState<'general' | 'permissions'>('general');
  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(null);
  const [addingRoleId, setAddingRoleId] = useState('');

  const activeOverride = selectedRoleId ? overrides.find((o) => o.roleId === selectedRoleId) : null;

  // Only show channel-relevant permissions (no server-level perms like Manage Server)
  const channelType = channel?.type ?? 'text';
  const relevantGroups = CHANNEL_OVERRIDE_GROUPS
    .filter((group) => {
      if (group.label === 'Voice Channel Permissions') return channelType === 'voice';
      if (group.label === 'Text Channel Permissions') return channelType !== 'voice';
      return true;
    })
    .map((group) => {
      // Hide Create Posts for non-forum text channels
      if (group.label === 'Text Channel Permissions' && channelType !== 'forum') {
        return { ...group, bits: group.bits.filter(({ bit }) => bit !== Permission.CREATE_POSTS) };
      }
      return group;
    });

  const getOverrideState = (bit: number): 'allow' | 'deny' | 'neutral' => {
    if (!activeOverride) return 'neutral';
    if (activeOverride.allow & bit) return 'allow';
    if (activeOverride.deny & bit) return 'deny';
    return 'neutral';
  };

  const handleToggleBit = (bit: number, field: 'allow' | 'deny') => {
    if (!selectedRoleId || !activeOverride) return;
    let allow = activeOverride.allow;
    let deny = activeOverride.deny;
    if (field === 'allow') {
      allow = (allow & bit) ? ((allow & ~bit) >>> 0) : ((allow | bit) >>> 0);
      deny = (deny & ~bit) >>> 0;
    } else {
      deny = (deny & bit) ? ((deny & ~bit) >>> 0) : ((deny | bit) >>> 0);
      allow = (allow & ~bit) >>> 0;
    }
    setChannelOverride(channelId, { roleId: selectedRoleId, allow, deny });
  };

  const handleSave = () => {
    const trimmedName = name.trim();
    if (trimmedName && trimmedName !== initialName) renameChannel(channelId, trimmedName);
    if (topic !== initialTopic) updateChannelTopic(channelId, topic.trim());
    addToast({ message: 'Channel updated!', type: 'success' });
    onClose();
  };

  return (
    <Modal open onClose={onClose} title={`Edit Channel — #${initialName}`} wide>
      <div className="flex h-[55vh]">
        {/* Tabs */}
        <div className="w-36 shrink-0 p-2 space-y-0.5 border-r border-dc">
          <button onClick={() => setTab('general')} className={clsx('w-full text-left px-2 py-1.5 rounded text-sm transition-colors', tab === 'general' ? 'bg-dc-selected text-dc-primary font-medium' : 'text-dc-secondary hover:bg-dc-hover')}>
            General
          </button>
          <button onClick={() => setTab('permissions')} className={clsx('w-full text-left px-2 py-1.5 rounded text-sm transition-colors', tab === 'permissions' ? 'bg-dc-selected text-dc-primary font-medium' : 'text-dc-secondary hover:bg-dc-hover')}>
            Permissions
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {tab === 'general' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-dc-muted uppercase mb-1">Channel Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 rounded bg-dc-input text-dc-primary text-sm outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-dc-muted uppercase mb-1">Channel Topic</label>
                <textarea
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full px-3 py-2 rounded bg-dc-input text-dc-primary text-sm outline-none resize-none h-24"
                  placeholder="Describe the purpose of this channel"
                  maxLength={1024}
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button onClick={onClose} className="px-4 py-2 rounded text-sm font-medium text-dc-secondary hover:underline">Cancel</button>
                <button onClick={handleSave} className="px-4 py-2 rounded text-sm font-medium text-white bg-dc-brand hover:bg-dc-brand-hover transition-colors">Save</button>
              </div>
            </div>
          )}

          {tab === 'permissions' && (
            <div className="space-y-4">
              <p className="text-xs text-dc-muted">Set per-role permission overrides for this channel. These override server-level role permissions.</p>

              {/* Role pills with overrides */}
              <div className="flex flex-wrap gap-1 mb-2">
                {overrides.map((ov) => {
                  const role = roles[ov.roleId];
                  if (!role) return null;
                  return (
                    <button
                      key={ov.roleId}
                      onClick={() => setSelectedRoleId(ov.roleId)}
                      className={clsx(
                        'px-2 py-1 rounded text-xs flex items-center gap-1 transition-colors',
                        selectedRoleId === ov.roleId ? 'bg-dc-selected text-dc-primary ring-1 ring-[var(--brand)]' : 'bg-dc-hover text-dc-secondary hover:text-dc-primary',
                      )}
                    >
                      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: role.color }} />
                      {role.name}
                    </button>
                  );
                })}
              </div>

              {/* Add role */}
              {availableRoles.length > 0 && (
                <div className="flex items-center gap-2">
                  <select value={addingRoleId} onChange={(e) => setAddingRoleId(e.target.value)} className="flex-1 px-2 py-1.5 rounded bg-dc-input text-dc-primary text-sm outline-none">
                    <option value="">Add a role override...</option>
                    {availableRoles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                  </select>
                  <button
                    onClick={() => {
                      if (addingRoleId) {
                        setChannelOverride(channelId, { roleId: addingRoleId, allow: 0, deny: 0 });
                        setSelectedRoleId(addingRoleId);
                        setAddingRoleId('');
                      }
                    }}
                    disabled={!addingRoleId}
                    className="px-3 py-1.5 rounded text-sm font-medium text-white bg-dc-brand hover:bg-dc-brand-hover disabled:opacity-50 transition-colors"
                  >
                    Add
                  </button>
                </div>
              )}

              {/* Permission toggles */}
              {activeOverride && selectedRoleId && (
                <div className="space-y-3 max-h-[30vh] overflow-y-auto pr-2 scrollbar-thin">
                  {relevantGroups.map((group) => (
                    <div key={group.label}>
                      <div className="text-[11px] font-semibold text-dc-muted uppercase tracking-wide mb-1.5 pb-1 border-b border-dc">{group.label}</div>
                      <div className="space-y-1">
                        {group.bits.map(({ bit, label, description }) => {
                          const state = getOverrideState(bit);
                          return (
                            <div key={bit} className="flex items-center justify-between py-1">
                              <div className="flex-1 mr-3">
                                <span className="text-sm text-dc-primary">{label}</span>
                                {description && <p className="text-[11px] text-dc-muted mt-0.5 leading-tight">{description}</p>}
                              </div>
                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => handleToggleBit(bit, 'allow')}
                                  className={clsx('px-2 py-0.5 rounded text-[11px] font-medium transition-colors', state === 'allow' ? 'bg-[#3ba55c] text-white' : 'bg-dc-hover text-dc-muted hover:text-dc-primary')}
                                >✓</button>
                                <button
                                  onClick={() => {
                                    if (state !== 'neutral') {
                                      const allow = (activeOverride.allow & ~bit) >>> 0;
                                      const deny = (activeOverride.deny & ~bit) >>> 0;
                                      setChannelOverride(channelId, { roleId: selectedRoleId, allow, deny });
                                    }
                                  }}
                                  className={clsx('px-2 py-0.5 rounded text-[11px] font-medium transition-colors', state === 'neutral' ? 'bg-dc-selected text-dc-primary' : 'bg-dc-hover text-dc-muted hover:text-dc-primary')}
                                >/</button>
                                <button
                                  onClick={() => handleToggleBit(bit, 'deny')}
                                  className={clsx('px-2 py-0.5 rounded text-[11px] font-medium transition-colors', state === 'deny' ? 'bg-[var(--red)] text-white' : 'bg-dc-hover text-dc-muted hover:text-dc-primary')}
                                >✕</button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}

                  <button
                    onClick={() => { removeChannelOverride(channelId, selectedRoleId); setSelectedRoleId(null); }}
                    className="flex items-center gap-1 px-3 py-1.5 rounded text-sm text-[var(--red)] hover:bg-[rgba(237,66,69,0.1)] transition-colors mt-2"
                  >
                    <Trash2 size={14} /> Remove Override
                  </button>
                </div>
              )}

              {!activeOverride && overrides.length > 0 && <p className="text-sm text-dc-muted">Select a role above to edit its permission overrides.</p>}
              {overrides.length === 0 && <p className="text-sm text-dc-muted">No role overrides yet. Add one above to customize permissions.</p>}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
