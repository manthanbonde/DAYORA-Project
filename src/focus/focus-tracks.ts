export type StudioMode = 'focus' | 'relax';

export type RepeatMode = 'track' | 'all' | 'off';

export type TrackVisualKind =
  | 'geometric-particles'
  | 'rhythmic-bars'
  | 'flowing-wave'
  | 'rainfall-ripples'
  | 'organic-canopy'
  | 'ocean-waves';

export interface FocusTrack {
  id: string;
  category: StudioMode;
  title: string;
  description: string;
  visualLabel: string;
  visualKind: TrackVisualKind;
  src: string;
  accentRgb: string;
  secondaryRgb: string;
  glowRgb: string;
}

export const FOCUS_STUDIO_TRACKS: FocusTrack[] = [
  {
    id: 'deep-focus',
    category: 'focus',
    title: 'Deep Focus',
    description: 'Long-form midnight electronic soundscape for deep concentration.',
    visualLabel: 'Delicate cyan waveforms & drifting starlight',
    visualKind: 'geometric-particles',
    src: '/assets/focus-music/deep-focus.m4a',
    accentRgb: '56, 189, 248',
    secondaryRgb: '34, 211, 238',
    glowRgb: '14, 116, 144',
  },
  {
    id: 'lofi-study',
    category: 'focus',
    title: 'Lo-fi Study',
    description: 'Uninterrupted warm Rhodes chords & subtle dusty lo-fi pulse.',
    visualLabel: 'Warm violet-blue glow & rhythmic equalizer',
    visualKind: 'rhythmic-bars',
    src: '/assets/focus-music/lofi-study.m4a',
    accentRgb: '139, 92, 246',
    secondaryRgb: '59, 130, 246',
    glowRgb: '109, 40, 217',
  },
  {
    id: 'piano-flow',
    category: 'focus',
    title: 'Piano Flow',
    description: 'Calm felt-piano arpeggios floating over warm ambient sustain.',
    visualLabel: 'Soft lavender gradients & expanding sound rings',
    visualKind: 'flowing-wave',
    src: '/assets/focus-music/piano-flow.m4a',
    accentRgb: '167, 139, 250',
    secondaryRgb: '196, 181, 253',
    glowRgb: '124, 58, 237',
  },
  {
    id: 'gentle-rain',
    category: 'relax',
    title: 'Gentle Rain',
    description: 'Natural, soft rainfall indoors with calm distant ambience.',
    visualLabel: 'Slow window rainfall & subtle sliding droplets',
    visualKind: 'rainfall-ripples',
    src: '/assets/focus-music/gentle-rain.m4a',
    accentRgb: '112, 168, 214',
    secondaryRgb: '170, 206, 236',
    glowRgb: '36, 74, 114',
  },
  {
    id: 'forest-morning',
    category: 'relax',
    title: 'Forest Morning',
    description: 'Soft distant songbirds, gentle morning breeze & rustling leaves.',
    visualLabel: 'Warm morning sunbeams, swaying leaves & floating dust',
    visualKind: 'organic-canopy',
    src: '/assets/focus-music/forest-morning.m4a',
    accentRgb: '94, 186, 134',
    secondaryRgb: '234, 198, 122',
    glowRgb: '28, 92, 62',
  },
  {
    id: 'ocean-calm',
    category: 'relax',
    title: 'Ocean Calm',
    description: 'Gentle waves washing softly onto a quiet beach with sea breeze.',
    visualLabel: 'Slow coastal waves, gentle blue gradients & flowing light',
    visualKind: 'ocean-waves',
    src: '/assets/focus-music/ocean-calm.m4a',
    accentRgb: '78, 168, 214',
    secondaryRgb: '142, 208, 238',
    glowRgb: '20, 86, 128',
  },
];

const LEGACY_TRACK_ALIAS: Record<string, string> = {
  'rainy-escape': 'gentle-rain',
  'forest-serenity': 'forest-morning',
  'ocean-dreams': 'ocean-calm',
};

export function getFocusTrackById(id: string): FocusTrack {
  const normalized = LEGACY_TRACK_ALIAS[id] || id;
  return FOCUS_STUDIO_TRACKS.find((t) => t.id === normalized) || FOCUS_STUDIO_TRACKS[0];
}

export function getNextFocusTrack(currentId: string): FocusTrack {
  const idx = FOCUS_STUDIO_TRACKS.findIndex((t) => t.id === currentId);
  if (idx === -1) return FOCUS_STUDIO_TRACKS[0];
  return FOCUS_STUDIO_TRACKS[(idx + 1) % FOCUS_STUDIO_TRACKS.length];
}

export function formatClockSeconds(totalSeconds: number): [string, string] {
  const s = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return [String(mins).padStart(2, '0'), String(secs).padStart(2, '0')];
}

export function formatDurationCompact(totalSeconds: number): string {
  const [m, s] = formatClockSeconds(totalSeconds);
  return `${m}:${s}`;
}
