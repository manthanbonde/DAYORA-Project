import { useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'motion/react';
import './tasky-studio.css';

export type TaskyCoreState =
  | 'idle'
  | 'listening'
  | 'thinking'
  | 'loading_model'
  | 'generating'
  | 'completed'
  | 'error';

interface TaskyAnimStore {
  state: TaskyCoreState;
  label: string;
}

const listeners = new Set<(s: TaskyAnimStore) => void>();
let currentStore: TaskyAnimStore = { state: 'idle', label: 'Ready' };
let completedTimer: ReturnType<typeof setTimeout> | null = null;

export function setTaskyAnimState(state: TaskyCoreState, label?: string) {
  if (completedTimer) {
    clearTimeout(completedTimer);
    completedTimer = null;
  }
  const defaultLabels: Record<TaskyCoreState, string> = {
    idle: 'Ready',
    listening: 'Listening…',
    thinking: 'Thinking…',
    loading_model: 'Loading model…',
    generating: 'Generating…',
    completed: 'Done',
    error: 'Connection issue',
  };
  currentStore = {
    state,
    label: label || defaultLabels[state],
  };
  listeners.forEach((fn) => fn(currentStore));

  if (state === 'completed') {
    completedTimer = setTimeout(() => {
      if (currentStore.state === 'completed') {
        setTaskyAnimState('idle');
      }
    }, 1800);
  }
}

export function getTaskyAnimState(): TaskyAnimStore {
  return currentStore;
}

export function useTaskyAnimStore(): TaskyAnimStore {
  const [snap, setSnap] = useState<TaskyAnimStore>(currentStore);
  useEffect(() => {
    setSnap(currentStore);
    listeners.add(setSnap);
    return () => {
      listeners.delete(setSnap);
    };
  }, []);
  return snap;
}

function usePageVisible(): boolean {
  const [visible, setVisible] = useState(() =>
    typeof document === 'undefined' ? true : !document.hidden
  );
  useEffect(() => {
    const onVis = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);
  return visible;
}

const AMBIENT_PARTICLES = [
  { id: 0, x: '12%', y: '18%', size: 2.5, dx: 18, dy: -22, dur: 15, delay: 0 },
  { id: 1, x: '25%', y: '74%', size: 2, dx: -14, dy: -26, dur: 18, delay: 1.2 },
  { id: 2, x: '40%', y: '26%', size: 2.8, dx: 20, dy: 16, dur: 20, delay: 0.6 },
  { id: 3, x: '57%', y: '80%', size: 2, dx: -18, dy: -16, dur: 16, delay: 2.0 },
  { id: 4, x: '73%', y: '21%', size: 2.5, dx: -16, dy: 22, dur: 17, delay: 0.9 },
  { id: 5, x: '87%', y: '63%', size: 2.8, dx: 14, dy: -22, dur: 19, delay: 1.7 },
  { id: 6, x: '17%', y: '47%', size: 1.8, dx: 12, dy: 14, dur: 14, delay: 2.5 },
  { id: 7, x: '66%', y: '44%', size: 2.2, dx: -15, dy: -16, dur: 16, delay: 3.0 },
  { id: 8, x: '90%', y: '32%', size: 2, dx: -16, dy: 18, dur: 21, delay: 0.4 },
  { id: 9, x: '34%', y: '57%', size: 2.2, dx: 15, dy: -14, dur: 17, delay: 2.2 },
];

/**
 * Element 2: Atmospheric Animated Chat Background.
 * Slow-moving radial light fields, gentle flowing light waves, soft glowing points,
 * and low-count GPU particles. Pauses when hidden or reduced-motion is preferred.
 */
export function TaskyAmbientBackground() {
  const { state } = useTaskyAnimStore();
  const visible = usePageVisible();
  const reduced = useReducedMotion();
  const active = visible && !reduced;
  const isEnergized =
    state === 'thinking' ||
    state === 'loading_model' ||
    state === 'generating' ||
    state === 'listening';

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`tasky-ambient-bg ${isEnergized ? 'is-energized' : ''}`}
        aria-hidden="true"
      >
        <motion.div
          className="tasky-ambient-field tasky-ambient-field--cyan"
          animate={
            active
              ? {
                  x: [0, 34, -18, 0],
                  y: [0, -22, 16, 0],
                  scale: isEnergized ? [1, 1.12, 1.04, 1] : [1, 1.05, 0.98, 1],
                  opacity: isEnergized ? [0.22, 0.34, 0.24, 0.22] : [0.13, 0.19, 0.14, 0.13],
                }
              : { opacity: 0.12 }
          }
          transition={{ duration: isEnergized ? 10 : 18, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="tasky-ambient-field tasky-ambient-field--blue"
          animate={
            active
              ? {
                  x: [0, -28, 20, 0],
                  y: [0, 24, -14, 0],
                  scale: isEnergized ? [1, 1.1, 1.02, 1] : [1, 0.97, 1.04, 1],
                  opacity: isEnergized ? [0.18, 0.28, 0.2, 0.18] : [0.11, 0.16, 0.12, 0.11],
                }
              : { opacity: 0.1 }
          }
          transition={{ duration: isEnergized ? 12 : 21, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="tasky-ambient-field tasky-ambient-field--aurora"
          animate={
            active
              ? {
                  x: [-12, 22, -12],
                  y: [8, -16, 8],
                  opacity: isEnergized ? [0.14, 0.24, 0.14] : [0.07, 0.12, 0.07],
                }
              : { opacity: 0.07 }
          }
          transition={{ duration: isEnergized ? 11 : 23, repeat: Infinity, ease: 'easeInOut' }}
        />

        {/* Gentle flowing light waves */}
        <motion.div
          className="tasky-ambient-wave tasky-ambient-wave--1"
          animate={
            active
              ? {
                  x: ['-8%', '8%', '-8%'],
                  y: ['0%', '-4%', '0%'],
                  opacity: isEnergized ? [0.24, 0.4, 0.24] : [0.12, 0.22, 0.12],
                }
              : { opacity: 0.12 }
          }
          transition={{ duration: isEnergized ? 14 : 24, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="tasky-ambient-wave tasky-ambient-wave--2"
          animate={
            active
              ? {
                  x: ['6%', '-6%', '6%'],
                  y: ['0%', '4%', '0%'],
                  opacity: isEnergized ? [0.18, 0.32, 0.18] : [0.09, 0.17, 0.09],
                }
              : { opacity: 0.09 }
          }
          transition={{ duration: isEnergized ? 16 : 28, repeat: Infinity, ease: 'easeInOut' }}
        />

        <div className="tasky-ambient-grid" />
        {active &&
          AMBIENT_PARTICLES.map((p) => (
            <motion.span
              key={p.id}
              className="tasky-ambient-particle"
              style={{
                left: p.x,
                top: p.y,
                width: p.size,
                height: p.size,
              }}
              animate={{
                x: [0, p.dx, -p.dx * 0.5, 0],
                y: [0, p.dy, p.dy * 0.4, 0],
                opacity: isEnergized ? [0.16, 0.65, 0.24, 0.16] : [0.1, 0.44, 0.16, 0.1],
              }}
              transition={{
                duration: isEnergized ? Math.max(8, p.dur * 0.78) : p.dur,
                delay: p.delay,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            />
          ))}
      </div>
    </MotionConfig>
  );
}

interface TaskyAiCoreProps {
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

/**
 * Element 1: Signature Tasky AI Orb.
 * 3D glass central core, translucent rotating rings, orbiting light particles,
 * and real state choreography (idle, thinking, loading_model, generating, completed, error, listening).
 */
export function TaskyAiCore({ size = 'lg', showLabel = false }: TaskyAiCoreProps) {
  const { state, label } = useTaskyAnimStore();
  const visible = usePageVisible();
  const reduced = useReducedMotion();
  const animateAllowed = visible && !reduced;

  const isThinking = state === 'thinking' || state === 'loading_model';
  const isGenerating = state === 'generating';
  const isListening = state === 'listening';
  const isBusy = isThinking || isGenerating;
  const isError = state === 'error';
  const isCompleted = state === 'completed';

  const coreAnimate = !animateAllowed
    ? { scale: 1, y: 0 }
    : isThinking
      ? { scale: [1, 1.09, 0.97, 1], y: [0, -2, 0] }
      : isGenerating
        ? { scale: [1, 1.05, 1.01, 1.06, 1], y: 0 }
        : isListening
          ? { scale: [1, 1.07, 0.99, 1.05, 1], y: 0 }
          : isCompleted
            ? { scale: [1.1, 1], y: 0 }
            : isError
              ? { scale: 0.97, y: 0 }
              : { scale: [1, 1.028, 1], y: [0, -4, 0] };

  const coreTransition =
    isCompleted || isError
      ? { duration: 0.48, ease: [0.22, 1, 0.36, 1] as const }
      : {
          duration: isGenerating ? 1.3 : isListening ? 1.15 : isThinking ? 1.85 : 4.8,
          repeat: Infinity,
          ease: 'easeInOut' as const,
        };

  return (
    <MotionConfig reducedMotion="user">
      <div className={`tasky-core tasky-core--${size} is-${state}`}>
        <div className="tasky-core-stage" aria-hidden="true">
          {/* Volumetric outer glow */}
          <motion.span
            className="tasky-core-aura"
            animate={
              animateAllowed
                ? {
                    scale: isBusy || isListening ? [0.96, 1.2, 0.96] : [0.96, 1.06, 0.96],
                    opacity: isError
                      ? 0.42
                      : isThinking
                        ? [0.65, 0.95, 0.65]
                        : isBusy || isListening
                          ? [0.52, 0.86, 0.52]
                          : [0.34, 0.54, 0.34],
                  }
                : { opacity: 0.35 }
            }
            transition={{
              duration: isBusy || isListening ? 2.1 : 4.8,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />

          {/* Outer 3D gyroscope ring */}
          <motion.span
            className="tasky-core-ring tasky-core-ring--outer"
            animate={
              animateAllowed
                ? {
                    rotateZ: isThinking ? 360 : isGenerating ? 360 : 180,
                    rotateX: isThinking ? [56, 68, 56] : [64, 68, 64],
                    rotateY: isThinking ? [-20, 20, -20] : [-12, 12, -12],
                    scale: isBusy ? [1, 1.06, 1] : [1, 1.02, 1],
                    opacity: isError ? 0.45 : isBusy || isListening ? 0.92 : 0.48,
                  }
                : { opacity: 0.35 }
            }
            transition={{
              rotateZ: { duration: isThinking ? 2.8 : isGenerating ? 4.2 : 18, repeat: Infinity, ease: 'linear' },
              rotateX: { duration: isThinking ? 3.4 : 9, repeat: Infinity, ease: 'easeInOut' },
              rotateY: { duration: isThinking ? 4.0 : 11, repeat: Infinity, ease: 'easeInOut' },
              scale: { duration: isBusy ? 2.0 : 4.5, repeat: Infinity, ease: 'easeInOut' },
              opacity: { duration: 0.35 },
            }}
          />

          {/* Mid counter-rotating 3D ring */}
          {size !== 'sm' && (
            <motion.span
              className="tasky-core-ring tasky-core-ring--mid"
              animate={
                animateAllowed
                  ? {
                      rotateZ: isThinking ? -360 : -180,
                      rotateX: [62, 52, 62],
                      rotateY: [28, -22, 28],
                      opacity: isError ? 0.32 : isBusy || isListening ? 0.8 : 0.38,
                    }
                  : { opacity: 0.25 }
              }
              transition={{
                rotateZ: { duration: isThinking ? 2.3 : isGenerating ? 3.5 : 14, repeat: Infinity, ease: 'linear' },
                rotateX: { duration: 6, repeat: Infinity, ease: 'easeInOut' },
                rotateY: { duration: 7.5, repeat: Infinity, ease: 'easeInOut' },
                opacity: { duration: 0.35 },
              }}
            />
          )}

          {/* Inner orbital ring */}
          <motion.span
            className="tasky-core-ring tasky-core-ring--inner"
            animate={
              animateAllowed
                ? {
                    rotate: isBusy || isListening ? -360 : -180,
                    opacity: isError ? 0.3 : isBusy || isListening ? 0.8 : 0.34,
                  }
                : { opacity: 0.25 }
            }
            transition={{
              rotate: { duration: isThinking ? 2.0 : isGenerating ? 2.9 : 12, repeat: Infinity, ease: 'linear' },
              opacity: { duration: 0.35 },
            }}
          />

          {/* Acoustic listening pulse ring — active ONLY when mic is listening */}
          <AnimatePresence>
            {isListening && animateAllowed && (
              <motion.span
                key="listen-wave-ring"
                className="tasky-core-listen-ring"
                initial={{ scale: 0.85, opacity: 0.75 }}
                animate={{ scale: [0.9, 1.48], opacity: [0.7, 0] }}
                exit={{ opacity: 0 }}
                transition={{ duration: 1.3, repeat: Infinity, ease: 'easeOut' }}
              />
            )}
          </AnimatePresence>

          {/* Completion settle pulse */}
          <AnimatePresence>
            {isCompleted && animateAllowed && (
              <motion.span
                key="complete-pulse"
                className="tasky-core-complete-ring"
                initial={{ scale: 0.85, opacity: 0.75 }}
                animate={{ scale: 1.58, opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.85, ease: 'easeOut' }}
              />
            )}
          </AnimatePresence>

          {/* Orbiting light particles */}
          {animateAllowed && !isError && size !== 'sm' && (
            <motion.span
              className="tasky-core-orbit-dots"
              animate={{ rotate: 360 }}
              transition={{ duration: isThinking ? 2.4 : isGenerating ? 3.2 : 10, repeat: Infinity, ease: 'linear' }}
            >
              <i className="tasky-core-dot tasky-core-dot--a" />
              <i className="tasky-core-dot tasky-core-dot--b" />
              <i className="tasky-core-dot tasky-core-dot--c" />
              <i className="tasky-core-dot tasky-core-dot--d" />
            </motion.span>
          )}

          {/* 3D Glass Core Sphere */}
          <motion.div
            className="tasky-core-sphere"
            animate={coreAnimate}
            transition={coreTransition}
          >
            {animateAllowed && !isError && (
              <motion.span
                className="tasky-core-plasma"
                animate={{ rotate: 360 }}
                transition={{
                  duration: isThinking ? 3.2 : isGenerating ? 3.8 : 9,
                  repeat: Infinity,
                  ease: 'linear',
                }}
              />
            )}
            {/* Brighter core layer for thinking / generating */}
            <motion.span
              className="tasky-core-bright"
              animate={{
                opacity: isThinking ? [0.45, 0.85, 0.45] : isGenerating ? [0.35, 0.65, 0.35] : 0.12,
              }}
              transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
            />
            {/* Continuous flowing sweep while generating */}
            {isGenerating && animateAllowed && (
              <motion.span
                className="tasky-core-sweep"
                animate={{ x: ['-120%', '130%'] }}
                transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
              />
            )}
            {/* Subtle 3D glass dome reflection */}
            <span className="tasky-core-glass-dome" aria-hidden="true" />
            {(isGenerating || isListening) && animateAllowed ? (
              <span className={`tasky-core-wave ${isListening ? 'is-listening' : ''}`} aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
              </span>
            ) : (
              <span className="tasky-core-glyph">{isError ? '!' : '✦'}</span>
            )}
          </motion.div>
        </div>

        {showLabel && (
          <AnimatePresence mode="wait">
            <motion.span
              key={state + ':' + label}
              className="tasky-core-label"
              initial={{ opacity: 0, y: 3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -3 }}
              transition={{ duration: 0.18 }}
            >
              {label}
            </motion.span>
          </AnimatePresence>
        )}
      </div>
    </MotionConfig>
  );
}

/**
 * Animated thinking indicator rendered inside the conversation thread
 * strictly while the assistant is processing prior to the first token.
 */
export function TaskyThinkingBar() {
  const { state, label } = useTaskyAnimStore();
  const sub =
    state === 'loading_model'
      ? 'Warming up local model…'
      : label === 'Thinking…'
        ? 'Preparing thoughtful response…'
        : 'Gathering context…';

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        className={`tasky-thinking-bar is-${state}`}
        initial={{ opacity: 0, y: 8, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -4 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      >
        <TaskyAiCore size="md" showLabel />
        <span className="tasky-thinking-sub">{sub}</span>
      </motion.div>
    </MotionConfig>
  );
}
