import React, { useRef } from 'react';
import { Download, ImagePlus, Music, Smartphone, Trash2, User } from 'lucide-react';
import type { AppSettings, AvatarMode, CallTheme, ConnectToneMode } from '../types';
import { getInitials } from '../utils/formatters';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  mode: 'caller' | 'settings';
  settings: AppSettings;
  avatarUrl: string | null;
  localTrackCount: number;
  sensorSupported: boolean;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onUploadAvatar: (file: File) => void;
  onRemoveAvatar: () => void;
  onUploadCustomIntro: (file: File) => void;
  onRemoveCustomIntro: () => void;
  onClearImportedTracks: () => void;
}

const AVATAR_COLORS = ['#2563EB', '#0D9488', '#4F46E5', '#DB2777', '#D97706', '#334155'];

const CALLER_PRESETS = [
  { label: 'Mom · Mobile', callerName: 'Mom', callerSubtitle: 'Mobile', color: '#2563EB' },
  {
    label: 'Office · +91 98XXX',
    callerName: 'Office',
    callerSubtitle: '+91 98204 11902',
    color: '#0D9488',
  },
  {
    label: 'Rahul · Mobile',
    callerName: 'Rahul',
    callerSubtitle: 'Mobile',
    color: '#4F46E5',
  },
  {
    label: 'Unknown · Private',
    callerName: '+91 90012 44810',
    callerSubtitle: 'India',
    color: '#334155',
  },
];

