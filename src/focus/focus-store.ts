import {
  FOCUS_STUDIO_TRACKS,
  getFocusTrackById,
  getNextFocusTrack,
  type FocusTrack,
  type RepeatMode,
  type StudioMode,
} from './focus-tracks';

export interface FocusSessionRecord {
  id: string;
  completedAt: number;
  minutes: number;
  subject: string;
  mode?: StudioMode;
}

export interface DayoraSubject {
  id: string;
  name: string;
  icon?: string;
}

export type TimerStatus = 'idle' | 'running' | 'paused' | 'complete';

export interface FocusStudioSnapshot {
  studioMode: StudioMode;
  timerPhase: StudioMode;
  focusDurationSec: number;
  relaxDurationSec: number;
  remainingSec: number;
  status: TimerStatus;
  activeElapsedSec: number;
  selectedSubject: string;
  customFocusMins: number;
  customRelaxMins: number;
  selectedTrackId: string;
  audioPlaying: boolean;
  audioLoading: boolean;
  audioError: string;
  volume: number;
  muted: boolean;
  repeatMode: RepeatMode;
  audioCurrentTime: number;
  audioDuration: number;
  lastCompletionNotice: { mode: StudioMode; minutes: number; subject: string; at: number } | null;
  subjects: DayoraSubject[];
  sessions: FocusSessionRecord[];
  isDark: boolean;
}

declare global {
  interface Window {
    DayoraFocusStore?: typeof focusStore;
    pomodoroSessions?: FocusSessionRecord[];
    playTimerChime?: (kind: 'focus' | 'break') => void;
    sendBrowserNotification?: (title: string, body: string) => void;
    toast?: (msg: string) => void;
  }
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, val: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {}
}

function clampSeconds(sec: unknown, fallback: number): number {
  const n = Math.round(Number(sec));
  return Number.isFinite(n) && n >= 60 && n <= 180 * 60 ? n : fallback;
}

function todayLocalISO(date = new Date()): string {
  const x = new Date(date);
  x.setMinutes(x.getMinutes() - x.getTimezoneOffset());
  return x.toISOString().slice(0, 10);
}

class FocusStudioController {
  private listeners = new Set<() => void>();
  private intervalId: number | null = null;
  private targetEndMs = 0;
  private segmentStartMs = 0;
  private accumulatedActiveMs = 0;
  private completing = false;

  private audioEl: HTMLAudioElement | null = null;
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private sourceNode: MediaElementAudioSourceNode | null = null;
  private lastUnmutedVolume = 0.55;
  private playToken = 0;

  private state: FocusStudioSnapshot;

