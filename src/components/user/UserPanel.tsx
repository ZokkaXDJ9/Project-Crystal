/* ═══════════════════════════════════════════════════════
   User Panel – bottom of channel sidebar
   ═══════════════════════════════════════════════════════ */

import React from 'react';
import { Mic, MicOff, Headphones, HeadphoneOff, Settings, PhoneOff } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { Avatar } from '../ui/Avatar';
import { StatusPicker } from './StatusPicker';
import { SetCustomStatusModal } from './EditProfileModal';

export const UserPanel: React.FC = () => {
  const currentUserId = useStore((s) => s.currentUserId);
  const user = useStore((s) => s.users[s.currentUserId]);
  const currentVoiceChannelId = useStore((s) => s.currentVoiceChannelId);
  const currentMuted = useStore((s) => s.currentMuted);
  const currentDeafened = useStore((s) => s.currentDeafened);
  const channels = useStore((s) => s.channels);
  const toggleMute = useStore((s) => s.toggleMute);
  const toggleDeafen = useStore((s) => s.toggleDeafen);
  const leaveVoice = useStore((s) => s.leaveVoice);
  const toggleUserSettings = useStore((s) => s.toggleUserSettings);
  const setMyStatus = useStore((s) => s.setMyStatus);

  const [showStatusPicker, setShowStatusPicker] = React.useState(false);
  const [showCustomStatus, setShowCustomStatus] = React.useState(false);

  if (!user) return null;

  const voiceChannel = currentVoiceChannelId ? channels[currentVoiceChannelId] : null;

  return (
    <div style={{ backgroundColor: 'var(--bg-secondary)' }} className="relative">
      {/* Voice connected bar */}
      {voiceChannel && (
        <div className="px-2 py-2 border-t border-dc">
          <div className="flex items-center justify-between mb-1">
            <div>
              <div className="text-xs font-semibold" style={{ color: 'var(--green)' }}>Voice Connected</div>
              <div className="text-[11px] text-dc-muted truncate">{voiceChannel.name}</div>
            </div>
            <button onClick={leaveVoice} className="p-1.5 rounded hover:bg-dc-hover text-dc-muted hover:text-[var(--red)] transition-colors">
              <PhoneOff size={16} />
            </button>
          </div>
        </div>
      )}

      {/* User bar */}
      <div
        className="px-2 py-1.5 flex items-center gap-2 border-t border-dc"
        style={{ backgroundColor: 'var(--bg-secondary)' }}
      >
        {/* Clickable avatar → status picker */}
        <button
          onClick={() => setShowStatusPicker(!showStatusPicker)}
          className="rounded-full hover:opacity-80 transition-opacity"
        >
          <Avatar
            name={user.displayName}
            color={user.avatarColor}
            size={32}
            status={user.status}
            avatarUrl={user.avatarUrl}
          />
        </button>
        {/* Clickable name area → open settings */}
        <button
          onClick={toggleUserSettings}
          className="flex-1 min-w-0 text-left hover:opacity-80 transition-opacity"
        >
          <div className="text-sm font-medium text-dc-primary truncate">{user.displayName}</div>
          <div className="text-[11px] text-dc-muted truncate">{user.customStatus ?? user.username}</div>
        </button>

        {/* Voice controls */}
        <div className="flex items-center gap-0.5">
          <button
            onClick={toggleMute}
            className="p-1.5 rounded hover:bg-dc-hover text-dc-interactive transition-colors"
            aria-label={currentMuted ? 'Unmute' : 'Mute'}
          >
            {currentMuted ? <MicOff size={16} className="text-[var(--red)]" /> : <Mic size={16} />}
          </button>
          <button
            onClick={toggleDeafen}
            className="p-1.5 rounded hover:bg-dc-hover text-dc-interactive transition-colors"
            aria-label={currentDeafened ? 'Undeafen' : 'Deafen'}
          >
            {currentDeafened ? <HeadphoneOff size={16} className="text-[var(--red)]" /> : <Headphones size={16} />}
          </button>
          <button
            onClick={toggleUserSettings}
            className="p-1.5 rounded hover:bg-dc-hover text-dc-interactive transition-colors"
            aria-label="User settings"
          >
            <Settings size={16} />
          </button>
        </div>
      </div>

      {/* Status picker popout */}
      {showStatusPicker && (
        <div className="absolute bottom-16 left-2 z-50">
          <StatusPicker
            current={user.status}
            onSelect={setMyStatus}
            onClose={() => setShowStatusPicker(false)}
            customStatus={user.customStatus}
            onCustomStatusClick={() => { setShowStatusPicker(false); setShowCustomStatus(true); }}
          />
        </div>
      )}

      {/* Set custom status modal */}
      <SetCustomStatusModal open={showCustomStatus} onClose={() => setShowCustomStatus(false)} />
    </div>
  );
};