export const SettingsView: React.FC<SettingsViewProps> = ({
  mode,
  settings,
  avatarUrl,
  localTrackCount,
  sensorSupported,
  onUpdateSettings,
  onUploadAvatar,
  onRemoveAvatar,
  onUploadCustomIntro,
  onRemoveCustomIntro,
  onClearImportedTracks,
}) => {
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const introInputRef = useRef<HTMLInputElement | null>(null);

  const ToggleRow: React.FC<{
    title: string;
    description: string;
    checked: boolean;
    onChange: (next: boolean) => void;
  }> = ({ title, description, checked, onChange }) => (
    <div className="flex items-center justify-between gap-4 py-3.5">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-slate-100">{title}</p>
        <p className="mt-0.5 text-xs text-slate-400 leading-relaxed">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
          checked ? 'bg-[#0381FE]' : 'bg-slate-700'
        }`}
      >
        <span
          className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );

  return (
    <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 py-5 pb-28 lg:pb-12 space-y-6">
      <input
        ref={avatarInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onUploadAvatar(file);
          e.target.value = '';
        }}
      />
      <input
        ref={introInputRef}
        type="file"
        accept="audio/*,.mp3,.wav,.m4a,.ogg"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onUploadCustomIntro(file);
          e.target.value = '';
        }}
      />

      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white">
          {mode === 'caller' ? 'Fake Caller ID Studio' : 'Audio & App Settings'}
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          {mode === 'caller'
            ? 'Customize your Samsung One UI call identity so glances look completely authentic.'
            : 'Configure earpiece audio EQ, connect chimes, proximity blackout, and Web-to-APK readiness.'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Caller ID Customization Panel */}
        <section
          className={`space-y-5 rounded-2xl border border-slate-800/90 bg-slate-900/50 p-5 ${
            mode === 'caller' ? 'lg:col-span-7' : 'lg:col-span-6'
          }`}
        >
          <h2 className="font-display text-base font-semibold text-white">
            Caller Identity & Theme
          </h2>

          {/* Quick Presets */}
          <div>
            <p className="text-xs font-medium text-slate-400 mb-2">Quick Contact Presets</p>
            <div className="flex flex-wrap gap-2">
              {CALLER_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() =>
                    onUpdateSettings({
                      callerName: preset.callerName,
                      callerSubtitle: preset.callerSubtitle,
                      avatarColor: preset.color,
                    })
                  }
                  className="min-h-[38px] rounded-xl border border-slate-700/80 bg-slate-800/70 px-3 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-slate-300">Caller Name</span>
              <input
                type="text"
                value={settings.callerName}
                onChange={(e) => onUpdateSettings({ callerName: e.target.value })}
                placeholder="Mom"
                className="mt-1.5 h-11 w-full rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 text-sm text-white focus:border-[#0381FE] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-300">Phone Number / Subtitle</span>
              <input
                type="text"
                value={settings.callerSubtitle}
                onChange={(e) => onUpdateSettings({ callerSubtitle: e.target.value })}
                placeholder="Mobile"
                className="mt-1.5 h-11 w-full rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 text-sm text-white focus:border-[#0381FE] focus:outline-none"
              />
            </label>
          </div>

          {/* Avatar Mode */}
          <div>
            <span className="text-xs font-medium text-slate-300">Avatar Style</span>
            <div className="mt-2 grid grid-cols-3 gap-2 rounded-xl border border-slate-800 bg-slate-950/50 p-1">
              {(
                [
                  { id: 'monogram', label: 'Monogram' },
                  { id: 'photo', label: 'Local Photo' },
                  { id: 'silhouette', label: 'Silhouette' },
                ] as Array<{ id: AvatarMode; label: string }>
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onUpdateSettings({ avatarMode: item.id })}
                  className={`min-h-[38px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    settings.avatarMode === item.id
                      ? 'bg-[#0381FE] text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {settings.avatarMode === 'monogram' && (
              <div className="mt-3 flex items-center gap-2.5">
                {AVATAR_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => onUpdateSettings({ avatarColor: color })}
                    aria-label={`Select avatar color ${color}`}
                    className={`h-8 w-8 rounded-full transition-transform ${
                      settings.avatarColor === color ? 'ring-2 ring-white scale-110' : ''
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            )}

            {settings.avatarMode === 'photo' && (
              <div className="mt-3 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-3.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
                >
                  <ImagePlus className="w-4 h-4" />
                  {avatarUrl ? 'Change Photo' : 'Pick Local Image'}
                </button>
                {avatarUrl && (
                  <button
                    type="button"
                    onClick={onRemoveAvatar}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 text-xs text-red-400 hover:bg-red-500/10"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove
                  </button>
                )}
              </div>
            )}
          </div>

          {/* One UI Background Style */}
          <div>
            <span className="text-xs font-medium text-slate-300">One UI Call Background</span>
            <div className="mt-2 grid grid-cols-3 gap-2 rounded-xl border border-slate-800 bg-slate-950/50 p-1">
              {(
                [
                  { id: 'oneui-dark', label: 'One UI Dark' },
                  { id: 'oneui-light', label: 'One UI Light' },
                  { id: 'blurred-avatar', label: 'Blurred Avatar' },
                ] as Array<{ id: CallTheme; label: string }>
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onUpdateSettings({ callTheme: item.id })}
                  className={`min-h-[38px] rounded-lg px-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    settings.callTheme === item.id
                      ? 'bg-[#0381FE] text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Live Preview (in Caller mode) OR Audio & Hardware Settings */}
        {mode === 'caller' ? (
          <aside className="lg:col-span-5 rounded-2xl border border-slate-800/90 bg-slate-900/50 p-5">
            <h2 className="font-display text-base font-semibold text-white mb-4">
              Live Samsung One UI Preview
            </h2>
            <div
              className="relative mx-auto max-w-[300px] overflow-hidden rounded-[28px] border border-white/15 px-5 py-8 text-center shadow-2xl"
              style={
                settings.callTheme === 'oneui-light'
                  ? {
                      background: 'linear-gradient(170deg, #F4F8FC 0%, #E3EDF7 100%)',
                      color: '#0F172A',
                    }
                  : {
                      background: 'linear-gradient(170deg, #07131F 0%, #0E2B40 100%)',
                      color: '#F8FAFC',
                    }
              }
            >
              {settings.callTheme === 'blurred-avatar' && (
                <div
                  className="pointer-events-none absolute inset-0 opacity-60 blur-2xl"
                  style={{
                    background: avatarUrl
                      ? `url(${avatarUrl}) center/cover`
                      : `radial-gradient(circle at 50% 30%, ${settings.avatarColor}, #07131F 75%)`,
                  }}
                />
              )}
              <div className="relative z-10">
                <p className="font-mono-num text-[11px] opacity-80">HD VoLTE · 00:14</p>
                <div className="my-6 flex justify-center">
                  {settings.avatarMode === 'photo' && avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={settings.callerName}
                      className="h-20 w-20 rounded-full object-cover shadow-lg"
                    />
                  ) : settings.avatarMode === 'silhouette' ? (
                    <div className="flex h-20 w-20 items-center justify-center rounded-full bg-white/15">
                      <User className="h-9 w-9" />
                    </div>
                  ) : (
                    <div
                      className="flex h-20 w-20 items-center justify-center rounded-full text-2xl font-display font-semibold text-white shadow-lg"
                      style={{ backgroundColor: settings.avatarColor }}
                    >
                      {getInitials(settings.callerName)}
                    </div>
                  )}
                </div>
                <p className="font-display text-2xl font-medium">
                  {settings.callerName || 'Unknown'}
                </p>
                <p className="mt-1 text-xs opacity-80">
                  {settings.callerSubtitle || 'Mobile'} · Earpiece
                </p>
                <div className="mt-8 flex justify-center">
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#E12D39] text-white text-xs font-medium">
                    End
                  </span>
                </div>
              </div>
            </div>
          </aside>
        ) : (
          <section className="lg:col-span-6 space-y-5">
            {/* Audio & Behavior Switches */}
            <div className="rounded-2xl border border-slate-800/90 bg-slate-900/50 p-5 divide-y divide-slate-800/80">
              <h2 className="font-display text-base font-semibold text-white pb-3">
                Audio & Proximity Behavior
              </h2>

              <ToggleRow
                title="Call Audio EQ"
                description="Gentle 300Hz–3.4kHz voice-bandpass filter & compression so playback resembles real phone call acoustics."
                checked={settings.callEqEnabled}
                onChange={(v) => onUpdateSettings({ callEqEnabled: v })}
              />

              <ToggleRow
                title="Fake Call Connect Tone"
                description="Plays a brief 1.2s call connect chime or custom local voice intro when starting a track."
                checked={settings.connectToneEnabled}
                onChange={(v) => onUpdateSettings({ connectToneEnabled: v })}
              />

              {settings.connectToneEnabled && (
                <div className="py-3.5 space-y-3">
                  <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-800 bg-slate-950/50 p-1">
                    {(
                      [
                        { id: 'chime', label: 'Built-in Chime' },
                        { id: 'custom', label: 'Custom Clip' },
                      ] as Array<{ id: ConnectToneMode; label: string }>
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => onUpdateSettings({ connectToneMode: m.id })}
                        className={`min-h-[36px] rounded-lg text-xs font-medium ${
                          settings.connectToneMode === m.id
                            ? 'bg-[#0381FE] text-white'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>

                  {settings.connectToneMode === 'custom' && (
                    <div className="flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => introInputRef.current?.click()}
                        className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-3.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
                      >
                        <Music className="w-4 h-4" />
                        {settings.customIntroName || 'Pick short audio clip'}
                      </button>
                      {settings.customIntroName && (
                        <button
                          type="button"
                          onClick={onRemoveCustomIntro}
                          className="text-xs text-red-400 hover:underline"
                        >
                          Reset
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              <ToggleRow
                title="Proximity Screen Blackout"
                description={
                  sensorSupported
                    ? 'Hardware proximity sensor detected. Automatically blacks out screen near ear.'
                    : 'Enables AMOLED ear blackout button & touch-lock shield during calls.'
                }
                checked={settings.proximityBlackoutEnabled}
                onChange={(v) => onUpdateSettings({ proximityBlackoutEnabled: v })}
              />

              <ToggleRow
                title="Auto-start call on app launch"
                description="Launches directly into the Samsung Active Call screen and begins playback on startup."
                checked={settings.autoStartCall}
                onChange={(v) => onUpdateSettings({ autoStartCall: v })}
              />

              {/* Discreet Earpiece Gain Slider */}
              <div className="py-3.5">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-medium text-slate-200">Earpiece Discreet Output Level</span>
                  <span className="font-mono-num text-slate-400">
                    {Math.round(settings.earpieceGain * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={0.75}
                  step={0.02}
                  value={settings.earpieceGain}
                  onChange={(e) => onUpdateSettings({ earpieceGain: Number(e.target.value) })}
                  className="w-full accent-[#0381FE]"
                />
              </div>
            </div>

            {/* Web-to-APK & Local Storage Card */}
            <div className="rounded-2xl border border-slate-800/90 bg-slate-900/50 p-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Smartphone className="w-5 h-5 text-[#38BDF8]" />
                  <h2 className="font-display text-base font-semibold text-white">
                    Offline & Web-to-APK Packaging
                  </h2>
                </div>
                <PWAInstallButton compact />
              </div>

              <p className="text-xs text-slate-400 leading-relaxed">
                All settings and {localTrackCount} imported audio files are stored locally in
                IndexedDB. When converting to an Android APK with a Web-to-APK builder, enable DOM
                Storage / IndexedDB and allow media playback without extra user gestures.
              </p>

              <div className="flex flex-wrap items-center gap-2.5">
                {!__SINGLEFILE__ && (
                  <a
                    href="./Musicall.html"
                    download="Musicall.html"
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#0381FE] px-3.5 text-xs font-medium text-white transition-colors hover:bg-[#026FD9] whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download Single HTML
                  </a>
                )}

                {localTrackCount > 0 && (
                  <button
                    type="button"
                    onClick={onClearImportedTracks}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 text-xs font-medium text-red-300 hover:bg-red-500/20"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Clear {localTrackCount} Imported Local Files
                  </button>
                )}
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
