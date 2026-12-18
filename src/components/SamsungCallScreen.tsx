import React, { useEffect, useState } from 'react';
import {
  Bluetooth,
  EyeOff,
  Grid3x3,
  MicOff,
  Pause,
  PhoneOff,
  Plus,
  User,
  Volume2,
  X,
} from 'lucide-react';
import type { AppSettings, Track } from '../types';
import { formatTime, getInitials } from '../utils/formatters';
import { KeypadWithMiniPlayer } from './KeypadWithMiniPlayer';

interface AudioOutputDevice {
  deviceId: string;
  label: string;
}

interface SamsungCallScreenProps {
  settings: AppSettings;
  avatarUrl: string | null;
  tracks: Track[];
  currentTrack: Track | null;
  isPlaying: boolean;
  isConnecting: boolean;
  isOnHold: boolean;
  isMuted: boolean;
  isSpeakerOn: boolean;
  isKeypadOpen: boolean;
  callElapsedSeconds: number;
  currentTime: number;
  duration: number;
  onToggleHold: () => void;
  onToggleSpeaker: () => void;
  onToggleMute: () => void;
  onSetKeypadOpen: (open: boolean) => void;
  onTogglePlayPause: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onSeek: (time: number) => void;
  onSelectTrack: (track: Track) => void;
  onDigitPress: (digit: string) => void;
  onTriggerBlackout: () => void;
  onOpenSettingsFromCall: () => void;
  onSelectAudioOutput: (deviceId: string) => Promise<boolean>;
  onEndCall: () => void;
}

