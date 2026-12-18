import React, { useState } from 'react';
import { ListMusic, Phone, Plus, Trash2, X } from 'lucide-react';
import type { Playlist, Track } from '../types';
import { formatTime } from '../utils/formatters';

interface PlaylistsViewProps {
  playlists: Playlist[];
  tracks: Track[];
  onCreatePlaylist: (name: string) => void;
  onDeletePlaylist: (playlistId: string) => void;
  onRemoveTrackFromPlaylist: (playlistId: string, trackId: string) => void;
  onPlayPlaylist: (playlist: Playlist) => void;
  onPlayTrack: (track: Track) => void;
}

export const PlaylistsView: React.FC<PlaylistsViewProps> = ({
  playlists,
  tracks,
  onCreatePlaylist,
  onDeletePlaylist,
  onRemoveTrackFromPlaylist,
  onPlayPlaylist,
  onPlayTrack,
}) => {
  const [newName, setNewName] = useState('');

  const trackMap = new Map(tracks.map((t) => [t.id, t]));

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    onCreatePlaylist(trimmed);
    setNewName('');
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 py-5 pb-28 lg:pb-12 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white">
            Local Playlists
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Organize offline tracks into discreet listening queues stored on your device.
          </p>
        </div>

        <form onSubmit={handleCreate} className="flex items-center gap-2">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New playlist name"
            className="h-11 w-48 sm:w-56 rounded-xl border border-slate-800 bg-slate-900/70 px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#0381FE] focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#0381FE] px-4 text-sm font-medium text-white hover:bg-[#026FD9] whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Create
          </button>
        </form>
      </div>

      {playlists.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/45 px-6 py-12 text-center">
          <ListMusic className="mx-auto h-8 w-8 text-slate-500" />
          <p className="mt-3 text-sm font-medium text-slate-200">No playlists yet</p>
          <p className="mt-1 text-xs text-slate-400">
            Create a playlist above and add tracks from your Library.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {playlists.map((pl) => {
            const items = pl.trackIds
              .map((id) => trackMap.get(id))
              .filter((t): t is Track => Boolean(t));
            const totalDuration = items.reduce((acc, t) => acc + t.duration, 0);

            return (
              <div
                key={pl.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-800/90 bg-slate-900/50 p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate font-display text-lg font-semibold text-white">
                        {pl.name}
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {items.length} tracks · {formatTime(totalDuration)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeletePlaylist(pl.id)}
                      className="flex h-10 w-10 items-center justify-center rounded-full text-slate-400 hover:bg-red-500/15 hover:text-red-400 shrink-0"
                      aria-label={`Delete ${pl.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="mt-4 divide-y divide-slate-800/80">
                    {items.length === 0 ? (
                      <p className="py-4 text-xs text-slate-500">
                        Empty playlist. Use the + icon next to any song in Library.
                      </p>
                    ) : (
                      items.map((track) => (
                        <div
                          key={track.id}
                          className="flex min-h-[48px] items-center justify-between gap-2 py-2"
                        >
                          <button
                            type="button"
                            onClick={() => onPlayTrack(track)}
                            className="min-w-0 flex-1 text-left hover:text-sky-300"
                          >
                            <p className="truncate text-sm text-slate-200">{track.title}</p>
                            <p className="truncate text-xs text-slate-500">
                              {track.artist} · {formatTime(track.duration)}
                            </p>
                          </button>
                          <button
                            type="button"
                            onClick={() => onRemoveTrackFromPlaylist(pl.id, track.id)}
                            className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-slate-800 hover:text-slate-200"
                            aria-label={`Remove ${track.title}`}
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={items.length === 0}
                  onClick={() => onPlayPlaylist(pl)}
                  className="mt-4 flex w-full min-h-[44px] items-center justify-center gap-2 rounded-xl bg-slate-800 text-sm font-medium text-white transition-colors hover:bg-[#0381FE] disabled:opacity-45"
                >
                  <Phone className="w-4 h-4" />
                  Play Playlist in Call
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
