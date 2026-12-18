import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ListMusic, Music2, Phone, Settings, UserCheck } from 'lucide-react';
import { getSampleTrackUrl } from './audio/sampleGenerator';
import { WebAudioCallEngine } from './audio/webAudioEngine';
import { LibraryView } from './components/LibraryView';
import { PlaylistsView } from './components/PlaylistsView';
import { ProximityBlackoutOverlay } from './components/ProximityBlackoutOverlay';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SamsungCallScreen } from './components/SamsungCallScreen';
import { SettingsView } from './components/SettingsView';
import { useProximityBlackout } from './hooks/useProximityBlackout';
import { useOnlineStatus } from './hooks/usePWAInstall';
import {
  cleanFileTitle,
  deleteAssetBlob,
  deleteAudioBlob,
  extractAudioDuration,
  getAssetBlob,
  getAudioBlob,
  inferAudioFormat,
  loadPlaylists,
  loadSettings,
  loadTracks,
  putAssetBlob,
  putAudioBlob,
  savePlaylists,
  saveSettings,
  saveTracks,
} from './storage/localDb';
import { SAMPLE_TRACKS, type AppSettings, type Playlist, type Track } from './types';
import { formatTime } from './utils/formatters';

type Tab = 'library' | 'playlists' | 'caller' | 'settings';