export const SamsungCallScreen: React.FC<SamsungCallScreenProps> = ({
  settings,
  avatarUrl,
  tracks,
  currentTrack,
  isPlaying,
  isConnecting,
  isOnHold,
  isMuted,
  isSpeakerOn,
  isKeypadOpen,
  callElapsedSeconds,
  currentTime,
  duration,
  onToggleHold,
  onToggleSpeaker,
  onToggleMute,
  onSetKeypadOpen,
  onTogglePlayPause,
  onPrevious,
  onNext,
  onSeek,
  onSelectTrack,
  onDigitPress,
  onTriggerBlackout,
  onOpenSettingsFromCall,
  onSelectAudioOutput,
  onEndCall,
}) => {
  const [showAddCallSheet, setShowAddCallSheet] = useState(false);
  const [showAudioSheet, setShowAudioSheet] = useState(false);
  const [outputDevices, setOutputDevices] = useState<AudioOutputDevice[]>([]);
  const [selectedSinkId, setSelectedSinkId] = useState<string>('default');
  const [sinkMessage, setSinkMessage] = useState<string | null>(null);

  const isLightTheme = settings.callTheme === 'oneui-light';
  const isBlurredAvatar = settings.callTheme === 'blurred-avatar';

  useEffect(() => {
    if (!showAudioSheet) return;
    const loadDevices = async () => {
      try {
        if (!navigator.mediaDevices?.enumerateDevices) {
          setOutputDevices([]);
          return;
        }
        const devices = await navigator.mediaDevices.enumerateDevices();
        const outputs = devices
          .filter((d) => d.kind === 'audiooutput')
          .map((d, idx) => ({
            deviceId: d.deviceId,
            label: d.label || (idx === 0 ? 'Phone Earpiece / Default' : `Audio Output ${idx + 1}`),
          }));
        setOutputDevices(outputs);
      } catch {
        setOutputDevices([]);
      }
    };
    void loadDevices();
  }, [showAudioSheet]);

  const handleChooseSink = async (deviceId: string) => {
    setSelectedSinkId(deviceId);
    const ok = await onSelectAudioOutput(deviceId);
    setSinkMessage(
      ok
        ? 'Audio output switched'
        : 'Output routing controlled by Android system audio'
    );
  };

  const bgStyle: React.CSSProperties = isLightTheme
    ? {
        background: 'linear-gradient(170deg, #F4F8FC 0%, #E3EDF7 55%, #EFF5FB 100%)',
      }
    : {
        background: 'linear-gradient(170deg, #07131F 0%, #0E2B40 52%, #071420 100%)',
      };

  const primaryText = isLightTheme ? 'text-slate-900' : 'text-white';
  const secondaryText = isLightTheme ? 'text-slate-600' : 'text-slate-200/80';

  const getActionButtonStyle = (active: boolean) => {
    if (active) {
      return isLightTheme
        ? 'bg-[#0381FE] text-white shadow-md shadow-blue-500/20'
        : 'bg-white text-slate-950 shadow-md';
    }
    return isLightTheme
      ? 'bg-slate-900/8 text-slate-800 hover:bg-slate-900/14'
      : 'bg-white/12 text-white hover:bg-white/18';
  };

  return (
    <div
      style={bgStyle}
      className={`relative flex min-h-[100dvh] w-full flex-col justify-between overflow-hidden select-none pt-safe pb-safe ${primaryText}`}
    >
      {/* Blurred Avatar Background Layer when selected */}
      {isBlurredAvatar && (
        <>
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover blur-3xl opacity-65"
            />
          ) : (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-70 blur-3xl"
              style={{
                background: `radial-gradient(circle at 50% 25%, ${settings.avatarColor}, #07131F 72%)`,
              }}
            />
          )}
          <div className="pointer-events-none absolute inset-0 bg-slate-950/55" />
        </>
      )}

      {/* Top Status Bar: HD / VoLTE + Call Timer + Ear Blackout Trigger */}
      <header className="relative z-10 mx-auto flex w-full max-w-md items-center justify-between px-5 pt-3">
        <div className="w-10" />

        <div className="flex items-center gap-2 text-xs font-medium tracking-wide">
          <span
            className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold tracking-wider ${
              isLightTheme
                ? 'border-slate-400/70 text-slate-700'
                : 'border-white/35 text-white/90'
            }`}
          >
            HD
          </span>
          <span className={`font-semibold text-[11px] ${secondaryText}`}>VoLTE</span>
          <span aria-hidden="true" className={secondaryText}>
            ·
          </span>
          <span className="font-mono-num text-sm font-medium">
            {isConnecting
              ? 'Calling...'
              : isOnHold
                ? 'On hold'
                : formatTime(callElapsedSeconds)}
          </span>
        </div>

        <div className="flex w-10 justify-end">
          {settings.proximityBlackoutEnabled && (
            <button
              type="button"
              onClick={onTriggerBlackout}
              title="Activate ear blackout shield"
              aria-label="Activate ear blackout shield"
              className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
                isLightTheme ? 'hover:bg-slate-900/10 text-slate-600' : 'hover:bg-white/10 text-white/75'
              }`}
            >
              <EyeOff className="w-4 h-4" />
            </button>
          )}
        </div>
      </header>

      {/* Center Caller Identity (Shown prominently in clean Caller ID view, condensed when Keypad opens) */}
      <section
        className={`relative z-10 mx-auto flex w-full max-w-md flex-col items-center text-center px-6 transition-all duration-200 ${
          isKeypadOpen ? 'py-2' : 'py-6 my-auto'
        }`}
      >
        {!isKeypadOpen && (
          <div className="mb-5">
            {settings.avatarMode === 'photo' && avatarUrl ? (
              <img
                src={avatarUrl}
                alt={settings.callerName}
                className="h-24 w-24 sm:h-28 sm:w-28 rounded-full object-cover shadow-xl ring-2 ring-white/20"
              />
            ) : settings.avatarMode === 'silhouette' ? (
              <div
                className={`flex h-24 w-24 sm:h-28 sm:w-28 items-center justify-center rounded-full shadow-lg ${
                  isLightTheme ? 'bg-slate-300/80 text-slate-600' : 'bg-white/14 text-white/85'
                }`}
              >
                <User className="h-12 w-12" />
              </div>
            ) : (
              <div
                className="flex h-24 w-24 sm:h-28 sm:w-28 items-center justify-center rounded-full text-3xl sm:text-4xl font-display font-semibold text-white shadow-xl"
                style={{ backgroundColor: settings.avatarColor }}
              >
                {getInitials(settings.callerName)}
              </div>
            )}
          </div>
        )}

        <h1
          className={`font-display font-medium tracking-tight text-balance ${
            isKeypadOpen ? 'text-2xl' : 'text-[2.2rem] sm:text-[2.55rem] leading-tight'
          }`}
        >
          {settings.callerName || 'Unknown'}
        </h1>

        <p className={`mt-1 text-sm sm:text-base ${secondaryText}`}>
          {isOnHold ? 'Call on hold' : settings.callerSubtitle || 'Mobile'}
          {!isKeypadOpen && (
            <>
              <span aria-hidden="true"> · </span>
              <span>{isSpeakerOn ? 'Speaker' : 'Earpiece'}</span>
              {isMuted ? (
                <>
                  <span aria-hidden="true"> · </span>
                  <span>Muted</span>
                </>
              ) : null}
            </>
          )}
        </p>
      </section>

      {/* Bottom Controls: Either Keypad+MiniPlayer OR Clean 2x3 Samsung Call Action Grid + End Call */}
      <footer className="relative z-10 w-full pb-4">
        {isKeypadOpen ? (
          <KeypadWithMiniPlayer
            isLightTheme={isLightTheme}
            currentTrack={currentTrack}
            isPlaying={isPlaying}
            currentTime={currentTime}
            duration={duration}
            onTogglePlayPause={onTogglePlayPause}
            onPrevious={onPrevious}
            onNext={onNext}
            onSeek={onSeek}
            onDigitPress={onDigitPress}
            onOpenTrackPicker={() => setShowAddCallSheet(true)}
            onOpenSettings={onOpenSettingsFromCall}
            onHideKeypad={() => onSetKeypadOpen(false)}
            onEndCall={onEndCall}
          />
        ) : (
          <div className="mx-auto flex w-full max-w-sm flex-col items-center px-6">
            {/* 2x3 Samsung One UI Action Grid */}
            <div className="grid w-full grid-cols-3 gap-y-5 gap-x-4 place-items-center mb-8">
              {/* Add call (Track switcher) */}
              <button
                type="button"
                onClick={() => setShowAddCallSheet(true)}
                className="flex flex-col items-center gap-1.5 group"
              >
                <span
                  className={`flex h-[60px] w-[60px] items-center justify-center rounded-full transition-all active:scale-95 ${getActionButtonStyle(
                    false
                  )}`}
                >
                  <Plus className="w-6 h-6" />
                </span>
                <span className={`text-xs font-medium ${secondaryText}`}>Add call</span>
              </button>

              {/* Hold (Pause music) */}
              <button
                type="button"
                onClick={onToggleHold}
                className="flex flex-col items-center gap-1.5"
              >
                <span
                  className={`flex h-[60px] w-[60px] items-center justify-center rounded-full transition-all active:scale-95 ${getActionButtonStyle(
                    isOnHold
                  )}`}
                >
                  <Pause className="w-6 h-6" />
                </span>
                <span className={`text-xs font-medium ${secondaryText}`}>Hold</span>
              </button>

              {/* Bluetooth / Audio sink */}
              <button
                type="button"
                onClick={() => setShowAudioSheet(true)}
                className="flex flex-col items-center gap-1.5"
              >
                <span
                  className={`flex h-[60px] w-[60px] items-center justify-center rounded-full transition-all active:scale-95 ${getActionButtonStyle(
                    showAudioSheet
                  )}`}
                >
                  <Bluetooth className="w-6 h-6" />
                </span>
                <span className={`text-xs font-medium ${secondaryText}`}>Bluetooth</span>
              </button>

              {/* Speaker (Earpiece vs Loudspeaker) */}
              <button
                type="button"
                onClick={onToggleSpeaker}
                className="flex flex-col items-center gap-1.5"
              >
                <span
                  className={`flex h-[60px] w-[60px] items-center justify-center rounded-full transition-all active:scale-95 ${getActionButtonStyle(
                    isSpeakerOn
                  )}`}
                >
                  <Volume2 className="w-6 h-6" />
                </span>
                <span className={`text-xs font-medium ${secondaryText}`}>Speaker</span>
              </button>

              {/* Mute */}
              <button
                type="button"
                onClick={onToggleMute}
                className="flex flex-col items-center gap-1.5"
              >
                <span
                  className={`flex h-[60px] w-[60px] items-center justify-center rounded-full transition-all active:scale-95 ${getActionButtonStyle(
                    isMuted
                  )}`}
                >
                  <MicOff className="w-6 h-6" />
                </span>
                <span className={`text-xs font-medium ${secondaryText}`}>Mute</span>
              </button>

              {/* Keypad (Reveals hidden mini player) */}
              <button
                type="button"
                onClick={() => onSetKeypadOpen(true)}
                className="flex flex-col items-center gap-1.5"
              >
                <span
                  className={`flex h-[60px] w-[60px] items-center justify-center rounded-full transition-all active:scale-95 ${getActionButtonStyle(
                    false
                  )}`}
                >
                  <Grid3x3 className="w-6 h-6" />
                </span>
                <span className={`text-xs font-medium ${secondaryText}`}>Keypad</span>
              </button>
            </div>

            {/* Large Circular Red End Call Button */}
            <button
              type="button"
              onClick={onEndCall}
              aria-label="End call and stop audio"
              className="flex h-[68px] w-[68px] items-center justify-center rounded-full bg-[#E12D39] text-white shadow-xl shadow-red-950/35 transition-transform hover:bg-[#DC2626] active:scale-95"
            >
              <PhoneOff className="w-7 h-7" />
            </button>
          </div>
        )}
      </footer>

      {/* Discreet Track Picker Bottom Sheet (triggered by Add call or Mini Player Pick Track) */}
      {showAddCallSheet && (
        <div
          className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => setShowAddCallSheet(false)}
        >
          <div
            className="w-full max-w-md rounded-t-3xl sm:rounded-3xl border border-white/10 bg-[#0D1E2E] text-slate-100 p-5 shadow-2xl max-h-[75dvh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-white/20 sm:hidden" />
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h2 className="font-display text-base font-semibold">Switch Audio Track</h2>
              <button
                type="button"
                onClick={() => setShowAddCallSheet(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full text-slate-300 hover:bg-white/10"
                aria-label="Close track picker"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="mt-2 overflow-y-auto divide-y divide-white/8">
              {tracks.map((track) => {
                const active = currentTrack?.id === track.id;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => {
                      onSelectTrack(track);
                      setShowAddCallSheet(false);
                    }}
                    className={`flex w-full min-h-[56px] items-center justify-between gap-3 px-2 py-2.5 text-left transition-colors hover:bg-white/8 rounded-xl ${
                      active ? 'bg-[#0381FE]/15' : ''
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className={`truncate text-sm font-medium ${active ? 'text-sky-300' : 'text-white'}`}>
                        {track.title}
                      </p>
                      <p className="truncate text-xs text-slate-400">
                        {track.artist} · {track.format}
                      </p>
                    </div>
                    <span className="font-mono-num text-xs text-slate-400 shrink-0">
                      {formatTime(track.duration)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Audio Output / Bluetooth Sheet */}
      {showAudioSheet && (
        <div
          className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => setShowAudioSheet(false)}
        >
          <div
            className="w-full max-w-md rounded-t-3xl sm:rounded-3xl border border-white/10 bg-[#0D1E2E] text-slate-100 p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-white/20 sm:hidden" />
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h2 className="font-display text-base font-semibold">Audio Output Routing</h2>
              <button
                type="button"
                onClick={() => setShowAudioSheet(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full text-slate-300 hover:bg-white/10"
                aria-label="Close audio output sheet"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="mt-3 space-y-2">
              {outputDevices.length > 0 ? (
                outputDevices.map((dev) => (
                  <button
                    key={dev.deviceId}
                    type="button"
                    onClick={() => void handleChooseSink(dev.deviceId)}
                    className={`flex w-full min-h-[48px] items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm transition-colors ${
                      selectedSinkId === dev.deviceId
                        ? 'bg-[#0381FE] text-white'
                        : 'bg-white/6 text-slate-200 hover:bg-white/12'
                    }`}
                  >
                    <span className="truncate">{dev.label}</span>
                  </button>
                ))
              ) : (
                <p className="text-sm text-slate-300 leading-relaxed py-2">
                  Output is managed by Android system routing. Connect Bluetooth earbuds or toggle{' '}
                  <strong>Speaker</strong> on the call grid to switch between discreet Earpiece gain and full loudspeaker output.
                </p>
              )}
              {sinkMessage && <p className="text-xs text-sky-300 pt-1">{sinkMessage}</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
