import React, { useState } from 'react';
import {
  ChevronDown,
  Delete,
  ListMusic,
  Pause,
  PhoneOff,
  Play,
  Settings,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import type { Track } from '../types';
import { formatTime } from '../utils/formatters';

interface KeypadWithMiniPlayerProps {
  isLightTheme: boolean;
  currentTrack: Track | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  onTogglePlayPause: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onSeek: (time: number) => void;
  onDigitPress: (digit: string) => void;
  onOpenTrackPicker: () => void;
  onOpenSettings: () => void;
  onHideKeypad: () => void;
  onEndCall: () => void;
}

const DIAL_KEYS: Array<{ digit: string; sub: string }> = [
  { digit: '1', sub: ' ' },
  { digit: '2', sub: 'ABC' },
  { digit: '3', sub: 'DEF' },
  { digit: '4', sub: 'GHI' },
  { digit: '5', sub: 'JKL' },
  { digit: '6', sub: 'MNO' },
  { digit: '7', sub: 'PQRS' },
  { digit: '8', sub: 'TUV' },
  { digit: '9', sub: 'WXYZ' },
  { digit: '*', sub: '' },
  { digit: '0', sub: '+' },
  { digit: '#', sub: '' },
];

export const KeypadWithMiniPlayer: React.FC<KeypadWithMiniPlayerProps> = ({
  isLightTheme,
  currentTrack,
  isPlaying,
  currentTime,
  duration,
  onTogglePlayPause,
  onPrevious,
  onNext,
  onSeek,
  onDigitPress,
  onOpenTrackPicker,
  onOpenSettings,
  onHideKeypad,
  onEndCall,
}) => {
  const [dialed, setDialed] = useState('');

  const effectiveDuration = duration > 0 ? duration : currentTrack?.duration || 1;
  const progressPct = Math.min(100, Math.max(0, (currentTime / effectiveDuration) * 100));

  const cardSurface = isLightTheme
    ? 'bg-white/75 border-slate-300/70 text-slate-900 shadow-sm'
    : 'bg-white/10 border-white/12 text-white';
  const mutedText = isLightTheme ? 'text-slate-500' : 'text-slate-300/75';
  const keyButtonClass = isLightTheme
    ? 'bg-white/70 hover:bg-white active:bg-slate-200 text-slate-900'
    : 'bg-white/10 hover:bg-white/16 active:bg-white/25 text-white';

  const handleKey = (digit: string) => {
    setDialed((prev) => (prev.length >= 18 ? prev.slice(1) + digit : prev + digit));
    onDigitPress(digit);
  };

  return (
    <div className="flex w-full max-w-sm mx-auto flex-col justify-between gap-3 px-4 pb-2">
      {/* Hidden Mini Music Player embedded inside Keypad View */}
      <div className={`rounded-2xl border px-4 py-3 backdrop-blur-md transition-colors ${cardSurface}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">
              {currentTrack ? currentTrack.title : 'No track selected'}
            </p>
            <p className={`truncate text-xs mt-0.5 ${mutedText}`}>
              {currentTrack ? `${currentTrack.artist} · ${currentTrack.format}` : 'Choose local audio'}
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onOpenTrackPicker}
              className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
                isLightTheme ? 'hover:bg-slate-200/70 text-slate-700' : 'hover:bg-white/10 text-slate-200'
              }`}
              title="Pick track"
              aria-label="Pick track"
            >
              <ListMusic className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
                isLightTheme ? 'hover:bg-slate-200/70 text-slate-700' : 'hover:bg-white/10 text-slate-200'
              }`}
              title="Caller & Audio Settings"
              aria-label="Settings"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Seek / Scrub Bar */}
        <div className="mt-2.5">
          <input
            type="range"
            min={0}
            max={effectiveDuration}
            step={0.5}
            value={Math.min(currentTime, effectiveDuration)}
            onChange={(e) => onSeek(Number(e.target.value))}
            aria-label="Seek track position"
            className="oneui-slider w-full"
            style={{
              background: `linear-gradient(to right, #38BDF8 ${progressPct}%, ${
                isLightTheme ? 'rgba(15,23,42,0.16)' : 'rgba(255,255,255,0.2)'
              } ${progressPct}%)`,
              height: '4px',
              borderRadius: '9999px',
            }}
          />
          <div className={`mt-1 flex items-center justify-between text-[11px] font-mono-num ${mutedText}`}>
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(effectiveDuration)}</span>
          </div>
        </div>

        {/* Compact Transport Controls */}
        <div className="mt-1 flex items-center justify-center gap-5">
          <button
            type="button"
            onClick={onPrevious}
            className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
              isLightTheme ? 'hover:bg-slate-200/70' : 'hover:bg-white/10'
            }`}
            aria-label="Previous track"
          >
            <SkipBack className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onTogglePlayPause}
            className={`flex h-11 w-11 items-center justify-center rounded-full transition-transform active:scale-95 ${
              isLightTheme ? 'bg-[#0381FE] text-white' : 'bg-white text-slate-950'
            }`}
            aria-label={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
          </button>

          <button
            type="button"
            onClick={onNext}
            className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
              isLightTheme ? 'hover:bg-slate-200/70' : 'hover:bg-white/10'
            }`}
            aria-label="Next track"
          >
            <SkipForward className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Dialed digits strip */}
      <div className="flex h-9 items-center justify-center gap-2 px-4">
        <span className="font-mono-num text-xl font-medium tracking-wider truncate">
          {dialed || '\u00A0'}
        </span>
        {dialed && (
          <button
            type="button"
            onClick={() => setDialed((prev) => prev.slice(0, -1))}
            className={`flex h-9 w-9 items-center justify-center rounded-full ${mutedText}`}
            aria-label="Backspace digit"
          >
            <Delete className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Samsung One UI 3x4 Dialpad */}
      <div className="grid grid-cols-3 gap-x-5 gap-y-2.5 place-items-center px-2">
        {DIAL_KEYS.map(({ digit, sub }) => (
          <button
            key={digit}
            type="button"
            onClick={() => handleKey(digit)}
            className={`flex h-[58px] w-[72px] flex-col items-center justify-center rounded-full transition-all duration-100 active:scale-95 ${keyButtonClass}`}
          >
            <span className="font-display text-[22px] font-medium leading-none tabular-nums">
              {digit}
            </span>
            {sub ? (
              <span className={`mt-0.5 text-[9px] font-semibold tracking-[0.14em] ${mutedText}`}>
                {sub}
              </span>
            ) : null}
          </button>
        ))}
      </div>

      {/* Bottom End Call + Hide Keypad */}
      <div className="mt-1 grid grid-cols-3 items-center px-2">
        <div />
        <div className="flex justify-center">
          <button
            type="button"
            onClick={onEndCall}
            className="flex h-[64px] w-[64px] items-center justify-center rounded-full bg-[#E12D39] text-white shadow-lg shadow-red-950/30 transition-transform hover:bg-[#DC2626] active:scale-95"
            aria-label="End call"
          >
            <PhoneOff className="w-7 h-7" />
          </button>
        </div>
        <div className="flex justify-center">
          <button
            type="button"
            onClick={onHideKeypad}
            className={`inline-flex min-h-[44px] items-center gap-1 rounded-full px-3.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              isLightTheme ? 'text-slate-700 hover:bg-slate-200/80' : 'text-white/90 hover:bg-white/10'
            }`}
          >
            <ChevronDown className="w-4 h-4" />
            Hide
          </button>
        </div>
      </div>
    </div>
  );
};
