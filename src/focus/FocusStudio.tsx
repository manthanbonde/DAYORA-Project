import { useEffect, useState, useSyncExternalStore } from 'react';
import { DayoraLogo } from '../components/DayoraLogo';
import {
  SoapBubbleButton,
  SoapBubbleMaterial,
  SoapBubbleSlider,
} from '../components/soap-bubble';
import { TopographicFlow } from '../components/topographic-flow';
import { BUBBLE_DARK_MATERIAL, BUBBLE_LIGHT_MATERIAL } from '../lib/bubble-presets';
import { focusStore, getTracksByCategory } from './focus-store';
import {
  formatClockSeconds,
  formatDurationCompact,
  getFocusTrackById,
  type StudioMode,
} from './focus-tracks';
import { MusicVisualizerCanvas } from './MusicVisualizerCanvas';
import './focus-studio.css';

const RING_RADIUS = 122;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const FOCUS_PRESETS = [15, 25, 45, 60];
const RELAX_PRESETS = [5, 10, 15];

function navigateDashboard() {
  window.go?.('Dashboard');
}

export function FocusStudio() {
  const snap = useSyncExternalStore(
    focusStore.subscribe,
    focusStore.getSnapshot,
    focusStore.getSnapshot,
  );
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [customInputVal, setCustomInputVal] = useState(String(snap.customFocusMins));

  useEffect(() => {
    focusStore.syncExternalData();
  }, []);

  const phaseDurationSec =
    snap.timerPhase === 'focus' ? snap.focusDurationSec : snap.relaxDurationSec;
  const fraction = Math.max(
    0,
    Math.min(1, (phaseDurationSec - snap.remainingSec) / Math.max(1, phaseDurationSec)),
  );
  const dashOffset = RING_CIRCUMFERENCE * (1 - fraction);
  const [clockMin, clockSec] = formatClockSeconds(snap.remainingSec);

  const presets = snap.timerPhase === 'focus' ? FOCUS_PRESETS : RELAX_PRESETS;
  const currentMins = Math.round(phaseDurationSec / 60);
  const isCustomDuration = !presets.includes(currentMins);

  const currentTrack = getFocusTrackById(snap.selectedTrackId);
  const focusTracks = getTracksByCategory('focus');
  const relaxTracks = getTracksByCategory('relax');
  const stats = focusStore.getStats();

  const barPct =
    snap.audioDuration > 0
      ? Math.min(100, (snap.audioCurrentTime / snap.audioDuration) * 100)
      : 0;

  const bubbleMaterial = snap.isDark ? BUBBLE_DARK_MATERIAL : BUBBLE_LIGHT_MATERIAL;

  const handleApplyCustom = () => {
    const fallback = snap.timerPhase === 'focus' ? 25 : 5;
    const parsed = Math.round(Number(customInputVal) || fallback);
    const clamped = Math.max(1, Math.min(180, parsed));
    setCustomInputVal(String(clamped));
    focusStore.setDurationMinutes(clamped, snap.timerPhase);
    setShowCustomInput(false);
  };

  useEffect(() => {
    if (!showCustomInput) {
      setCustomInputVal(String(Math.round(phaseDurationSec / 60)));
    }
  }, [phaseDurationSec, snap.timerPhase, showCustomInput]);

  const renderTrackGroup = (heading: string, list: typeof focusTracks) => (
    <div>
      <div className="fs-group-label">{heading}</div>
      <div className="fs-tracks-list" role="radiogroup" aria-label={heading}>
        {list.map((track) => {
          const selected = track.id === currentTrack.id;
          const playing = selected && snap.audioPlaying;
          return (
            <button
              key={track.id}
              type="button"
              role="radio"
              aria-checked={selected}
              className={`fs-track-card ${selected ? 'is-selected' : ''} ${
                playing ? 'is-playing' : ''
              }`}
              onClick={() => focusStore.selectTrack(track.id)}
            >
              <div className="fs-track-card-top">
                <span className="fs-track-badge" aria-hidden="true">
                  {track.category === 'focus' ? '◎' : '∿'}
                </span>
                <strong>{track.title}</strong>
                <span className="fs-play-bars" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
              </div>
              <small>{track.description}</small>
            </button>
          );
        })}
      </div>
    </div>
  );

  const statusText =
    snap.status === 'running'
      ? snap.timerPhase === 'focus'
        ? 'Focusing'
        : 'Relaxing'
      : snap.status === 'paused'
        ? 'Paused'
        : snap.status === 'complete'
          ? 'Session Complete'
          : 'Ready';

  return (
    <div
      className={`fs-root ${snap.studioMode === 'relax' ? 'is-relax' : 'is-focus'} ${
        snap.isDark ? 'is-dark' : 'is-light'
      }`}
      data-theme={snap.isDark ? 'dark' : 'light'}
    >
      {/* Official ReactDrops TopographicFlow ambient atmosphere */}
      <TopographicFlow
        className="fs-backdrop"
        backgroundColor={snap.isDark ? '#090F1A' : '#F8FAFC'}
        lineColor={
          snap.studioMode === 'relax'
            ? snap.isDark
              ? '#48C995'
              : '#23845B'
            : snap.isDark
              ? '#35B8C8'
              : '#287FA3'
        }
        speed={snap.studioMode === 'relax' ? 0.55 : 0.9}
        density={snap.studioMode === 'relax' ? 4 : 5}
        distortion={snap.studioMode === 'relax' ? 1.15 : 0.85}
        opacity={snap.isDark ? 0.32 : 0.22}
        lineWidth={1.15}
        hover={0}
      />
      <div className="fs-ambient-tint" aria-hidden="true" />

      <SoapBubbleMaterial {...bubbleMaterial}>
        <div className="fs-shell">
          {/* Top Navigation */}
          <header className="fs-topbar">
            <div className="fs-brand-block">
              <DayoraLogo compact />
              <div className="fs-title-group">
                <h1>DAYORA FOCUS STUDIO</h1>
                <p>Find your rhythm. Focus on what matters.</p>
              </div>
            </div>

            <div className="fs-mode-switcher" role="tablist" aria-label="Studio Mode">
              {(['focus', 'relax'] as StudioMode[]).map((mode) => (
                <SoapBubbleButton
                  key={mode}
                  role="tab"
                  aria-selected={snap.studioMode === mode}
                  className={`fs-mode-pill ${snap.studioMode === mode ? 'is-active' : ''}`}
                  tint={
                    snap.studioMode === mode
                      ? mode === 'relax'
                        ? snap.isDark
                          ? '#48C995'
                          : '#23845B'
                        : snap.isDark
                          ? '#35B8C8'
                          : '#287FA3'
                      : 'auto'
                  }
                  onClick={() => focusStore.setStudioMode(mode)}
                >
                  {mode === 'focus' ? 'Focus' : 'Relax'}
                </SoapBubbleButton>
              ))}
            </div>

            <SoapBubbleButton className="fs-back-btn" onClick={navigateDashboard}>
              ← Back to Dashboard
            </SoapBubbleButton>
          </header>

          {/* Main 2-Column Studio Stage */}
          <div className="fs-main-grid">
            {/* Left / Upper Section: Countdown Timer & Session Controls */}
            <section className="fs-panel fs-timer-panel" aria-label="Focus Timer">
              <div className="fs-timer-head">
                <span className="fs-phase-chip">
                  <i
                    className={`fs-status-dot ${snap.status === 'running' ? 'is-running' : ''}`}
                    aria-hidden="true"
                  />
                  {snap.timerPhase === 'focus' ? 'Focus Mode' : 'Relax Mode'}
                </span>

                <div className="fs-subject-picker">
                  <label htmlFor="fsSubjectSelect">Subject</label>
                  <select
                    id="fsSubjectSelect"
                    value={snap.selectedSubject}
                    onChange={(e) => focusStore.setSubject(e.target.value)}
                  >
                    <option value="">General Study</option>
                    {snap.subjects.map((sub) => (
                      <option key={sub.id} value={sub.name}>
                        {sub.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className={`fs-ring-stage ${snap.status === 'running' ? 'is-running' : ''}`}>
                <div className="fs-ring-glow" aria-hidden="true" />
                <svg className="fs-ring-svg" viewBox="0 0 268 268" aria-hidden="true">
                  <circle className="fs-ring-track" cx="134" cy="134" r={RING_RADIUS} />
                  <circle
                    className="fs-ring-progress"
                    cx="134"
                    cy="134"
                    r={RING_RADIUS}
                    strokeDasharray={RING_CIRCUMFERENCE}
                    strokeDashoffset={dashOffset}
                  />
                </svg>
                <div className="fs-ring-inner">
                  <div className="fs-clock" aria-live="off">
                    {clockMin}:{clockSec}
                  </div>
                  <div className="fs-state-label">{statusText}</div>
                </div>
              </div>

              <p className="fs-mantra">
                {snap.timerPhase === 'focus'
                  ? 'Stay present. One task at a time.'
                  : 'Breathe out. Let your attention recover.'}
              </p>

              {/* Preset + Custom Durations */}
              <div className="fs-durations" role="group" aria-label="Timer duration presets">
                {presets.map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    disabled={snap.status === 'running'}
                    className={`fs-dur-btn ${currentMins === mins && !showCustomInput ? 'is-selected' : ''}`}
                    onClick={() => {
                      setShowCustomInput(false);
                      focusStore.setDurationMinutes(mins, snap.timerPhase);
                    }}
                  >
                    {mins} min
                  </button>
                ))}
                <button
                  type="button"
                  disabled={snap.status === 'running'}
                  className={`fs-dur-btn ${showCustomInput || isCustomDuration ? 'is-selected' : ''}`}
                  onClick={() => {
                    setCustomInputVal(String(currentMins));
                    setShowCustomInput((v) => !v);
                  }}
                >
                  Custom{isCustomDuration ? ` (${currentMins}m)` : ''}
                </button>
                {showCustomInput && (
                  <span className="fs-custom-dur">
                    <input
                      type="number"
                      min={1}
                      max={180}
                      aria-label="Custom duration in minutes"
                      value={customInputVal}
                      disabled={snap.status === 'running'}
                      onChange={(e) => setCustomInputVal(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleApplyCustom();
                      }}
                    />
                    <button
                      type="button"
                      disabled={snap.status === 'running'}
                      onClick={handleApplyCustom}
                    >
                      Apply
                    </button>
                  </span>
                )}
              </div>

              {snap.lastCompletionNotice && (
                <div className="fs-complete-banner" role="status">
                  <span>
                    <strong>
                      {snap.lastCompletionNotice.mode === 'focus'
                        ? 'Focus session logged'
                        : 'Break completed — back to focus'}
                    </strong>{' '}
                    · {snap.lastCompletionNotice.minutes} min · {snap.lastCompletionNotice.subject}
                  </span>
                  <button
                    type="button"
                    aria-label="Dismiss completion notice"
                    onClick={() => focusStore.dismissCompletion()}
                  >
                    ×
                  </button>
                </div>
              )}

              {/* Primary Timer Controls */}
              <div className="fs-controls">
                {snap.status === 'running' ? (
                  <SoapBubbleButton
                    className="fs-btn-secondary"
                    onClick={() => focusStore.pause()}
                  >
                    Pause
                  </SoapBubbleButton>
                ) : snap.status === 'paused' ? (
                  <SoapBubbleButton
                    className="fs-btn-primary"
                    tint={snap.isDark ? '#35B8C8' : '#287FA3'}
                    onClick={() => focusStore.resume()}
                  >
                    Resume
                  </SoapBubbleButton>
                ) : (
                  <SoapBubbleButton
                    className="fs-btn-primary"
                    tint={snap.isDark ? '#35B8C8' : '#287FA3'}
                    onClick={() => {
                      if (showCustomInput) handleApplyCustom();
                      focusStore.start();
                    }}
                  >
                    {snap.status === 'complete' ? 'Start Another' : 'Start'}
                  </SoapBubbleButton>
                )}

                <SoapBubbleButton
                  className="fs-btn-secondary"
                  onClick={() => focusStore.reset()}
                >
                  Reset
                </SoapBubbleButton>

                {(snap.status === 'running' || snap.status === 'paused') && (
                  <SoapBubbleButton
                    className="fs-btn-secondary"
                    onClick={() => focusStore.endSession()}
                  >
                    End Session
                  </SoapBubbleButton>
                )}

                <SoapBubbleButton
                  className="fs-btn-secondary"
                  onClick={() => {
                    if (snap.timerPhase === 'focus') {
                      focusStore.startBreak();
                    } else {
                      focusStore.setStudioMode('focus');
                    }
                  }}
                >
                  {snap.timerPhase === 'focus' ? 'Start Break' : 'Back to Focus'}
                </SoapBubbleButton>
              </div>
            </section>

            {/* Right / Lower Section: Six-Experience Music Studio & Visualizer */}
            <section
              className={`fs-panel fs-music-panel ${snap.audioPlaying ? 'is-audio-playing' : ''}`}
              data-track={currentTrack.id}
              aria-label="Music Studio"
              style={
                {
                  '--fs-track-accent-rgb': currentTrack.accentRgb,
                  '--fs-track-secondary-rgb': currentTrack.secondaryRgb,
                  '--fs-track-glow-rgb': currentTrack.glowRgb,
                } as React.CSSProperties
              }
            >
              <div className="fs-music-header">
                <div>
                  <span className="fs-music-kicker">SOUND ENVIRONMENT</span>
                  <div className="fs-music-title-now">{currentTrack.title}</div>
                  <div className={`fs-music-meta-sub ${snap.audioError ? 'is-error' : ''}`}>
                    {snap.audioError
                      ? snap.audioError
                      : snap.audioLoading
                        ? 'Loading audio stream…'
                        : snap.audioPlaying
                          ? `Playing · ${currentTrack.visualLabel}`
                          : `${currentTrack.description}`}
                  </div>
                </div>

                <div className="fs-audio-actions">
                  <SoapBubbleButton
                    className="fs-btn-primary"
                    tint={snap.isDark ? '#35B8C8' : '#287FA3'}
                    onClick={() => void focusStore.toggleTrackPlay(currentTrack.id)}
                  >
                    {snap.audioPlaying ? '❚❚ Pause' : '▶ Play'}
                  </SoapBubbleButton>

                  <button
                    type="button"
                    className="fs-audio-pill-btn"
                    onClick={() => void focusStore.nextTrack()}
                    title="Next ambient mix"
                    aria-label="Next track"
                  >
                    ⏭ Next
                  </button>

                  <button
                    type="button"
                    className={`fs-audio-pill-btn ${snap.repeatMode !== 'off' ? 'is-active' : ''}`}
                    onClick={() => focusStore.cycleRepeatMode()}
                    title="Cycle repeat mode (Repeat Track, Repeat All, Off)"
                    aria-label={`Repeat mode: ${snap.repeatMode}`}
                  >
                    {snap.repeatMode === 'track'
                      ? '↻ Loop 1'
                      : snap.repeatMode === 'all'
                        ? '↻ Loop All'
                        : '↻ Off'}
                  </button>

                  <button
                    type="button"
                    className={`fs-audio-pill-btn ${snap.muted || snap.volume === 0 ? 'is-muted' : ''}`}
                    onClick={() => focusStore.toggleMute()}
                    aria-pressed={snap.muted || snap.volume === 0}
                    title={snap.muted || snap.volume === 0 ? 'Unmute audio' : 'Mute audio'}
                  >
                    {snap.muted || snap.volume === 0 ? '🔇 Muted' : '🔊 Sound'}
                  </button>

                  <label className="fs-volume-control" title="Music volume">
                    <span>Vol</span>
                    <SoapBubbleSlider
                      className="fs-volume-slider"
                      min={0}
                      max={100}
                      step={1}
                      value={Math.round(snap.volume * 100)}
                      from={snap.isDark ? '#35B8C8' : '#287FA3'}
                      to={snap.isDark ? '#58CEDA' : '#1D6888'}
                      aria-label="Focus music volume"
                      onValueChange={(v) => focusStore.setVolume(v / 100)}
                    />
                    <span>{Math.round(snap.volume * 100)}%</span>
                  </label>
                </div>
              </div>

              {/* Authentic WebAudio AnalyserNode Visualizer */}
              <div className="fs-visualizer-box">
                <MusicVisualizerCanvas
                  visualKind={currentTrack.visualKind}
                  isPlaying={snap.audioPlaying}
                  isDark={snap.isDark}
                  hasError={Boolean(snap.audioError)}
                  accentRgb={currentTrack.accentRgb}
                  secondaryRgb={currentTrack.secondaryRgb}
                  glowRgb={currentTrack.glowRgb}
                />
                <span className="fs-visualizer-caption">
                  {snap.audioPlaying && !snap.audioError
                    ? `Live Audio · ${currentTrack.visualLabel}`
                    : 'Audio Visualizer Idle · Press Play'}
                </span>
              </div>

              {/* Scrubbable Progress Bar */}
              <div className="fs-progress-row">
                <div
                  className="fs-progress-track"
                  role="slider"
                  aria-label="Audio playback progress"
                  aria-valuemin={0}
                  aria-valuemax={Math.round(snap.audioDuration || 0)}
                  aria-valuenow={Math.round(snap.audioCurrentTime)}
                  tabIndex={0}
                  onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    focusStore.seekAudio((e.clientX - rect.left) / Math.max(1, rect.width));
                  }}
                >
                  <div className="fs-progress-fill" style={{ width: `${barPct.toFixed(1)}%` }} />
                </div>
                <span className="fs-progress-time">
                  {formatDurationCompact(snap.audioCurrentTime)} /{' '}
                  {snap.audioDuration > 0 ? formatDurationCompact(snap.audioDuration) : '--:--'}
                </span>
              </div>

              {/* Six Tracks Divided Into Focus & Relax Categories */}
              <div className="fs-track-groups">
                {renderTrackGroup('A. Focus Music', focusTracks)}
                {renderTrackGroup('B. Relax Music', relaxTracks)}
              </div>
            </section>
          </div>

          {/* Minimal Bottom Activity Strip */}
          <footer className="fs-bottom-strip" aria-label="Focus Session Summary">
            <div className="fs-stat-pill">
              <small>Completed Today</small>
              <strong>
                {stats.todaySessions} {stats.todaySessions === 1 ? 'session' : 'sessions'}
              </strong>
              <span>{stats.todayMinutes} min focused today</span>
            </div>

            <div className="fs-stat-pill">
              <small>Total Focus Time</small>
              <strong>
                {stats.totalMinutes < 60
                  ? `${stats.totalMinutes} min`
                  : `${(stats.totalMinutes / 60).toFixed(1)} h`}
              </strong>
              <span>{snap.sessions.length} recorded sessions</span>
            </div>

            <div className="fs-stat-pill">
              <small>Selected Subject</small>
              <strong>{snap.selectedSubject || 'General Study'}</strong>
              <span>{currentMins} min · {statusText}</span>
            </div>

            <div className="fs-stat-pill">
              <small>Recent Activity</small>
              {stats.recent.length > 0 ? (
                <>
                  <strong>{stats.recent[0].subject || 'General Study'}</strong>
                  <span>
                    {stats.recent[0].minutes} min ·{' '}
                    {new Date(stats.recent[0].completedAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </>
              ) : (
                <>
                  <strong>No sessions yet</strong>
                  <span>Finish a focus block to log</span>
                </>
              )}
            </div>
          </footer>
        </div>
      </SoapBubbleMaterial>
    </div>
  );
}