export function App() {
  const [tracks, setTracks] = useState<Track[]>(() => loadTracks());
  const [playlists, setPlaylists] = useState<Playlist[]>(() => loadPlaylists());
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [activeTab, setActiveTab] = useState<Tab>('library');

  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [customIntroUrl, setCustomIntroUrl] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);

  // Active call & playback state
  const [isInCall, setIsInCall] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isOnHold, setIsOnHold] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(false);
  const [isKeypadOpen, setIsKeypadOpen] = useState(false);

  const [currentTrackId, setCurrentTrackId] = useState<string | null>(
    () => tracks[0]?.id ?? null
  );
  const [activeQueueIds, setActiveQueueIds] = useState<string[] | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [callElapsedSeconds, setCallElapsedSeconds] = useState(0);

  const isOnline = useOnlineStatus();
  const engineRef = useRef<WebAudioCallEngine | null>(null);
  const blobUrlCacheRef = useRef<Map<string, string>>(new Map());
  const autoStartedRef = useRef(false);

  if (!engineRef.current) {
    engineRef.current = new WebAudioCallEngine();
  }

  const currentTrack =
    tracks.find((t) => t.id === currentTrackId) ?? tracks[0] ?? null;

  const {
    sensorSupported,
    isBlackoutActive,
    triggerBlackout,
    clearBlackout,
  } = useProximityBlackout({
    enabled: settings.proximityBlackoutEnabled,
    isInCall,
    isPlaying: isPlaying && !isOnHold,
  });

  // Load persisted custom avatar & connect intro blobs from IndexedDB on mount
  useEffect(() => {
    let mounted = true;
    void (async () => {
      const avatarBlob = await getAssetBlob('caller-avatar');
      if (mounted && avatarBlob) {
        setAvatarUrl(URL.createObjectURL(avatarBlob));
      }
      const introBlob = await getAssetBlob('connect-intro');
      if (mounted && introBlob) {
        setCustomIntroUrl(URL.createObjectURL(introBlob));
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  // Sync audio EQ & volume gains whenever settings or call routing toggles change
  useEffect(() => {
    engineRef.current?.updateSettings({
      callEqEnabled: settings.callEqEnabled,
      earpieceGain: settings.earpieceGain,
      speakerGain: settings.speakerGain,
    });
  }, [settings.callEqEnabled, settings.earpieceGain, settings.speakerGain]);

  useEffect(() => {
    engineRef.current?.setRouting({ isMuted, isSpeakerOn });
  }, [isMuted, isSpeakerOn]);

  // Call duration timer (ticks every second while call is active and not connecting)
  useEffect(() => {
    if (!isInCall || isConnecting) return;
    const id = window.setInterval(() => {
      setCallElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isInCall, isConnecting]);

  const resolveTrackUrl = useCallback(async (track: Track): Promise<string | null> => {
    if (track.isSample && track.samplePreset) {
      return getSampleTrackUrl(track.samplePreset, track.duration);
    }
    const cached = blobUrlCacheRef.current.get(track.id);
    if (cached) return cached;
    const blob = await getAudioBlob(track.id);
    if (!blob) return null;
    const url = URL.createObjectURL(blob);
    blobUrlCacheRef.current.set(track.id, url);
    return url;
  }, []);

  const startTrackPlayback = useCallback(
    async (track: Track, opts?: { playChime?: boolean; queueIds?: string[] | null }) => {
      const engine = engineRef.current;
      if (!engine) return;

      if (opts?.queueIds !== undefined) {
        setActiveQueueIds(opts.queueIds);
      }

      const wasInCall = isInCall;
      setCurrentTrackId(track.id);
      setIsInCall(true);
      setIsOnHold(false);
      setCurrentTime(0);
      setDuration(track.duration);

      if (!wasInCall) {
        setCallElapsedSeconds(0);
        setIsSpeakerOn(false);
        setIsMuted(false);
        setIsKeypadOpen(false);
        engine.setRouting({ isMuted: false, isSpeakerOn: false });
      }

      const shouldChime = opts?.playChime ?? (!wasInCall && settings.connectToneEnabled);
      if (shouldChime) {
        setIsConnecting(true);
        const intro =
          settings.connectToneMode === 'custom' && customIntroUrl ? customIntroUrl : null;
        await engine.playConnectChime(intro);
        setIsConnecting(false);
      }

      const url = await resolveTrackUrl(track);
      if (!url) return;

      try {
        await engine.loadAndPlay(url);
        setIsPlaying(true);
      } catch {
        // Browser autoplay guard if triggered without gesture
        setIsPlaying(false);
      }
    },
    [
      customIntroUrl,
      isInCall,
      resolveTrackUrl,
      settings.connectToneEnabled,
      settings.connectToneMode,
    ]
  );

  const handleNextTrack = useCallback(() => {
    const pool =
      activeQueueIds && activeQueueIds.length > 0
        ? tracks.filter((t) => activeQueueIds.includes(t.id))
        : tracks;
    if (pool.length === 0) return;
    const idx = pool.findIndex((t) => t.id === currentTrackId);
    const next = pool[(idx + 1) % pool.length];
    void startTrackPlayback(next, { playChime: false });
  }, [activeQueueIds, currentTrackId, startTrackPlayback, tracks]);

  const handlePreviousTrack = useCallback(() => {
    if (currentTime > 4 && engineRef.current) {
      engineRef.current.seek(0);
      setCurrentTime(0);
      return;
    }
    const pool =
      activeQueueIds && activeQueueIds.length > 0
        ? tracks.filter((t) => activeQueueIds.includes(t.id))
        : tracks;
    if (pool.length === 0) return;
    const idx = pool.findIndex((t) => t.id === currentTrackId);
    const prev = pool[(idx - 1 + pool.length) % pool.length];
    void startTrackPlayback(prev, { playChime: false });
  }, [activeQueueIds, currentTime, currentTrackId, startTrackPlayback, tracks]);

  // Wire HTMLAudioElement timeupdate, ended, and MediaSession hardware controls
  useEffect(() => {
    const el = engineRef.current?.element;
    if (!el) return;

    const onTimeUpdate = () => setCurrentTime(el.currentTime || 0);
    const onLoadedMetadata = () => {
      if (Number.isFinite(el.duration) && el.duration > 0) {
        setDuration(el.duration);
      }
    };
    const onEnded = () => handleNextTrack();

    el.addEventListener('timeupdate', onTimeUpdate);
    el.addEventListener('loadedmetadata', onLoadedMetadata);
    el.addEventListener('ended', onEnded);

    return () => {
      el.removeEventListener('timeupdate', onTimeUpdate);
      el.removeEventListener('loadedmetadata', onLoadedMetadata);
      el.removeEventListener('ended', onEnded);
    };
  }, [handleNextTrack]);

  // MediaSession API for Android WebView lockscreen / headphone button support
  useEffect(() => {
    if (!('mediaSession' in navigator) || !currentTrack) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: isInCall ? settings.callerName || 'Active Call' : currentTrack.title,
        artist: isInCall ? settings.callerSubtitle || 'Mobile' : currentTrack.artist,
        album: 'Musicall',
      });
      navigator.mediaSession.setActionHandler('play', () => {
        void engineRef.current?.resume().then(() => {
          setIsPlaying(true);
          setIsOnHold(false);
        });
      });
      navigator.mediaSession.setActionHandler('pause', () => {
        engineRef.current?.pause();
        setIsPlaying(false);
      });
      navigator.mediaSession.setActionHandler('previoustrack', handlePreviousTrack);
      navigator.mediaSession.setActionHandler('nexttrack', handleNextTrack);
    } catch {
      // ignore on unsupported WebViews
    }
  }, [
    currentTrack,
    handleNextTrack,
    handlePreviousTrack,
    isInCall,
    settings.callerName,
    settings.callerSubtitle,
  ]);

  // Auto-start call on app launch if enabled in Settings
  useEffect(() => {
    if (autoStartedRef.current) return;
    autoStartedRef.current = true;
    if (settings.autoStartCall && tracks.length > 0) {
      void startTrackPlayback(tracks[0]);
    }
  }, [settings.autoStartCall, startTrackPlayback, tracks]);

  // Cleanup audio & blobs on unmount / page hide
  useEffect(() => {
    const engine = engineRef.current;
    const cache = blobUrlCacheRef.current;
    return () => {
      engine?.dispose();
      cache.forEach((url) => URL.revokeObjectURL(url));
      cache.clear();
    };
  }, []);

  const handleEndCall = useCallback(() => {
    engineRef.current?.stop();
    clearBlackout();
    setIsPlaying(false);
    setIsConnecting(false);
    setIsOnHold(false);
    setIsMuted(false);
    setIsSpeakerOn(false);
    setIsKeypadOpen(false);
    setCallElapsedSeconds(0);
    setCurrentTime(0);
    setIsInCall(false);
  }, [clearBlackout]);

  const handleTogglePlayPause = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (isPlaying && !isOnHold) {
      engine.pause();
      setIsPlaying(false);
    } else if (currentTrack) {
      if (engine.element.src) {
        void engine.resume().then(() => {
          setIsPlaying(true);
          setIsOnHold(false);
        });
      } else {
        void startTrackPlayback(currentTrack, { playChime: false });
      }
    }
  }, [currentTrack, isOnHold, isPlaying, startTrackPlayback]);

  const handleToggleHold = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (isOnHold) {
      void engine.resume().then(() => {
        setIsOnHold(false);
        setIsPlaying(true);
      });
    } else {
      engine.pause();
      setIsOnHold(true);
      setIsPlaying(false);
    }
  }, [isOnHold]);

  const handleUpdateSettings = (patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  };

  const handleImportFiles = async (files: FileList | File[]) => {
    const fileArray = Array.from(files).filter(
      (f) =>
        f.type.startsWith('audio/') ||
        /\.(mp3|flac|wav|m4a|ogg|aac)$/i.test(f.name)
    );
    if (fileArray.length === 0) return;

    setIsImporting(true);
    try {
      const added: Track[] = [];
      for (const file of fileArray) {
        const id = `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const durationSec = await extractAudioDuration(file);
        await putAudioBlob(id, file);
        added.push({
          id,
          title: cleanFileTitle(file.name),
          artist: 'Local Device',
          duration: durationSec,
          format: inferAudioFormat(file.name, file.type),
          sizeBytes: file.size,
          isSample: false,
          addedAt: Date.now(),
        });
      }

      setTracks((prev) => {
        const next = [...added, ...prev];
        saveTracks(next);
        return next;
      });
    } finally {
      setIsImporting(false);
    }
  };

  const handleDeleteTrack = async (trackId: string) => {
    if (currentTrackId === trackId && isInCall) {
      handleEndCall();
    }
    const cachedUrl = blobUrlCacheRef.current.get(trackId);
    if (cachedUrl) {
      URL.revokeObjectURL(cachedUrl);
      blobUrlCacheRef.current.delete(trackId);
    }
    await deleteAudioBlob(trackId);
    setTracks((prev) => {
      const next = prev.filter((t) => t.id !== trackId);
      saveTracks(next);
      return next;
    });
    setPlaylists((prev) => {
      const next = prev.map((pl) => ({
        ...pl,
        trackIds: pl.trackIds.filter((id) => id !== trackId),
      }));
      savePlaylists(next);
      return next;
    });
  };

  const handleClearImportedTracks = async () => {
    const localIds = tracks.filter((t) => !t.isSample).map((t) => t.id);
    for (const id of localIds) {
      const url = blobUrlCacheRef.current.get(id);
      if (url) {
        URL.revokeObjectURL(url);
        blobUrlCacheRef.current.delete(id);
      }
      await deleteAudioBlob(id);
    }
    setTracks(SAMPLE_TRACKS);
    saveTracks(SAMPLE_TRACKS);
    setPlaylists((prev) => {
      const next = prev.map((pl) => ({
        ...pl,
        trackIds: pl.trackIds.filter((id) => !localIds.includes(id)),
      }));
      savePlaylists(next);
      return next;
    });
  };

  const handleUploadAvatar = async (file: File) => {
    await putAssetBlob('caller-avatar', file);
    if (avatarUrl) URL.revokeObjectURL(avatarUrl);
    setAvatarUrl(URL.createObjectURL(file));
    handleUpdateSettings({ avatarMode: 'photo', hasCustomAvatar: true });
  };

  const handleRemoveAvatar = async () => {
    await deleteAssetBlob('caller-avatar');
    if (avatarUrl) URL.revokeObjectURL(avatarUrl);
    setAvatarUrl(null);
    handleUpdateSettings({ avatarMode: 'monogram', hasCustomAvatar: false });
  };

  const handleUploadCustomIntro = async (file: File) => {
    await putAssetBlob('connect-intro', file);
    if (customIntroUrl) URL.revokeObjectURL(customIntroUrl);
    setCustomIntroUrl(URL.createObjectURL(file));
    handleUpdateSettings({
      connectToneEnabled: true,
      connectToneMode: 'custom',
      customIntroName: cleanFileTitle(file.name),
    });
  };

  const handleRemoveCustomIntro = async () => {
    await deleteAssetBlob('connect-intro');
    if (customIntroUrl) URL.revokeObjectURL(customIntroUrl);
    setCustomIntroUrl(null);
    handleUpdateSettings({
      connectToneMode: 'chime',
      customIntroName: null,
    });
  };

  const handleCreatePlaylist = (name: string) => {
    const newPl: Playlist = {
      id: `pl-${Date.now()}`,
      name,
      trackIds: [],
      createdAt: Date.now(),
    };
    setPlaylists((prev) => {
      const next = [newPl, ...prev];
      savePlaylists(next);
      return next;
    });
  };

  const handleDeletePlaylist = (playlistId: string) => {
    setPlaylists((prev) => {
      const next = prev.filter((p) => p.id !== playlistId);
      savePlaylists(next);
      return next;
    });
  };

  const handleAddTrackToPlaylist = (playlistId: string, trackId: string) => {
    setPlaylists((prev) => {
      const next = prev.map((pl) =>
        pl.id === playlistId && !pl.trackIds.includes(trackId)
          ? { ...pl, trackIds: [...pl.trackIds, trackId] }
          : pl
      );
      savePlaylists(next);
      return next;
    });
  };

  const handleRemoveTrackFromPlaylist = (playlistId: string, trackId: string) => {
    setPlaylists((prev) => {
      const next = prev.map((pl) =>
        pl.id === playlistId
          ? { ...pl, trackIds: pl.trackIds.filter((id) => id !== trackId) }
          : pl
      );
      savePlaylists(next);
      return next;
    });
  };

  // Render Full-Screen Samsung One UI Active Call Experience
  if (isInCall) {
    return (
      <>
        <SamsungCallScreen
          settings={settings}
          avatarUrl={avatarUrl}
          tracks={tracks}
          currentTrack={currentTrack}
          isPlaying={isPlaying}
          isConnecting={isConnecting}
          isOnHold={isOnHold}
          isMuted={isMuted}
          isSpeakerOn={isSpeakerOn}
          isKeypadOpen={isKeypadOpen}
          callElapsedSeconds={callElapsedSeconds}
          currentTime={currentTime}
          duration={duration}
          onToggleHold={handleToggleHold}
          onToggleSpeaker={() => setIsSpeakerOn((prev) => !prev)}
          onToggleMute={() => setIsMuted((prev) => !prev)}
          onSetKeypadOpen={setIsKeypadOpen}
          onTogglePlayPause={handleTogglePlayPause}
          onPrevious={handlePreviousTrack}
          onNext={handleNextTrack}
          onSeek={(t) => {
            engineRef.current?.seek(t);
            setCurrentTime(t);
          }}
          onSelectTrack={(track) => void startTrackPlayback(track, { playChime: false })}
          onDigitPress={(digit) => engineRef.current?.playDtmf(digit)}
          onTriggerBlackout={triggerBlackout}
          onOpenSettingsFromCall={() => {
            setIsInCall(false);
            setActiveTab('settings');
          }}
          onSelectAudioOutput={(id) =>
            engineRef.current ? engineRef.current.setOutputDevice(id) : Promise.resolve(false)
          }
          onEndCall={handleEndCall}
        />
        <ProximityBlackoutOverlay active={isBlackoutActive} onWake={clearBlackout} />
      </>
    );
  }

  const navItems: Array<{ id: Tab; label: string; icon: React.ReactNode }> = [
    { id: 'library', label: 'Library', icon: <Music2 className="w-5 h-5" /> },
    { id: 'playlists', label: 'Playlists', icon: <ListMusic className="w-5 h-5" /> },
    { id: 'caller', label: 'Caller ID', icon: <UserCheck className="w-5 h-5" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-5 h-5" /> },
  ];

  const hasActiveAudio = isPlaying || isOnHold;

  return (
    <div className="min-h-[100dvh] bg-[#081421] text-slate-100 flex flex-col">
      {/* Clean 3-Zone Top Bar (Desktop & Mobile Header) */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#081421]/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
          <a
            href="#library"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('library');
            }}
            className="font-display text-lg font-semibold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            Musicall
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === item.id
                    ? 'text-white border-b-2 border-[#0381FE]'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:block">
              <PWAInstallButton compact />
            </div>
            <button
              type="button"
              onClick={() => {
                if (hasActiveAudio) {
                  setIsInCall(true);
                } else if (currentTrack) {
                  void startTrackPlayback(currentTrack);
                }
              }}
              className="inline-flex min-h-[38px] items-center gap-2 rounded-xl bg-emerald-600 px-3.5 text-xs font-medium text-white transition-colors hover:bg-emerald-500 whitespace-nowrap shrink-0"
            >
              <Phone className="w-3.5 h-3.5" />
              {hasActiveAudio ? `Call · ${formatTime(callElapsedSeconds)}` : 'Start Call'}
            </button>
          </div>
        </div>
      </header>

      {/* Non-intrusive offline confirmation when disconnected */}
      {!isOnline && (
        <div className="border-b border-slate-800 bg-slate-900/90 px-4 py-1.5 text-center text-xs text-slate-300">
          Offline Mode · Local IndexedDB audio active
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">
        {activeTab === 'library' && (
          <LibraryView
            tracks={tracks}
            playlists={playlists}
            settings={settings}
            avatarUrl={avatarUrl}
            currentTrackId={currentTrackId}
            isImporting={isImporting}
            onImportFiles={(files) => void handleImportFiles(files)}
            onPlayTrack={(track) =>
              void startTrackPlayback(track, { queueIds: null })
            }
            onDeleteTrack={(id) => void handleDeleteTrack(id)}
            onAddTrackToPlaylist={handleAddTrackToPlaylist}
            onStartQuickCall={() => {
              if (currentTrack) {
                void startTrackPlayback(currentTrack, { queueIds: null });
              }
            }}
            onGoToCallerSetup={() => setActiveTab('caller')}
          />
        )}

        {activeTab === 'playlists' && (
          <PlaylistsView
            playlists={playlists}
            tracks={tracks}
            onCreatePlaylist={handleCreatePlaylist}
            onDeletePlaylist={handleDeletePlaylist}
            onRemoveTrackFromPlaylist={handleRemoveTrackFromPlaylist}
            onPlayPlaylist={(pl) => {
              const first = tracks.find((t) => pl.trackIds.includes(t.id));
              if (first) {
                void startTrackPlayback(first, { queueIds: pl.trackIds });
              }
            }}
            onPlayTrack={(track) =>
              void startTrackPlayback(track, { queueIds: null })
            }
          />
        )}

        {(activeTab === 'caller' || activeTab === 'settings') && (
          <SettingsView
            mode={activeTab === 'caller' ? 'caller' : 'settings'}
            settings={settings}
            avatarUrl={avatarUrl}
            localTrackCount={tracks.filter((t) => !t.isSample).length}
            sensorSupported={sensorSupported}
            onUpdateSettings={handleUpdateSettings}
            onUploadAvatar={(f) => void handleUploadAvatar(f)}
            onRemoveAvatar={() => void handleRemoveAvatar()}
            onUploadCustomIntro={(f) => void handleUploadCustomIntro(f)}
            onRemoveCustomIntro={() => void handleRemoveCustomIntro()}
            onClearImportedTracks={() => void handleClearImportedTracks()}
          />
        )}
      </main>

      {/* Mobile Bottom Thumb-Zone Navigation (<= 64px, within 15% sticky cap) */}
      <nav
        aria-label="Primary mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-30 md:hidden border-t border-slate-800/90 bg-[#081421]/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-4 h-14 items-center">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex h-full flex-col items-center justify-center gap-0.5 transition-colors ${
                  active ? 'text-[#38BDF8]' : 'text-slate-400'
                }`}
              >
                {item.icon}
                <span className="text-[11px] font-medium tracking-tight">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export default App;
