/* ═══════════════════════════════════════════════════════
   User Settings Panel – full-screen settings
   ═══════════════════════════════════════════════════════ */

import React, { useState, useEffect, useRef } from 'react';
import clsx from 'clsx';
import {
  X, User, Palette, Volume2, Keyboard,
  Activity, RotateCcw, LogOut, Monitor,
  Moon, Sun, ChevronRight, Eye, Type,
  Info, Heart, Zap, Github, Sparkles,
  Hash, Smile, Upload, Shield, Camera,
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import { Avatar } from '../ui/Avatar';
import { ImageCropModal } from '../modals/ImageCropModal';
import { AVATAR_COLORS } from '@/lib/utils';

type SettingsTab =
  | 'my-account'
  | 'profiles'
  | 'appearance'
  | 'accessibility'
  | 'voice'
  | 'keybinds'
  | 'activity'
  | 'about'
  | 'danger';

const TABS: { section: string; items: { id: SettingsTab; label: string; icon: React.ReactNode }[] }[] = [
  {
    section: 'User Settings',
    items: [
      { id: 'my-account', label: 'My Account', icon: <User size={16} /> },
      { id: 'profiles', label: 'Profiles', icon: <Eye size={16} /> },
    ],
  },
  {
    section: 'App Settings',
    items: [
      { id: 'appearance', label: 'Appearance', icon: <Palette size={16} /> },
      { id: 'accessibility', label: 'Accessibility', icon: <Type size={16} /> },
      { id: 'voice', label: 'Voice & Video', icon: <Volume2 size={16} /> },
      { id: 'keybinds', label: 'Keybinds', icon: <Keyboard size={16} /> },
      { id: 'activity', label: 'Activity Settings', icon: <Activity size={16} /> },
    ],
  },
  {
    section: '',
    items: [
      { id: 'about', label: 'About', icon: <Info size={16} /> },
      { id: 'danger', label: 'Reset Demo Data', icon: <RotateCcw size={16} /> },
    ],
  },
];

export const UserSettingsPanel: React.FC = () => {
  const show = useStore((s) => s.showUserSettings);
  const toggle = useStore((s) => s.toggleUserSettings);

  if (!show) return null;

  return (
    <div className="fixed inset-0 z-[100] flex" style={{ backgroundColor: 'var(--bg-primary)' }}>
      <UserSettingsInner onClose={toggle} />
    </div>
  );
};

const UserSettingsInner: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [tab, setTab] = useState<SettingsTab>('my-account');

  return (
    <div className="flex w-full h-full">
      {/* ── Left sidebar ── */}
      <div
        className="w-[218px] shrink-0 flex flex-col overflow-y-auto"
        style={{ backgroundColor: 'var(--bg-secondary)' }}
      >
        <div className="flex-1 flex flex-col justify-start p-2 pt-16">
          {TABS.map((section, sIdx) => (
            <div key={sIdx} className="mb-1">
              {section.section && (
                <div className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1.5" style={{ color: 'var(--text-muted)' }}>
                  {section.section}
                </div>
              )}
              {sIdx === TABS.length - 1 && (
                <div className="mx-2 mb-1 border-t" style={{ borderColor: 'var(--border-subtle)' }} />
              )}
              {section.items.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  className={clsx(
                    'w-full flex items-center gap-2 px-2.5 py-1.5 rounded text-sm transition-colors mb-0.5',
                    tab === item.id
                      ? 'font-medium'
                      : 'hover:bg-dc-hover',
                    item.id === 'danger' ? 'text-[var(--red)]' : ''
                  )}
                  style={{
                    backgroundColor: tab === item.id ? 'var(--bg-modifier-selected)' : undefined,
                    color: item.id === 'danger'
                      ? 'var(--red)'
                      : tab === item.id
                        ? 'var(--text-primary)'
                        : 'var(--text-secondary)',
                  }}
                >
                  {item.icon}
                  {item.label}
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* ── Content area ── */}
      <div className="flex-1 overflow-y-auto px-10 py-16 relative" style={{ backgroundColor: 'var(--bg-primary)' }}>
        <div className="max-w-[900px] mx-auto">
          {tab === 'my-account' && <MyAccountTab />}
          {tab === 'profiles' && <ProfilesTab />}
          {tab === 'appearance' && <AppearanceTab />}
          {tab === 'accessibility' && <AccessibilityTab />}
          {tab === 'voice' && <VoiceTab />}
          {tab === 'keybinds' && <KeybindsTab />}
          {tab === 'activity' && <ActivityTab />}
          {tab === 'about' && <AboutTab />}
          {tab === 'danger' && <DangerTab />}
        </div>
      </div>

      {/* ── Close button (right side) ── */}
      <div className="shrink-0 w-[60px] flex flex-col items-center pt-16" style={{ backgroundColor: 'var(--bg-primary)' }}>
        <button
          onClick={onClose}
          className="w-9 h-9 rounded-full border-2 flex items-center justify-center transition-colors hover:opacity-80"
          style={{ borderColor: 'var(--text-muted)', color: 'var(--text-muted)' }}
          aria-label="Close settings"
        >
          <X size={18} />
        </button>
        <span className="text-[11px] mt-1 font-medium" style={{ color: 'var(--text-muted)' }}>ESC</span>
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════════════════════
   Tab – My Account
   ═══════════════════════════════════════════════════════ */
const MyAccountTab: React.FC = () => {
  const user = useStore((s) => s.users[s.currentUserId]);
  const updateProfile = useStore((s) => s.updateProfile);
  const avatarFileRef = useRef<HTMLInputElement>(null!);
  const bannerFileRef = useRef<HTMLInputElement>(null!);
  const [cropImage, setCropImage] = useState<{ url: string; target: 'avatar' | 'banner' } | null>(null);

  if (!user) return null;

  const handleFileSelect = (target: 'avatar' | 'banner') => (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setCropImage({ url: reader.result as string, target });
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div>
      <h2 className="text-xl font-bold text-dc-primary mb-5">My Account</h2>

      {/* Profile card */}
      <div className="rounded-lg overflow-hidden" style={{ backgroundColor: 'var(--bg-secondary)' }}>
        {/* Banner – click to upload */}
        <div
          className="h-[100px] relative group cursor-pointer"
          onClick={() => bannerFileRef.current?.click()}
        >
          {user.bannerUrl ? (
            <img src={user.bannerUrl} alt="Banner" className="w-full h-full object-cover" draggable={false} />
          ) : (
            <div className="w-full h-full" style={{ background: `linear-gradient(135deg, ${user.avatarColor}, ${user.avatarColor}88)` }} />
          )}
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center">
            <span className="text-white text-sm font-medium opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1.5">
              <Camera size={16} /> Change Banner
            </span>
          </div>
          <input ref={bannerFileRef} type="file" accept="image/*" className="hidden" onChange={handleFileSelect('banner')} />
        </div>

        {/* Avatar + name + info */}
        <div className="relative px-4 pb-4">
          {/* Avatar – overlaps banner, click to upload */}
          <div className="-mt-10 mb-4">
            <div
              className="rounded-full p-1 inline-block relative group cursor-pointer"
              style={{ backgroundColor: 'var(--bg-secondary)' }}
              onClick={() => avatarFileRef.current?.click()}
            >
              <Avatar
                name={user.displayName}
                color={user.avatarColor}
                size={80}
                status={user.status}
                avatarUrl={user.avatarUrl}
              />
              <div className="absolute inset-1 rounded-full bg-black/0 group-hover:bg-black/50 transition-colors flex items-center justify-center">
                <Camera size={24} className="text-white opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            </div>
            <input ref={avatarFileRef} type="file" accept="image/*" className="hidden" onChange={handleFileSelect('avatar')} />
          </div>

          {/* Name – below avatar with proper spacing, matching profile modal style */}
          <div className="mb-4">
            <div className="text-2xl font-bold text-dc-primary">{user.displayName}</div>
            <div className="text-sm text-dc-muted">{user.username}</div>
          </div>

          <div className="rounded-lg p-4 space-y-4" style={{ backgroundColor: 'var(--bg-tertiary, var(--bg-primary))' }}>
            <InfoRow label="Display Name" value={user.displayName} />
            <InfoRow label="Username" value={user.username} />
            <InfoRow label="Status" value={user.customStatus ?? 'No custom status set'} />
          </div>
        </div>
      </div>

      {/* Image crop modal */}
      {cropImage && (
        <ImageCropModal
          imageUrl={cropImage.url}
          shape={cropImage.target === 'avatar' ? 'circle' : 'rectangle'}
          outputWidth={cropImage.target === 'avatar' ? 512 : 960}
          outputHeight={cropImage.target === 'avatar' ? 512 : 384}
          onCrop={(dataUrl) => {
            if (cropImage.target === 'avatar') {
              updateProfile({ avatarUrl: dataUrl });
            } else {
              updateProfile({ bannerUrl: dataUrl });
            }
            setCropImage(null);
          }}
          onClose={() => setCropImage(null)}
        />
      )}
    </div>
  );
};

const InfoRow: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="flex items-center justify-between">
    <div>
      <div className="text-[11px] font-semibold uppercase text-dc-muted tracking-wide">{label}</div>
      <div className="text-sm text-dc-primary mt-0.5">{value}</div>
    </div>
  </div>
);

/* ═══════════════════════════════════════════════════════
   Tab – Profiles (edit profile inline)
   ═══════════════════════════════════════════════════════ */
const ProfilesTab: React.FC = () => {
  const user = useStore((s) => s.users[s.currentUserId]);
  const updateProfile = useStore((s) => s.updateProfile);

  const [displayName, setDisplayName] = useState('');
  const [avatarColor, setAvatarColor] = useState('');
  const [customStatus, setCustomStatus] = useState('');
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (user) {
      setDisplayName(user.displayName);
      setAvatarColor(user.avatarColor);
      setCustomStatus(user.customStatus ?? '');
      setDirty(false);
    }
  }, [user]);

  if (!user) return null;

  const handleSave = () => {
    const updates: Parameters<typeof updateProfile>[0] = {};
    if (displayName.trim() && displayName.trim() !== user.displayName) updates.displayName = displayName.trim();
    if (avatarColor !== user.avatarColor) updates.avatarColor = avatarColor;
    if (customStatus.trim() !== (user.customStatus ?? '')) updates.customStatus = customStatus.trim() || undefined;
    if (Object.keys(updates).length > 0) updateProfile(updates);
    setDirty(false);
  };

  const handleChange = <T,>(setter: React.Dispatch<React.SetStateAction<T>>) => (val: T) => {
    setter(val);
    setDirty(true);
  };

  return (
    <div>
      <h2 className="text-xl font-bold text-dc-primary mb-5">Profiles</h2>

      <div className="grid grid-cols-[1fr_280px] gap-8">
        {/* Edit fields */}
        <div className="space-y-5">
          {/* Display Name */}
          <div>
            <label className="block text-xs font-semibold uppercase text-dc-muted tracking-wide mb-1.5">
              Display Name
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => handleChange(setDisplayName)(e.target.value)}
              maxLength={32}
              className="w-full px-3 py-2 rounded text-sm outline-none bg-dc-input text-dc-primary placeholder:text-dc-muted"
              placeholder="How others see you"
            />
          </div>

          {/* Custom Status */}
          <div>
            <label className="block text-xs font-semibold uppercase text-dc-muted tracking-wide mb-1.5">
              Custom Status
            </label>
            <input
              type="text"
              value={customStatus}
              onChange={(e) => handleChange(setCustomStatus)(e.target.value)}
              maxLength={128}
              className="w-full px-3 py-2 rounded text-sm outline-none bg-dc-input text-dc-primary placeholder:text-dc-muted"
              placeholder="What are you up to?"
            />
            {customStatus && (
              <button
                onClick={() => handleChange(setCustomStatus)('')}
                className="text-xs text-dc-link hover:underline mt-1"
              >
                Clear Status
              </button>
            )}
          </div>

          {/* Avatar Color */}
          <div>
            <label className="block text-xs font-semibold uppercase text-dc-muted tracking-wide mb-2">
              Avatar Color
            </label>
            <div className="flex flex-wrap gap-2">
              {AVATAR_COLORS.map((color) => (
                <button
                  key={color}
                  onClick={() => handleChange(setAvatarColor)(color)}
                  className="w-9 h-9 rounded-full border-2 transition-all hover:scale-110"
                  style={{
                    backgroundColor: color,
                    borderColor: avatarColor === color ? 'white' : 'transparent',
                    boxShadow: avatarColor === color ? '0 0 0 2px var(--brand)' : 'none',
                  }}
                  aria-label={`Select color ${color}`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Preview card */}
        <div>
          <div className="text-xs font-semibold uppercase text-dc-muted tracking-wide mb-2">Preview</div>
          <div className="rounded-lg overflow-hidden" style={{ backgroundColor: 'var(--bg-floating)' }}>
            <div
              className="h-[60px]"
              style={{
                background: user.bannerUrl
                  ? `url(${user.bannerUrl}) center/cover`
                  : `linear-gradient(135deg, ${avatarColor}, ${avatarColor}88)`,
              }}
            />
            <div className="relative px-3 pb-3">
              <div className="-mt-6 mb-2">
                <div className="rounded-full p-[3px] inline-block" style={{ backgroundColor: 'var(--bg-floating)' }}>
                  <Avatar
                    name={displayName || user.displayName}
                    color={avatarColor}
                    size={48}
                    status={user.status}
                    avatarUrl={user.avatarUrl}
                  />
                </div>
              </div>
              <div className="text-sm font-bold text-dc-primary truncate">{displayName || user.displayName}</div>
              <div className="text-[11px] text-dc-muted">{user.username}</div>
              {customStatus && <div className="text-xs text-dc-secondary mt-1 truncate">{customStatus}</div>}
            </div>
          </div>
        </div>
      </div>

      {/* Save bar */}
      {dirty && (
        <div
          className="mt-6 p-3 rounded-lg flex items-center justify-between animate-slide-up"
          style={{ backgroundColor: 'var(--bg-floating)', border: '1px solid var(--border-subtle)' }}
        >
          <span className="text-sm text-dc-muted">Careful — you have unsaved changes!</span>
          <div className="flex gap-3">
            <button
              onClick={() => {
                setDisplayName(user.displayName);
                setAvatarColor(user.avatarColor);
                setCustomStatus(user.customStatus ?? '');
                setDirty(false);
              }}
              className="px-4 py-1.5 rounded text-sm font-medium text-dc-secondary hover:underline"
            >
              Reset
            </button>
            <button
              onClick={handleSave}
              disabled={!displayName.trim()}
              className="px-4 py-1.5 rounded text-sm font-medium text-white bg-dc-brand hover:bg-dc-brand-hover transition-colors disabled:opacity-50"
            >
              Save Changes
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

/* ═══════════════════════════════════════════════════════
   Tab – Appearance
   ═══════════════════════════════════════════════════════ */

const FONT_OPTIONS = [
  { label: 'Default (Noto Sans)', value: '' },
  { label: 'Inter', value: 'Inter' },
  { label: 'Roboto', value: 'Roboto' },
  { label: 'Fira Code', value: 'Fira Code' },
  { label: 'JetBrains Mono', value: 'JetBrains Mono' },
  { label: 'Poppins', value: 'Poppins' },
  { label: 'Nunito', value: 'Nunito' },
  { label: 'Ubuntu', value: 'Ubuntu' },
  { label: 'Lato', value: 'Lato' },
  { label: 'Open Sans', value: 'Open Sans' },
  { label: 'Montserrat', value: 'Montserrat' },
  { label: 'Comic Sans MS', value: 'Comic Sans MS' },
];

const PRESETS: { label: string; colors: import('@/types').CustomTheme }[] = [
  {
    label: 'Crystal Default',
    colors: {},
  },
  {
    label: 'Midnight Purple',
    colors: {
      brand: '#9b59b6', brandHover: '#8e44ad',
      bgPrimary: '#1a1025', bgSecondary: '#150d1e', bgTertiary: '#0f0a15', bgFloating: '#0a0710',
      textPrimary: '#e8d5f5', textSecondary: '#a78bbe', textMuted: '#6b4f82',
      gradientEnabled: true, gradientFrom: '#1a1025', gradientVia: '#2d1b4e', gradientTo: '#1a1025', gradientAngle: 135,
    },
  },
  {
    label: 'Ocean Blue',
    colors: {
      brand: '#0ea5e9', brandHover: '#0284c7',
      bgPrimary: '#0c1929', bgSecondary: '#081422', bgTertiary: '#060f1a', bgFloating: '#040a12',
      textPrimary: '#cce7f5', textSecondary: '#7fb3d4', textMuted: '#4a7a9e',
      gradientEnabled: true, gradientFrom: '#0c1929', gradientVia: '#0c2d4a', gradientTo: '#0c1929', gradientAngle: 180,
    },
  },
  {
    label: 'Forest Green',
    colors: {
      brand: '#22c55e', brandHover: '#16a34a',
      bgPrimary: '#0d1f12', bgSecondary: '#0a1a0e', bgTertiary: '#07140a', bgFloating: '#050f07',
      textPrimary: '#d1f0db', textSecondary: '#7dc09a', textMuted: '#4a8a66',
    },
  },
  {
    label: 'Rose Gold',
    colors: {
      brand: '#f43f5e', brandHover: '#e11d48',
      bgPrimary: '#1f0d14', bgSecondary: '#1a0a10', bgTertiary: '#14080c', bgFloating: '#0f0508',
      textPrimary: '#f5d1da', textSecondary: '#c07d8f', textMuted: '#8a4a5c',
      gradientEnabled: true, gradientFrom: '#1f0d14', gradientVia: '#2d1020', gradientTo: '#1f0d14', gradientAngle: 45,
    },
  },
  {
    label: 'Sunset',
    colors: {
      brand: '#f97316', brandHover: '#ea580c',
      bgPrimary: '#1a130d', bgSecondary: '#150f0a', bgTertiary: '#100c08', bgFloating: '#0a0805',
      textPrimary: '#f5e0cc', textSecondary: '#c09a70', textMuted: '#8a6a46',
      gradientEnabled: true, gradientFrom: '#1a130d', gradientVia: '#2d1a10', gradientTo: '#1a0d1a', gradientAngle: 135,
    },
  },
];

const ColorInput: React.FC<{
  label: string;
  value: string | undefined;
  defaultVal: string;
  onChange: (v: string) => void;
  onReset: () => void;
}> = ({ label, value, defaultVal, onChange, onReset }) => (
  <div className="flex items-center gap-3 py-1.5">
    <input
      type="color"
      value={value || defaultVal}
      onChange={(e) => onChange(e.target.value)}
      className="w-8 h-8 rounded cursor-pointer border border-gray-600 bg-transparent p-0.5"
    />
    <div className="flex-1 min-w-0">
      <div className="text-sm text-dc-primary">{label}</div>
      <div className="text-xs text-dc-muted font-mono">{value || defaultVal}</div>
    </div>
    {value && (
      <button
        onClick={onReset}
        className="text-xs text-dc-muted hover:text-dc-primary px-2 py-1 rounded hover:bg-[var(--bg-modifier-hover)] transition-colors"
      >
        Reset
      </button>
    )}
  </div>
);

const AppearanceTab: React.FC = () => {
  const theme = useStore((s) => s.theme);
  const setTheme = useStore((s) => s.setTheme);
  const customTheme = useStore((s) => s.customTheme);
  const setCustomTheme = useStore((s) => s.setCustomTheme);
  const resetCustomTheme = useStore((s) => s.resetCustomTheme);
  const addToast = useStore((s) => s.addToast);

  const isDark = theme === 'dark';
  const defaults = {
    brand: isDark ? '#5865f2' : '#5865f2',
    brandHover: isDark ? '#4752c4' : '#4752c4',
    bgPrimary: isDark ? '#313338' : '#ffffff',
    bgSecondary: isDark ? '#2b2d31' : '#f2f3f5',
    bgTertiary: isDark ? '#1e1f22' : '#e3e5e8',
    bgFloating: isDark ? '#111214' : '#ffffff',
    textPrimary: isDark ? '#dbdee1' : '#313338',
    textSecondary: isDark ? '#949ba4' : '#5c5e66',
    textMuted: isDark ? '#6d6f78' : '#80848e',
    accentGreen: '#23a55a',
    accentYellow: '#f0b232',
    accentRed: '#f23f43',
  };

  const setColor = (key: keyof typeof defaults) => (v: string) => {
    setCustomTheme({ [key]: v });
  };
  const resetColor = (key: string) => () => {
    setCustomTheme({ [key]: undefined } as any);
  };

  const applyPreset = (preset: typeof PRESETS[number]) => {
    resetCustomTheme();
    if (Object.keys(preset.colors).length > 0) {
      // Small delay so reset is applied first
      setTimeout(() => setCustomTheme(preset.colors), 0);
    }
    addToast({ message: `Applied "${preset.label}" theme`, type: 'success' });
  };

  const hasCustomizations = Object.values(customTheme).some((v) => v !== undefined && v !== false);

  return (
    <div>
      <h2 className="text-xl font-bold text-dc-primary mb-5">Appearance</h2>

      {/* Theme */}
      <section className="mb-8">
        <h3 className="text-xs font-semibold uppercase text-dc-muted tracking-wide mb-3">Theme</h3>
        <div className="flex gap-4">
          <ThemeCard
            label="Dark"
            icon={<Moon size={28} />}
            active={theme === 'dark'}
            onClick={() => setTheme('dark')}
            bgPreview="#313338"
          />
          <ThemeCard
            label="Light"
            icon={<Sun size={28} />}
            active={theme === 'light'}
            onClick={() => setTheme('light')}
            bgPreview="#ffffff"
          />
        </div>
      </section>

      {/* Presets */}
      <section className="mb-8">
        <h3 className="text-xs font-semibold uppercase text-dc-muted tracking-wide mb-3">Color Presets</h3>
        <div className="grid grid-cols-3 gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              onClick={() => applyPreset(p)}
              className="flex flex-col items-center gap-1.5 p-3 rounded-lg border border-transparent hover:border-[var(--brand)] transition-all"
              style={{ backgroundColor: 'var(--bg-secondary)' }}
            >
              <div className="flex gap-1">
                <div className="w-4 h-4 rounded-full" style={{ backgroundColor: p.colors.brand || '#5865f2' }} />
                <div className="w-4 h-4 rounded-full" style={{ backgroundColor: p.colors.bgPrimary || '#313338' }} />
                <div className="w-4 h-4 rounded-full" style={{ backgroundColor: p.colors.bgTertiary || '#1e1f22' }} />
              </div>
              <span className="text-xs text-dc-primary font-medium">{p.label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Custom Colors */}
      <section className="mb-8">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-semibold uppercase text-dc-muted tracking-wide">Custom Colors</h3>
          {hasCustomizations && (
            <button
              onClick={() => {
                resetCustomTheme();
                addToast({ message: 'Theme reset to defaults', type: 'info' });
              }}
              className="text-xs text-[var(--red)] hover:underline"
            >
              Reset All
            </button>
          )}
        </div>
        <div className="rounded-lg p-4 space-y-1" style={{ backgroundColor: 'var(--bg-secondary)' }}>
          <div className="text-[11px] font-semibold uppercase text-dc-muted tracking-wide mb-2">Brand</div>
          <ColorInput label="Brand Color" value={customTheme.brand} defaultVal={defaults.brand} onChange={setColor('brand')} onReset={resetColor('brand')} />
          <ColorInput label="Brand Hover" value={customTheme.brandHover} defaultVal={defaults.brandHover} onChange={setColor('brandHover')} onReset={resetColor('brandHover')} />

          <div className="text-[11px] font-semibold uppercase text-dc-muted tracking-wide mt-4 mb-2">Backgrounds</div>
          <ColorInput label="Primary" value={customTheme.bgPrimary} defaultVal={defaults.bgPrimary} onChange={setColor('bgPrimary')} onReset={resetColor('bgPrimary')} />
          <ColorInput label="Secondary" value={customTheme.bgSecondary} defaultVal={defaults.bgSecondary} onChange={setColor('bgSecondary')} onReset={resetColor('bgSecondary')} />
          <ColorInput label="Tertiary" value={customTheme.bgTertiary} defaultVal={defaults.bgTertiary} onChange={setColor('bgTertiary')} onReset={resetColor('bgTertiary')} />
          <ColorInput label="Floating / Popups" value={customTheme.bgFloating} defaultVal={defaults.bgFloating} onChange={setColor('bgFloating')} onReset={resetColor('bgFloating')} />

          <div className="text-[11px] font-semibold uppercase text-dc-muted tracking-wide mt-4 mb-2">Text</div>
          <ColorInput label="Primary Text" value={customTheme.textPrimary} defaultVal={defaults.textPrimary} onChange={setColor('textPrimary')} onReset={resetColor('textPrimary')} />
          <ColorInput label="Secondary Text" value={customTheme.textSecondary} defaultVal={defaults.textSecondary} onChange={setColor('textSecondary')} onReset={resetColor('textSecondary')} />
          <ColorInput label="Muted Text" value={customTheme.textMuted} defaultVal={defaults.textMuted} onChange={setColor('textMuted')} onReset={resetColor('textMuted')} />

          <div className="text-[11px] font-semibold uppercase text-dc-muted tracking-wide mt-4 mb-2">Accent</div>
          <ColorInput label="Green" value={customTheme.accentGreen} defaultVal={defaults.accentGreen} onChange={setColor('accentGreen')} onReset={resetColor('accentGreen')} />
          <ColorInput label="Yellow" value={customTheme.accentYellow} defaultVal={defaults.accentYellow} onChange={setColor('accentYellow')} onReset={resetColor('accentYellow')} />
          <ColorInput label="Red" value={customTheme.accentRed} defaultVal={defaults.accentRed} onChange={setColor('accentRed')} onReset={resetColor('accentRed')} />
        </div>
      </section>

      {/* Gradient */}
      <section className="mb-8">
        <h3 className="text-xs font-semibold uppercase text-dc-muted tracking-wide mb-3">Background Gradient</h3>
        <div className="rounded-lg p-4 space-y-3" style={{ backgroundColor: 'var(--bg-secondary)' }}>
          <label className="flex items-center gap-3 cursor-pointer">
            <ToggleSwitch
              checked={!!customTheme.gradientEnabled}
              onChange={() => setCustomTheme({ gradientEnabled: !customTheme.gradientEnabled })}
            />
            <span className="text-sm text-dc-primary">Enable background gradient</span>
          </label>
          {customTheme.gradientEnabled && (
            <>
              <div className="flex gap-3 items-end">
                <div>
                  <div className="text-xs text-dc-muted mb-1">From</div>
                  <input
                    type="color"
                    value={customTheme.gradientFrom || '#1a1025'}
                    onChange={(e) => setCustomTheme({ gradientFrom: e.target.value })}
                    className="w-10 h-10 rounded cursor-pointer border border-gray-600 bg-transparent p-0.5"
                  />
                </div>
                <div>
                  <div className="text-xs text-dc-muted mb-1">Via</div>
                  <input
                    type="color"
                    value={customTheme.gradientVia || '#2d1b4e'}
                    onChange={(e) => setCustomTheme({ gradientVia: e.target.value })}
                    className="w-10 h-10 rounded cursor-pointer border border-gray-600 bg-transparent p-0.5"
                  />
                </div>
                <div>
                  <div className="text-xs text-dc-muted mb-1">To</div>
                  <input
                    type="color"
                    value={customTheme.gradientTo || '#1a1025'}
                    onChange={(e) => setCustomTheme({ gradientTo: e.target.value })}
                    className="w-10 h-10 rounded cursor-pointer border border-gray-600 bg-transparent p-0.5"
                  />
                </div>
                <div className="flex-1">
                  <div className="text-xs text-dc-muted mb-1">Angle — {customTheme.gradientAngle ?? 135}°</div>
                  <input
                    type="range"
                    min={0}
                    max={360}
                    value={customTheme.gradientAngle ?? 135}
                    onChange={(e) => setCustomTheme({ gradientAngle: Number(e.target.value) })}
                    className="w-full accent-[var(--brand)] h-2 cursor-pointer"
                  />
                </div>
              </div>
              {/* Preview */}
              <div
                className="h-12 rounded-lg border border-gray-700"
                style={{
                  background: `linear-gradient(${customTheme.gradientAngle ?? 135}deg, ${customTheme.gradientFrom || '#1a1025'}, ${customTheme.gradientVia || '#2d1b4e'}, ${customTheme.gradientTo || '#1a1025'})`,
                }}
              />
            </>
          )}
        </div>
      </section>

      {/* Font */}
      <section className="mb-8">
        <h3 className="text-xs font-semibold uppercase text-dc-muted tracking-wide mb-3">Font Family</h3>
        <div className="rounded-lg p-4" style={{ backgroundColor: 'var(--bg-secondary)' }}>
          <select
            value={customTheme.fontFamily || ''}
            onChange={(e) => setCustomTheme({ fontFamily: e.target.value || undefined })}
            className="w-full px-3 py-2 bg-dc-input text-dc-primary rounded text-sm border-none outline-none cursor-pointer"
          >
            {FONT_OPTIONS.map((f) => (
              <option key={f.value} value={f.value}>{f.label}</option>
            ))}
          </select>
          {customTheme.fontFamily && (
            <div className="mt-3 p-3 rounded" style={{ backgroundColor: 'var(--bg-primary)' }}>
              <p className="text-dc-primary text-sm" style={{ fontFamily: `${customTheme.fontFamily}, sans-serif` }}>
                The quick brown fox jumps over the lazy dog. 🦊
              </p>
              <p className="text-dc-muted text-xs mt-1" style={{ fontFamily: `${customTheme.fontFamily}, sans-serif` }}>
                ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789
              </p>
            </div>
          )}
          <p className="text-xs text-dc-muted mt-2">
            Fonts are loaded from Google Fonts. Make sure you have internet access for non-default fonts.
          </p>
        </div>
      </section>
    </div>
  );
};

const ThemeCard: React.FC<{
  label: string;
  icon: React.ReactNode;
  active: boolean;
  onClick: () => void;
  bgPreview: string;
}> = ({ label, icon, active, onClick, bgPreview }) => (
  <button
    onClick={onClick}
    className={clsx(
      'flex flex-col items-center gap-2 p-4 rounded-lg border-2 transition-all w-[120px]',
      active ? 'border-[var(--brand)]' : 'border-transparent hover:opacity-80'
    )}
    style={{ backgroundColor: 'var(--bg-secondary)' }}
  >
    <div
      className="w-16 h-16 rounded-lg flex items-center justify-center"
      style={{ backgroundColor: bgPreview, color: bgPreview === '#ffffff' ? '#313338' : '#ffffff' }}
    >
      {icon}
    </div>
    <span className="text-sm font-medium text-dc-primary">{label}</span>
    <div
      className={clsx(
        'w-4 h-4 rounded-full border-2 flex items-center justify-center',
        active ? 'border-[var(--brand)]' : 'border-[var(--text-muted)]'
      )}
    >
      {active && <div className="w-2 h-2 rounded-full bg-[var(--brand)]" />}
    </div>
  </button>
);

/* ═══════════════════════════════════════════════════════
   Tab – Accessibility
   ═══════════════════════════════════════════════════════ */
const AccessibilityTab: React.FC = () => {
  const density = useStore((s) => s.density);
  const setDensity = useStore((s) => s.setDensity);
  const chatFontSize = useStore((s) => s.chatFontSize);
  const setChatFontSize = useStore((s) => s.setChatFontSize);

  return (
    <div>
      <h2 className="text-xl font-bold text-dc-primary mb-5">Accessibility</h2>

      {/* Message Display */}
      <section className="mb-8">
        <h3 className="text-xs font-semibold uppercase text-dc-muted tracking-wide mb-3">Message Display</h3>
        <div className="space-y-3">
          <label
            className={clsx(
              'flex items-center gap-3 p-3 rounded-lg cursor-pointer border-2 transition-colors',
              density === 'cozy' ? 'border-[var(--brand)]' : 'border-transparent'
            )}
            style={{ backgroundColor: 'var(--bg-secondary)' }}
          >
            <input
              type="radio"
              name="density"
              checked={density === 'cozy'}
              onChange={() => setDensity('cozy')}
              className="accent-[var(--brand)]"
            />
            <div>
              <div className="text-sm font-medium text-dc-primary">Cozy</div>
              <div className="text-xs text-dc-muted">Display messages with avatars and wider spacing</div>
            </div>
          </label>
          <label
            className={clsx(
              'flex items-center gap-3 p-3 rounded-lg cursor-pointer border-2 transition-colors',
              density === 'compact' ? 'border-[var(--brand)]' : 'border-transparent'
            )}
            style={{ backgroundColor: 'var(--bg-secondary)' }}
          >
            <input
              type="radio"
              name="density"
              checked={density === 'compact'}
              onChange={() => setDensity('compact')}
              className="accent-[var(--brand)]"
            />
            <div>
              <div className="text-sm font-medium text-dc-primary">Compact</div>
              <div className="text-xs text-dc-muted">Fit more messages on screen without avatars</div>
            </div>
          </label>
        </div>
      </section>

      {/* Chat Font Size */}
      <section className="mb-8">
        <h3 className="text-xs font-semibold uppercase text-dc-muted tracking-wide mb-3">
          Chat Font Size — {chatFontSize}px
        </h3>
        <div className="flex items-center gap-3 p-4 rounded-lg" style={{ backgroundColor: 'var(--bg-secondary)' }}>
          <span className="text-xs text-dc-muted font-bold">12px</span>
          <input
            type="range"
            min={12}
            max={24}
            value={chatFontSize}
            onChange={(e) => setChatFontSize(Number(e.target.value))}
            className="flex-1 accent-[var(--brand)] h-2 cursor-pointer"
          />
          <span className="text-xs text-dc-muted font-bold">24px</span>
        </div>
        {/* Preview */}
        <div className="mt-3 p-3 rounded-lg" style={{ backgroundColor: 'var(--bg-secondary)' }}>
          <div className="text-[11px] text-dc-muted uppercase font-semibold mb-2">Preview</div>
          <p className="text-dc-primary" style={{ fontSize: `${chatFontSize}px`, lineHeight: '1.375' }}>
            This is what your messages will look like at {chatFontSize}px.
          </p>
        </div>
      </section>
    </div>
  );
};

/* ═══════════════════════════════════════════════════════
   Tab – Voice & Video
   ═══════════════════════════════════════════════════════ */
const VoiceTab: React.FC = () => {
  const currentMuted = useStore((s) => s.currentMuted);
  const currentDeafened = useStore((s) => s.currentDeafened);
  const toggleMute = useStore((s) => s.toggleMute);
  const toggleDeafen = useStore((s) => s.toggleDeafen);

  return (
    <div>
      <h2 className="text-xl font-bold text-dc-primary mb-5">Voice & Video</h2>

      <section className="space-y-4">
        <div className="p-4 rounded-lg" style={{ backgroundColor: 'var(--bg-secondary)' }}>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-dc-primary">Microphone</div>
              <div className="text-xs text-dc-muted">{currentMuted ? 'Muted' : 'Active'}</div>
            </div>
            <ToggleSwitch checked={!currentMuted} onChange={toggleMute} />
          </div>
        </div>

        <div className="p-4 rounded-lg" style={{ backgroundColor: 'var(--bg-secondary)' }}>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-dc-primary">Speaker / Headphones</div>
              <div className="text-xs text-dc-muted">{currentDeafened ? 'Deafened' : 'Active'}</div>
            </div>
            <ToggleSwitch checked={!currentDeafened} onChange={toggleDeafen} />
          </div>
        </div>

        <div className="text-xs text-dc-muted mt-2">
          Microphone and headphones are independent controls. You can mute your mic without deafening,
          and vice versa.
        </div>
      </section>
    </div>
  );
};

const ToggleSwitch: React.FC<{ checked: boolean; onChange: () => void }> = ({ checked, onChange }) => (
  <button
    onClick={onChange}
    className={clsx(
      'w-10 h-6 rounded-full relative transition-colors',
      checked ? 'bg-[var(--brand)]' : 'bg-[var(--bg-modifier-active,#72767d)]'
    )}
    aria-label="Toggle"
  >
    <div
      className={clsx(
        'w-4 h-4 rounded-full bg-white absolute top-1 transition-transform',
        checked ? 'translate-x-5' : 'translate-x-1'
      )}
    />
  </button>
);

/* ═══════════════════════════════════════════════════════
   Tab – Keybinds
   ═══════════════════════════════════════════════════════ */
const KeybindsTab: React.FC = () => {
  const keybinds = [
    { action: 'Command Palette', shortcut: 'Ctrl + K' },
    { action: 'Toggle Member List', shortcut: 'Ctrl + Shift + M' },
    { action: 'Close Panel / Modal', shortcut: 'Escape' },
    { action: 'Send Message', shortcut: 'Enter' },
    { action: 'New Line', shortcut: 'Shift + Enter' },
    { action: 'Edit Last Message', shortcut: '↑ (in empty field)' },
    { action: 'Mention Autocomplete', shortcut: '@ + type name' },
    { action: 'Channel Link', shortcut: '# + type name' },
    { action: 'Emoji Picker', shortcut: 'Click 😊 button' },
  ];

  return (
    <div>
      <h2 className="text-xl font-bold text-dc-primary mb-5">Keybinds</h2>
      <div className="rounded-lg overflow-hidden" style={{ backgroundColor: 'var(--bg-secondary)' }}>
        {keybinds.map((kb, i) => (
          <div
            key={kb.action}
            className={clsx('flex items-center justify-between px-4 py-3', i > 0 && 'border-t')}
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <span className="text-sm text-dc-primary">{kb.action}</span>
            <kbd
              className="text-xs px-2 py-1 rounded font-mono"
              style={{ backgroundColor: 'var(--bg-primary)', color: 'var(--text-muted)' }}
            >
              {kb.shortcut}
            </kbd>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════════════════════
   Tab – Activity Settings
   ═══════════════════════════════════════════════════════ */
const ActivityTab: React.FC = () => {
  const botActive = useStore((s) => s.botActive);
  const toggleBotActivity = useStore((s) => s.toggleBotActivity);

  return (
    <div>
      <h2 className="text-xl font-bold text-dc-primary mb-5">Activity Settings</h2>

      <div className="p-4 rounded-lg" style={{ backgroundColor: 'var(--bg-secondary)' }}>
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-medium text-dc-primary">Bot Activity</div>
            <div className="text-xs text-dc-muted mt-0.5">
              When enabled, simulated bot users will send messages and react to create a lively demo environment.
            </div>
          </div>
          <ToggleSwitch checked={botActive} onChange={toggleBotActivity} />
        </div>
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════════════════════
   Tab – About
   ═══════════════════════════════════════════════════════ */
const AboutTab: React.FC = () => {
  const features = [
    { icon: <Hash size={18} />, title: 'Unlimited Channels', desc: 'Create as many text & voice channels as you need — no limits.' },
    { icon: <Smile size={18} />, title: 'Unlimited Emojis', desc: 'Upload unlimited custom server emojis. No paywall. Ever.' },
    { icon: <Upload size={18} />, title: 'No Upload Limits', desc: 'Share files of any size without being forced into a subscription.' },
    { icon: <Shield size={18} />, title: 'Full Permission System', desc: 'Granular roles & permissions for every channel and member.' },
    { icon: <Sparkles size={18} />, title: 'Custom Themes', desc: 'Personalize your UI with custom colors, gradients, and fonts.' },
    { icon: <Zap size={18} />, title: 'Threads & Markdown', desc: 'Rich message formatting, inline threads, and mentions — built in.' },
  ];

  return (
    <div className="space-y-8">
      {/* Hero */}
      <div className="text-center py-8">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 mb-4 shadow-lg shadow-purple-500/25">
          <Hash size={40} className="text-white" />
        </div>
        <h2 className="text-3xl font-bold text-white mt-2">Project Crystal</h2>
        <p className="text-gray-400 text-sm mt-1">Version 1.0.0 &middot; Open Source</p>
        <p className="text-gray-500 text-xs mt-1">Built with React + TypeScript + Tailwind + Zustand</p>
      </div>

      {/* Philosophy */}
      <div className="bg-gradient-to-r from-indigo-500/10 to-purple-500/10 border border-indigo-500/20 rounded-lg p-5">
        <div className="flex items-center gap-2 mb-2">
          <Heart size={18} className="text-pink-400" />
          <h3 className="text-white font-semibold">Our Philosophy</h3>
        </div>
        <p className="text-gray-300 text-sm leading-relaxed">
          Communication tools should empower everyone — not gate core features behind a paywall.
          Project Crystal gives you <span className="text-indigo-400 font-medium">everything</span> from
          day one: unlimited emojis, custom themes, full admin controls, and zero artificial restrictions.
          No &ldquo;Nitro&rdquo;. No tiers. Just a great app.
        </p>
      </div>

      {/* Feature Grid */}
      <div>
        <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Features</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {features.map((f, i) => (
            <div key={i} className="bg-[#2b2d31] rounded-lg p-4 flex gap-3 items-start hover:bg-[#32343a] transition-colors">
              <div className="text-indigo-400 mt-0.5 shrink-0">{f.icon}</div>
              <div>
                <p className="text-white text-sm font-medium">{f.title}</p>
                <p className="text-gray-400 text-xs mt-0.5">{f.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Tech & Credits */}
      <div className="border-t border-gray-700 pt-5 space-y-3">
        <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Built With</h3>
        <div className="flex flex-wrap gap-2">
          {['React 18', 'TypeScript 5', 'Vite 6', 'Tailwind CSS 3', 'Zustand 4', 'Lucide Icons'].map((t) => (
            <span key={t} className="px-2.5 py-1 bg-[#2b2d31] text-gray-300 text-xs rounded-full border border-gray-700">
              {t}
            </span>
          ))}
        </div>
      </div>

      <div className="border-t border-gray-700 pt-5">
        <div className="flex items-center gap-2 text-gray-400 text-sm">
          <Github size={16} />
          <span>Open source — because communication should be free.</span>
        </div>
        <p className="text-gray-600 text-xs mt-3">
          Made with <Heart size={10} className="inline text-pink-500" /> — no paywalls, no premium tiers, no Nitro.
        </p>
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════════════════════
   Tab – Danger Zone (Reset)
   ═══════════════════════════════════════════════════════ */
const DangerTab: React.FC = () => {
  const resetData = useStore((s) => s.resetData);
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div>
      <h2 className="text-xl font-bold text-[var(--red)] mb-5">Danger Zone</h2>

      <div className="p-4 rounded-lg" style={{ backgroundColor: 'var(--bg-secondary)' }}>
        <div className="text-sm text-dc-primary mb-1">Reset All Demo Data</div>
        <p className="text-xs text-dc-muted mb-4">
          This will clear all local data and restore the default demo state. All messages, servers, and settings will be lost.
        </p>

        {!confirmReset ? (
          <button
            onClick={() => setConfirmReset(true)}
            className="px-4 py-2 rounded text-sm font-medium text-white transition-colors"
            style={{ backgroundColor: 'var(--red)' }}
          >
            Reset Demo Data
          </button>
        ) : (
          <div className="flex items-center gap-3">
            <span className="text-sm text-[var(--red)] font-medium">Are you sure?</span>
            <button
              onClick={() => { resetData(); setConfirmReset(false); }}
              className="px-4 py-2 rounded text-sm font-medium text-white transition-colors"
              style={{ backgroundColor: 'var(--red)' }}
            >
              Yes, Reset Everything
            </button>
            <button
              onClick={() => setConfirmReset(false)}
              className="px-4 py-2 rounded text-sm font-medium text-dc-secondary hover:underline"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
