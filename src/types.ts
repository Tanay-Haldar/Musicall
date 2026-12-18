export type CallTheme = 'oneui-dark' | 'oneui-light' | 'blurred-avatar';

export type AvatarMode = 'monogram' | 'photo' | 'silhouette';

export type ConnectToneMode = 'chime' | 'custom';

export type AudioFormat = 'MP3' | 'FLAC' | 'WAV' | 'M4A' | 'OGG' | 'AAC' | 'SYNTH';

export type SamplePreset = 'midnight-rain' | 'lofi-rhodes' | 'deep-drift';

export interface Track {
  id: string;
  title: string;
  artist: string;
  duration: number;
  format: AudioFormat;
  sizeBytes: number;
  isSample: boolean;
  samplePreset?: SamplePreset;
  addedAt: number;
}

export interface Playlist {
  id: string;
  name: string;
  trackIds: string[];
  createdAt: number;
}

export interface AppSettings {
  callerName: string;
  callerSubtitle: string;
  avatarMode: AvatarMode;
  avatarColor: string;
  hasCustomAvatar: boolean;
  callTheme: CallTheme;
  autoStartCall: boolean;
  callEqEnabled: boolean;
  connectToneEnabled: boolean;
  connectToneMode: ConnectToneMode;
  customIntroName: string | null;
  proximityBlackoutEnabled: boolean;
  earpieceGain: number;
  speakerGain: number;
}

export const DEFAULT_SETTINGS: AppSettings = {
  callerName: 'Mom',
  callerSubtitle: 'Mobile',
  avatarMode: 'monogram',
  avatarColor: '#2563EB',
  hasCustomAvatar: false,
  callTheme: 'oneui-dark',
  autoStartCall: false,
  callEqEnabled: false,
  connectToneEnabled: true,
  connectToneMode: 'chime',
  customIntroName: null,
  proximityBlackoutEnabled: true,
  earpieceGain: 0.36,
  speakerGain: 1.0,
};

export const SAMPLE_TRACKS: Track[] = [
  {
    id: 'sample-midnight-rain',
    title: 'Midnight Rain Study',
    artist: 'Offline Ambient',
    duration: 48,
    format: 'SYNTH',
    sizeBytes: 2116844,
    isSample: true,
    samplePreset: 'midnight-rain',
    addedAt: 1700000001000,
  },
  {
    id: 'sample-lofi-rhodes',
    title: 'Warm Lo-Fi Rhodes',
    artist: 'Late Night Focus',
    duration: 42,
    format: 'SYNTH',
    sizeBytes: 1852244,
    isSample: true,
    samplePreset: 'lofi-rhodes',
    addedAt: 1700000002000,
  },
  {
    id: 'sample-deep-drift',
    title: 'Deep Space Drift',
    artist: 'Quiet Horizon',
    duration: 54,
    format: 'SYNTH',
    sizeBytes: 2381444,
    isSample: true,
    samplePreset: 'deep-drift',
    addedAt: 1700000003000,
  },
];