  constructor() {
    const focusDur = clampSeconds(localStorage.getItem('taskflow.focusDuration'), 25 * 60);
    const relaxDur = clampSeconds(localStorage.getItem('taskflow.breakDuration'), 5 * 60);
    const rawVol = localStorage.getItem('taskflow.focusMusicVolume');
    const parsedVol = rawVol !== null && rawVol !== '' ? Number(rawVol) : 0.55;
    const volume = Number.isFinite(parsedVol) ? Math.min(1, Math.max(0, parsedVol)) : 0.55;
    const rawLastVol = localStorage.getItem('taskflow.focusMusicLastVolume');
    const parsedLastVol = rawLastVol !== null && rawLastVol !== '' ? Number(rawLastVol) : 0.55;
    this.lastUnmutedVolume =
      volume > 0 ? volume : Number.isFinite(parsedLastVol) && parsedLastVol > 0 ? Math.min(1, parsedLastVol) : 0.55;
    const savedRepeat = localStorage.getItem('taskflow.focusRepeatMode');
    const repeatMode: RepeatMode =
      savedRepeat === 'all' || savedRepeat === 'off' || savedRepeat === 'track' ? savedRepeat : 'track';
    const savedTrack = localStorage.getItem('taskflow.focusMusicTrack') || 'deep-focus';
    const track = getFocusTrackById(savedTrack);

    this.state = {
      studioMode: 'focus',
      timerPhase: 'focus',
      focusDurationSec: focusDur,
      relaxDurationSec: relaxDur,
      remainingSec: focusDur,
      status: 'idle',
      activeElapsedSec: 0,
      selectedSubject: localStorage.getItem('taskflow.focusSubject') || '',
      customFocusMins: Math.max(1, Math.min(180, Math.round(Number(localStorage.getItem('taskflow.focusCustomMins')) || 35))),
      customRelaxMins: Math.max(1, Math.min(180, Math.round(Number(localStorage.getItem('taskflow.relaxCustomMins')) || 10))),
      selectedTrackId: track.id,
      audioPlaying: false,
      audioLoading: false,
      audioError: '',
      volume,
      muted: volume === 0,
      repeatMode,
      audioCurrentTime: 0,
      audioDuration: 0,
      lastCompletionNotice: null,
      subjects: readJson<DayoraSubject[]>('taskflow.subjects', []),
      sessions: readJson<FocusSessionRecord[]>('taskflow.pomodoroSessions', []),
      isDark:
        typeof document !== 'undefined' && document.body
          ? document.body.classList.contains('dark')
          : typeof window !== 'undefined'
            ? (window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? true)
            : true,
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
      const attachThemeObserver = () => {
        if (!document.body) return;
        const syncBodyTheme = () => {
          const nextDark = Boolean(document.body?.classList.contains('dark'));
          if (nextDark !== this.state.isDark) {
            this.update({ isDark: nextDark });
          }
        };
        syncBodyTheme();
        const observer = new MutationObserver(syncBodyTheme);
        observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });
      };
      if (document.body) attachThemeObserver();
      else document.addEventListener('DOMContentLoaded', attachThemeObserver, { once: true });
    }
  }

  subscribe = (cb: () => void): (() => void) => {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  };

  getSnapshot = (): FocusStudioSnapshot => this.state;

  private emit(): void {
    this.listeners.forEach((fn) => fn());
  }

  private update(patch: Partial<FocusStudioSnapshot>): void {
    this.state = { ...this.state, ...patch };
    this.emit();
  }

  syncExternalData(): void {
    const subjects = readJson<DayoraSubject[]>('taskflow.subjects', []);
    const sessions = readJson<FocusSessionRecord[]>('taskflow.pomodoroSessions', []);
    const isDark = Boolean(document.body?.classList.contains('dark'));
    const validSubject =
      this.state.selectedSubject && !subjects.some((s) => s.name === this.state.selectedSubject)
        ? ''
        : this.state.selectedSubject;
    this.update({ subjects, sessions, isDark, selectedSubject: validSubject });
    this.preloadSelectedMetadata();
  }

  preloadSelectedMetadata(): void {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return;
    const track = getFocusTrackById(this.state.selectedTrackId);
    const audio = this.ensureAudioElOnly();
    if (!audio.src || !audio.src.endsWith(track.src)) {
      audio.src = track.src;
    }
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      if (this.state.audioDuration !== audio.duration) {
        this.update({ audioDuration: audio.duration });
      }
    }
  }

  private handleVisibilityChange = (): void => {
    if (!document.hidden && this.state.status === 'running') {
      this.tickTimer();
    }
  };

  private stopInterval(): void {
    if (this.intervalId !== null) {
      window.clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  private activeDurationForPhase(phase: StudioMode = this.state.timerPhase): number {
    return phase === 'focus' ? this.state.focusDurationSec : this.state.relaxDurationSec;
  }

  setStudioMode(mode: StudioMode): void {
    if (mode === this.state.studioMode && mode === this.state.timerPhase) return;
    this.stopInterval();
    this.accumulatedActiveMs = 0;
    this.segmentStartMs = 0;
    this.targetEndMs = 0;
    this.completing = false;
    const nextSec = mode === 'focus' ? this.state.focusDurationSec : this.state.relaxDurationSec;
    this.update({
      studioMode: mode,
      timerPhase: mode,
      remainingSec: nextSec,
      status: 'idle',
      activeElapsedSec: 0,
      lastCompletionNotice: null,
    });
  }

  setSubject(subject: string): void {
    localStorage.setItem('taskflow.focusSubject', subject);
    this.update({ selectedSubject: subject });
  }

  setDurationMinutes(minutes: number, forMode: StudioMode = this.state.timerPhase): void {
    if (this.state.status === 'running') return;
    const fallback = forMode === 'focus' ? 25 : 5;
    const clamped = Math.max(1, Math.min(180, Math.round(Number(minutes) || fallback)));
    const secs = clamped * 60;
    this.accumulatedActiveMs = 0;
    this.segmentStartMs = 0;
    this.targetEndMs = 0;

    if (forMode === 'focus') {
      localStorage.setItem('taskflow.focusDuration', String(secs));
      if (![15, 25, 45, 60].includes(clamped)) {
        localStorage.setItem('taskflow.focusCustomMins', String(clamped));
      }
      this.update({
        focusDurationSec: secs,
        customFocusMins: ![15, 25, 45, 60].includes(clamped) ? clamped : this.state.customFocusMins,
        remainingSec: this.state.timerPhase === 'focus' ? secs : this.state.remainingSec,
        status: this.state.timerPhase === 'focus' ? 'idle' : this.state.status,
        activeElapsedSec: this.state.timerPhase === 'focus' ? 0 : this.state.activeElapsedSec,
        lastCompletionNotice: null,
      });
    } else {
      localStorage.setItem('taskflow.breakDuration', String(secs));
      if (![5, 10, 15].includes(clamped)) {
        localStorage.setItem('taskflow.relaxCustomMins', String(clamped));
      }
      this.update({
        relaxDurationSec: secs,
        customRelaxMins: ![5, 10, 15].includes(clamped) ? clamped : this.state.customRelaxMins,
        remainingSec: this.state.timerPhase === 'relax' ? secs : this.state.remainingSec,
        status: this.state.timerPhase === 'relax' ? 'idle' : this.state.status,
        activeElapsedSec: this.state.timerPhase === 'relax' ? 0 : this.state.activeElapsedSec,
        lastCompletionNotice: null,
      });
    }
  }

  start(): void {
    if (this.state.status === 'running') return;
    const baseDur = this.activeDurationForPhase();
    const startRemaining =
      this.state.status === 'complete' || this.state.remainingSec <= 0 ? baseDur : this.state.remainingSec;
    if (this.state.status === 'idle' || this.state.status === 'complete') {
      this.accumulatedActiveMs = 0;
    }
    const now = Date.now();
    this.segmentStartMs = now;
    this.targetEndMs = now + startRemaining * 1000;
    this.stopInterval();
    this.update({
      remainingSec: startRemaining,
      status: 'running',
      lastCompletionNotice: null,
    });
    this.intervalId = window.setInterval(() => this.tickTimer(), 250);
  }

  pause(): void {
    if (this.state.status !== 'running') return;
    this.stopInterval();
    const now = Date.now();
    this.accumulatedActiveMs += Math.max(0, now - this.segmentStartMs);
    this.segmentStartMs = 0;
    const rem = Math.max(0, Math.ceil((this.targetEndMs - now) / 1000));
    this.update({
      status: 'paused',
      remainingSec: rem,
      activeElapsedSec: Math.floor(this.accumulatedActiveMs / 1000),
    });
  }

  resume(): void {
    if (this.state.status !== 'paused') return;
    this.start();
  }

  reset(): void {
    this.stopInterval();
    this.accumulatedActiveMs = 0;
    this.segmentStartMs = 0;
    this.targetEndMs = 0;
    this.update({
      status: 'idle',
      remainingSec: this.activeDurationForPhase(),
      activeElapsedSec: 0,
      lastCompletionNotice: null,
    });
  }

  startBreak(): void {
    this.stopInterval();
    this.accumulatedActiveMs = 0;
    this.segmentStartMs = 0;
    const relaxDur = this.state.relaxDurationSec;
    const now = Date.now();
    this.segmentStartMs = now;
    this.targetEndMs = now + relaxDur * 1000;
    this.update({
      studioMode: 'relax',
      timerPhase: 'relax',
      remainingSec: relaxDur,
      status: 'running',
      activeElapsedSec: 0,
      lastCompletionNotice: null,
    });
    this.intervalId = window.setInterval(() => this.tickTimer(), 250);
  }

  endSession(): void {
    const now = Date.now();
    const liveMs =
      this.state.status === 'running'
        ? this.accumulatedActiveMs + Math.max(0, now - this.segmentStartMs)
        : this.accumulatedActiveMs;
    const elapsedMins = Math.floor(liveMs / 60000);
    const phase = this.state.timerPhase;

    this.stopInterval();
    this.accumulatedActiveMs = 0;
    this.segmentStartMs = 0;
    this.targetEndMs = 0;

    if (phase === 'focus' && elapsedMins >= 1) {
      this.commitCompletedSession(elapsedMins, 'focus');
      return;
    }

    // Reset back cleanly without recording an empty or zero-minute session.
    this.update({
      status: 'idle',
      remainingSec: this.activeDurationForPhase(),
      activeElapsedSec: 0,
    });
    window.toast?.(phase === 'focus' ? 'Session ended (under 1 min not logged)' : 'Break ended');
  }

  dismissCompletion(): void {
    this.update({ lastCompletionNotice: null });
  }

  private tickTimer(): void {
    if (this.state.status !== 'running' || this.completing) return;
    const now = Date.now();
    const nextRem = Math.max(0, Math.ceil((this.targetEndMs - now) / 1000));
    const totalActiveSec = Math.floor((this.accumulatedActiveMs + Math.max(0, now - this.segmentStartMs)) / 1000);

    if (nextRem <= 0) {
      this.completing = true;
      this.stopInterval();
      const finishedPhase = this.state.timerPhase;
      const recordedMins = Math.max(1, Math.round(this.activeDurationForPhase(finishedPhase) / 60));
      this.accumulatedActiveMs = 0;
      this.segmentStartMs = 0;
      this.targetEndMs = 0;
      try {
        this.commitCompletedSession(recordedMins, finishedPhase);
      } finally {
        this.completing = false;
      }
      return;
    }

    if (nextRem !== this.state.remainingSec || totalActiveSec !== this.state.activeElapsedSec) {
      this.update({
        remainingSec: nextRem,
        activeElapsedSec: totalActiveSec,
      });
    }
  }

  private commitCompletedSession(minutes: number, mode: StudioMode): void {
    let nextSessions = this.state.sessions;
    const sub = this.state.selectedSubject || 'General Study';

    if (mode === 'focus') {
      // Prevent accidental double-save within 3 seconds
      const last = nextSessions[nextSessions.length - 1];
      const now = Date.now();
      if (!last || now - last.completedAt > 3000) {
        const entry: FocusSessionRecord = {
          id: crypto.randomUUID(),
          completedAt: now,
          minutes,
          subject: sub,
          mode: 'focus',
        };
        nextSessions = [...nextSessions, entry];
        writeJson('taskflow.pomodoroSessions', nextSessions);
        window.pomodoroSessions = nextSessions;
      }
      window.playTimerChime?.('focus');
      window.sendBrowserNotification?.('Focus session complete', `${minutes} min logged for ${sub}.`);
      window.toast?.(`Focus session complete · ${minutes} min logged`);
      this.update({
        status: 'complete',
        remainingSec: 0,
        activeElapsedSec: minutes * 60,
        sessions: nextSessions,
        lastCompletionNotice: {
          mode,
          minutes,
          subject: sub,
          at: Date.now(),
        },
      });
    } else {
      window.playTimerChime?.('break');
      window.sendBrowserNotification?.('Break completed — back to focus', 'Ready for your next focus session.');
      window.toast?.('Break completed — back to focus');
      this.update({
        studioMode: 'focus',
        timerPhase: 'focus',
        status: 'idle',
        remainingSec: this.state.focusDurationSec,
        activeElapsedSec: 0,
        sessions: nextSessions,
        lastCompletionNotice: {
          mode: 'relax',
          minutes,
          subject: sub,
          at: Date.now(),
        },
      });
    }
  }

  // ---------------- WebAudio + Single-Track Player ----------------
  private ensureAudioElOnly(): HTMLAudioElement {
    if (!this.audioEl) {
      const audio = new Audio();
      audio.loop = this.state.repeatMode === 'track';
      audio.preload = 'metadata';
      audio.crossOrigin = 'anonymous';
      audio.volume = this.state.volume;

      const syncDuration = () => {
        if (Number.isFinite(audio.duration) && audio.duration > 0) {
          this.update({ audioDuration: audio.duration });
        }
      };

      audio.addEventListener('timeupdate', () => {
        this.update({
          audioCurrentTime: audio.currentTime || 0,
          audioDuration: Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : this.state.audioDuration,
        });
      });

      audio.addEventListener('loadedmetadata', syncDuration);
      audio.addEventListener('durationchange', syncDuration);

      audio.addEventListener('ended', () => {
        if (this.state.repeatMode === 'all') {
          void this.nextTrack(true);
        } else if (this.state.repeatMode === 'off') {
          this.update({
            audioPlaying: false,
            audioLoading: false,
            audioCurrentTime: 0,
          });
        }
      });

      audio.addEventListener('error', () => {
        const track = getFocusTrackById(this.state.selectedTrackId);
        this.update({
          audioPlaying: false,
          audioLoading: false,
          audioError: `Audio file unavailable: ${track.src}`,
        });
      });

      this.audioEl = audio;
    }
    this.audioEl.loop = this.state.repeatMode === 'track';
    return this.audioEl;
  }

  private ensureAudioEngine(): HTMLAudioElement {
    const audio = this.ensureAudioElOnly();

    // Wire real WebAudio AnalyserNode when supported
    if (!this.audioCtx && typeof window !== 'undefined') {
      const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtor) {
        try {
          this.audioCtx = new AudioCtor();
          this.analyser = this.audioCtx.createAnalyser();
          this.analyser.fftSize = 128;
          this.analyser.smoothingTimeConstant = 0.84;
          this.sourceNode = this.audioCtx.createMediaElementSource(audio);
          this.sourceNode.connect(this.analyser);
          this.analyser.connect(this.audioCtx.destination);
        } catch {
          this.analyser = null;
        }
      }
    }

    audio.volume = this.state.volume;
    return audio;
  }

  private softFadeIn(audio: HTMLAudioElement, targetVol: number, token: number): void {
    const clamped = Math.min(1, Math.max(0, targetVol));
    if (clamped <= 0 || typeof window === 'undefined') {
      audio.volume = clamped;
      return;
    }
    audio.volume = 0;
    const start = performance.now();
    const durationMs = 160;
    const step = (now: number) => {
      if (token !== this.playToken || !this.audioEl || this.audioEl.paused) return;
      const t = Math.min(1, (now - start) / durationMs);
      audio.volume = clamped * (0.5 - 0.5 * Math.cos(t * Math.PI));
      if (t < 1) {
        window.requestAnimationFrame(step);
      } else {
        audio.volume = this.state.volume;
      }
    };
    window.requestAnimationFrame(step);
  }

  selectTrack(trackId: string): void {
    const track = getFocusTrackById(trackId);
    const wasPlaying = this.state.audioPlaying;
    localStorage.setItem('taskflow.focusMusicTrack', track.id);
    if (this.audioEl && !wasPlaying) {
      this.audioEl.pause();
      if (!this.audioEl.src.endsWith(track.src)) {
        this.audioEl.src = track.src;
      }
    }
    this.update({
      selectedTrackId: track.id,
      audioError: '',
      audioCurrentTime: 0,
      audioDuration: 0,
    });
    if (wasPlaying) {
      void this.playTrack(track.id);
    } else {
      this.preloadSelectedMetadata();
    }
  }

  async nextTrack(forcePlay?: boolean): Promise<void> {
    const next = getNextFocusTrack(this.state.selectedTrackId);
    const shouldPlay = forcePlay ?? this.state.audioPlaying;
    localStorage.setItem('taskflow.focusMusicTrack', next.id);
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.currentTime = 0;
    }
    this.update({
      selectedTrackId: next.id,
      audioError: '',
      audioCurrentTime: 0,
      audioDuration: 0,
    });
    if (shouldPlay) {
      await this.playTrack(next.id);
    } else {
      this.preloadSelectedMetadata();
    }
  }

  cycleRepeatMode(): void {
    const order: RepeatMode[] = ['track', 'all', 'off'];
    const next = order[(order.indexOf(this.state.repeatMode) + 1) % order.length];
    localStorage.setItem('taskflow.focusRepeatMode', next);
    if (this.audioEl) {
      this.audioEl.loop = next === 'track';
    }
    this.update({ repeatMode: next });
  }

  async toggleTrackPlay(trackId?: string): Promise<void> {
    const targetId = trackId || this.state.selectedTrackId;
    if (targetId !== this.state.selectedTrackId) {
      localStorage.setItem('taskflow.focusMusicTrack', targetId);
      this.update({
        selectedTrackId: targetId,
        audioError: '',
        audioCurrentTime: 0,
        audioDuration: 0,
      });
      await this.playTrack(targetId);
      return;
    }

    if (this.state.audioPlaying) {
      this.pauseAudio();
    } else {
      await this.playTrack(targetId);
    }
  }

  async playTrack(trackId: string = this.state.selectedTrackId): Promise<void> {
    const token = ++this.playToken;
    const track: FocusTrack = getFocusTrackById(trackId);
    const audio = this.ensureAudioEngine();
    if (this.audioCtx?.state === 'suspended') {
      try {
        await this.audioCtx.resume();
      } catch {}
    }
    if (token !== this.playToken) return;
    if (!audio.src || !audio.src.endsWith(track.src)) {
      audio.pause();
      audio.src = track.src;
      audio.currentTime = 0;
    }
    this.update({ audioLoading: true, audioError: '' });
    try {
      await audio.play();
      if (token !== this.playToken) {
        audio.pause();
        return;
      }
      this.softFadeIn(audio, this.state.volume, token);
      this.update({
        audioPlaying: true,
        audioLoading: false,
        audioError: '',
        audioDuration:
          Number.isFinite(audio.duration) && audio.duration > 0
            ? audio.duration
            : this.state.audioDuration,
      });
    } catch {
      if (token !== this.playToken) return;
      this.update({
        audioPlaying: false,
        audioLoading: false,
        audioError: `Unable to load or play ${track.src}`,
      });
    }
  }

  pauseAudio(): void {
    this.playToken++;
    if (this.audioEl) {
      this.audioEl.pause();
    }
    this.update({ audioPlaying: false, audioLoading: false });
  }

  stopAudio(): void {
    this.playToken++;
    if (this.audioEl) {
      try {
        this.audioEl.pause();
        this.audioEl.currentTime = 0;
      } catch {}
    }
    this.update({
      audioPlaying: false,
      audioLoading: false,
      audioCurrentTime: 0,
      audioError: '',
    });
  }

  setVolume(nextVol: number): void {
    const v = Math.min(1, Math.max(0, Number(nextVol) || 0));
    localStorage.setItem('taskflow.focusMusicVolume', String(v));
    if (v > 0) {
      this.lastUnmutedVolume = v;
      localStorage.setItem('taskflow.focusMusicLastVolume', String(v));
    }
    if (this.audioEl) {
      this.audioEl.volume = v;
    }
    this.update({ volume: v, muted: v === 0 });
  }

  toggleMute(): void {
    if (this.state.muted || this.state.volume === 0) {
      const restore = this.lastUnmutedVolume > 0 ? this.lastUnmutedVolume : 0.55;
      this.setVolume(restore);
    } else {
      this.lastUnmutedVolume = this.state.volume;
      localStorage.setItem('taskflow.focusMusicLastVolume', String(this.state.volume));
      this.setVolume(0);
    }
  }

  seekAudio(ratio: number): void {
    const audio = this.audioEl;
    if (!audio || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
    const clamped = Math.min(1, Math.max(0, ratio));
    audio.currentTime = clamped * audio.duration;
    this.update({ audioCurrentTime: audio.currentTime });
  }

  dispose(): void {
    this.stopInterval();
    this.stopAudio();
    if (this.audioCtx && this.audioCtx.state !== 'closed') {
      void this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
      this.analyser = null;
      this.sourceNode = null;
    }
  }

  readAnalyser(freqOut: Uint8Array<ArrayBuffer>, timeOut: Uint8Array<ArrayBuffer>): boolean {
    if (!this.analyser || !this.state.audioPlaying) return false;
    this.analyser.getByteFrequencyData(freqOut);
    this.analyser.getByteTimeDomainData(timeOut);
    return true;
  }

  getStats(): { todaySessions: number; todayMinutes: number; totalMinutes: number; recent: FocusSessionRecord[] } {
    const key = todayLocalISO();
    const todayLogs = this.state.sessions.filter((s) => s.completedAt && todayLocalISO(new Date(s.completedAt)) === key);
    return {
      todaySessions: todayLogs.length,
      todayMinutes: todayLogs.reduce((acc, s) => acc + (Number(s.minutes) || 0), 0),
      totalMinutes: this.state.sessions.reduce((acc, s) => acc + (Number(s.minutes) || 0), 0),
      recent: [...this.state.sessions].reverse().slice(0, 4),
    };
  }
}

export const focusStore = new FocusStudioController();
if (typeof window !== 'undefined') {
  window.DayoraFocusStore = focusStore;
}

export function getTracksByCategory(category: StudioMode): FocusTrack[] {
  return FOCUS_STUDIO_TRACKS.filter((t) => t.category === category);
}
