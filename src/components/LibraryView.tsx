import React, { useMemo, useRef, useState } from 'react';
import {
  FolderPlus,
  ListPlus,
  Music2,
  Phone,
  Play,
  Search,
  Trash2,
  User,
} from 'lucide-react';
import type { AppSettings, Playlist, Track } from '../types';
import { formatBytes, formatTime, getInitials } from '../utils/formatters';

interface LibraryViewProps {
  tracks: Track[];
  playlists: Playlist[];
  settings: AppSettings;
  avatarUrl: string | null;
  currentTrackId: string | null;
  isImporting: boolean;
  onImportFiles: (files: FileList | File[]) => void;
  onPlayTrack: (track: Track) => void;
  onDeleteTrack: (trackId: string) => void;
  onAddTrackToPlaylist: (playlistId: string, trackId: string) => void;
  onStartQuickCall: () => void;
  onGoToCallerSetup: () => void;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  tracks,
  playlists,
  settings,
  avatarUrl,
  currentTrackId,
  isImporting,
  onImportFiles,
  onPlayTrack,
  onDeleteTrack,
  onAddTrackToPlaylist,
  onStartQuickCall,
  onGoToCallerSetup,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'local' | 'sample'>('all');
  const [playlistMenuTrackId, setPlaylistMenuTrackId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const filteredTracks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tracks.filter((t) => {
      if (filter === 'local' && t.isSample) return false;
      if (filter === 'sample' && !t.isSample) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.format.toLowerCase().includes(q)
      );
    });
  }, [tracks, filter, searchQuery]);

  const localCount = tracks.filter((t) => !t.isSample).length;
  const totalBytes = tracks.reduce((acc, t) => acc + t.sizeBytes, 0);

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onImportFiles(e.dataTransfer.files);
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 py-5 pb-28 lg:pb-12">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="audio/*,.mp3,.flac,.wav,.m4a,.ogg,.aac"
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            onImportFiles(e.target.files);
            e.target.value = '';
          }
        }}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Main Track Library Column */}
        <div className="lg:col-span-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white text-balance">
                Local Audio Library
              </h1>
              <p className="mt-1 text-sm text-slate-400">
                {tracks.length} tracks · {localCount} imported offline · {formatBytes(totalBytes)}
              </p>
            </div>

            <button
              type="button"
              disabled={isImporting}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#0381FE] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#026FD9] active:scale-[0.98] disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <FolderPlus className="w-4 h-4" />
              {isImporting ? 'Saving offline...' : 'Add Local Audio'}
            </button>
          </div>

          {/* Search & Filter Row */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search local songs or formats"
                className="h-11 w-full rounded-xl border border-slate-800 bg-slate-900/70 pl-10 pr-4 text-sm text-slate-100 placeholder:text-slate-500 focus:border-[#0381FE] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900/70 p-1 shrink-0">
              {(['all', 'local', 'sample'] as const).map((tab) => {
                const label =
                  tab === 'all' ? 'All' : tab === 'local' ? 'Local Files' : 'Sample Audio';
                const active = filter === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setFilter(tab)}
                    className={`min-h-[36px] rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-slate-800 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dropzone + Track List */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`rounded-2xl border transition-colors ${
              isDragging
                ? 'border-[#0381FE] bg-[#0381FE]/10'
                : 'border-slate-800/90 bg-slate-900/45'
            }`}
          >
            {filteredTracks.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-800 text-slate-300">
                  <Music2 className="w-5 h-5" />
                </div>
                <p className="mt-3 text-sm font-medium text-slate-200">
                  {filter === 'local'
                    ? 'No imported audio files yet'
                    : 'No matching tracks found'}
                </p>
                <p className="mt-1 max-w-xs text-xs text-slate-400">
                  Import MP3, FLAC, WAV, or M4A files from your device to store them persistently offline.
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-700 px-4 text-xs font-medium text-slate-200 hover:bg-slate-800"
                >
                  <FolderPlus className="w-4 h-4" />
                  Browse Device Audio
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-800/80">
                {filteredTracks.map((track) => {
                  const isCurrent = track.id === currentTrackId;
                  return (
                    <div
                      key={track.id}
                      className="relative flex min-h-[64px] items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-white/[0.03]"
                    >
                      <button
                        type="button"
                        onClick={() => onPlayTrack(track)}
                        className="flex min-w-0 flex-1 items-center gap-3.5 text-left"
                      >
                        <span
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors ${
                            isCurrent
                              ? 'bg-[#0381FE] text-white'
                              : 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          <Play className="w-4 h-4 fill-current ml-0.5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p
                            className={`truncate text-sm font-medium ${
                              isCurrent ? 'text-sky-300' : 'text-slate-100'
                            }`}
                          >
                            {track.title}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-slate-400">
                            {track.artist} · {track.format} · {formatTime(track.duration)}
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        {playlists.length > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              setPlaylistMenuTrackId((prev) =>
                                prev === track.id ? null : track.id
                              )
                            }
                            className="flex h-10 w-10 items-center justify-center rounded-full text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                            title="Add to playlist"
                            aria-label="Add to playlist"
                          >
                            <ListPlus className="w-4 h-4" />
                          </button>
                        )}
                        {!track.isSample && (
                          <button
                            type="button"
                            onClick={() => onDeleteTrack(track.id)}
                            className="flex h-10 w-10 items-center justify-center rounded-full text-slate-400 hover:bg-red-500/15 hover:text-red-400"
                            title="Remove local track"
                            aria-label="Remove local track"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      {playlistMenuTrackId === track.id && (
                        <div className="absolute right-4 top-14 z-20 w-52 rounded-xl border border-slate-700 bg-[#0D1E2E] p-1.5 shadow-xl">
                          <p className="px-2.5 py-1 text-[11px] font-medium text-slate-400">
                            Add to playlist
                          </p>
                          {playlists.map((pl) => (
                            <button
                              key={pl.id}
                              type="button"
                              onClick={() => {
                                onAddTrackToPlaylist(pl.id, track.id);
                                setPlaylistMenuTrackId(null);
                              }}
                              className="flex w-full min-h-[38px] items-center justify-between rounded-lg px-2.5 text-left text-xs text-slate-200 hover:bg-white/10"
                            >
                              <span className="truncate">{pl.name}</span>
                              {pl.trackIds.includes(track.id) ? (
                                <span className="text-sky-400 shrink-0">Added</span>
                              ) : null}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Side Column: Stealth Caller ID Cover Preview + Quick Start */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="rounded-2xl border border-slate-800/90 bg-slate-900/55 p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-white">
                Active Call Cover
              </h2>
              <button
                type="button"
                onClick={onGoToCallerSetup}
                className="text-xs font-medium text-[#38BDF8] hover:underline whitespace-nowrap shrink-0"
              >
                Customize
              </button>
            </div>

            {/* Compact Realistic Call Preview */}
            <div
              className="mt-4 rounded-2xl p-5 text-center border border-white/10"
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
              <div className="text-[11px] opacity-75 font-mono-num">
                HD VoLTE · 00:00
              </div>

              <div className="my-4 flex justify-center">
                {settings.avatarMode === 'photo' && avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={settings.callerName}
                    className="h-16 w-16 rounded-full object-cover"
                  />
                ) : settings.avatarMode === 'silhouette' ? (
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/15">
                    <User className="h-7 w-7" />
                  </div>
                ) : (
                  <div
                    className="flex h-16 w-16 items-center justify-center rounded-full text-xl font-display font-semibold text-white"
                    style={{ backgroundColor: settings.avatarColor }}
                  >
                    {getInitials(settings.callerName)}
                  </div>
                )}
              </div>

              <p className="font-display text-lg font-medium">{settings.callerName}</p>
              <p className="text-xs opacity-75 mt-0.5">
                {settings.callerSubtitle} · Earpiece
              </p>
            </div>

            <div className="mt-4 space-y-2 text-xs text-slate-400">
              <div className="flex items-center justify-between py-1">
                <span>Call Audio EQ</span>
                <span className="text-slate-200">
                  {settings.callEqEnabled ? 'Bandpass On' : 'Clean Hi-Fi'}
                </span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span>Connect Tone</span>
                <span className="text-slate-200">
                  {settings.connectToneEnabled ? 'Enabled' : 'Off'}
                </span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span>Ear Blackout</span>
                <span className="text-slate-200">
                  {settings.proximityBlackoutEnabled ? 'Ready' : 'Off'}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onStartQuickCall}
              className="mt-5 flex w-full min-h-[46px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-medium text-white transition-colors hover:bg-emerald-500 active:scale-[0.98]"
            >
              <Phone className="w-4 h-4" />
              Start Stealth Call
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};
