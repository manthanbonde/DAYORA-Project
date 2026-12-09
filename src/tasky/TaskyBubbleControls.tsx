import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  SoapBubbleButton,
  SoapBubbleIconButton,
  SoapBubbleMaterial,
  type SoapBubbleMaterialProps,
} from '../components/soap-bubble';
import { BUBBLE_DARK_MATERIAL, BUBBLE_LIGHT_MATERIAL } from '../lib/bubble-presets';
import { useTaskyAnimStore } from './TaskyAnimations';

function useIsDark(): boolean {
  const [isDark, setIsDark] = useState(() =>
    typeof document === 'undefined' ? true : document.body.classList.contains('dark')
  );
  useEffect(() => {
    const sync = () => setIsDark(document.body.classList.contains('dark'));
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, []);
  return isDark;
}

function getSubtleMaterial(isDark: boolean): SoapBubbleMaterialProps {
  const base = isDark ? BUBBLE_DARK_MATERIAL : BUBBLE_LIGHT_MATERIAL;
  return {
    ...base,
    iridescence: isDark ? 1.15 : 0.42,
    oilOpacity: 0.72,
    oilCoverage: 0.65,
    reflectivity: 1.05,
    refraction: 0.11,
    bevel: 12,
  };
}

function getStrongMaterial(isDark: boolean): SoapBubbleMaterialProps {
  const base = isDark ? BUBBLE_DARK_MATERIAL : BUBBLE_LIGHT_MATERIAL;
  return {
    ...base,
    iridescence: isDark ? 2.1 : 0.7,
    oilOpacity: 1,
    oilCoverage: 0.95,
    reflectivity: 1.35,
    refraction: 0.16,
    dispersion: 1.1,
    bevel: 14,
  };
}

export function TaskyNewChatBubble() {
  const isDark = useIsDark();
  const mat = getStrongMaterial(isDark);
  return (
    <div className="tasky-bubble-host tasky-bubble-host--full" data-theme={isDark ? 'dark' : 'light'}>
      <SoapBubbleMaterial {...mat}>
        <SoapBubbleButton
          className="tasky-bubble-btn tasky-bubble-btn--newchat"
          radius={14}
          style={{
            width: '100%',
            minHeight: '38px',
            fontSize: 12.5,
            fontWeight: 600,
            color: isDark ? '#F1F6FC' : '#0E2438',
          }}
          onClick={() => (window as unknown as { auraNewConversation?: () => void }).auraNewConversation?.()}
        >
          ＋ New chat
        </SoapBubbleButton>
      </SoapBubbleMaterial>
    </div>
  );
}

export function TaskyHeaderActionsBubble() {
  const isDark = useIsDark();
  const reduced = useReducedMotion();
  const mat = getSubtleMaterial(isDark);
  const w = window as unknown as {
    copyAuraConversation?: () => void;
    openAuraPreferences?: () => void;
    go?: (p: string) => void;
    auraNewConversation?: () => void;
  };
  const btnStyle = {
    fontSize: 11.5,
    minHeight: '32px',
    padding: '0 12px',
    color: isDark ? '#F1F6FC' : '#102436',
  };

  return (
    <motion.div
      className="tasky-bubble-row"
      data-theme={isDark ? 'dark' : 'light'}
      initial={reduced ? false : { opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
    >
      <SoapBubbleMaterial {...mat}>
        <SoapBubbleButton
          className="tasky-bubble-btn"
          style={btnStyle}
          onClick={() => w.copyAuraConversation?.()}
        >
          Copy chat
        </SoapBubbleButton>
        <SoapBubbleButton
          className="tasky-bubble-btn"
          style={btnStyle}
          onClick={() => w.openAuraPreferences?.()}
        >
          Preferences
        </SoapBubbleButton>
        <SoapBubbleButton
          className="tasky-bubble-btn"
          style={btnStyle}
          onClick={() => w.go?.('Dashboard')}
          title="Close Tasky"
          aria-label="Close Tasky"
        >
          Close
        </SoapBubbleButton>
        <SoapBubbleButton
          className="tasky-bubble-btn tasky-bubble-btn--accent"
          style={btnStyle}
          onClick={() => w.auraNewConversation?.()}
        >
          ＋ New chat
        </SoapBubbleButton>
      </SoapBubbleMaterial>
    </motion.div>
  );
}

export function TaskyComposerAttachBubble({ inputId }: { inputId: string }) {
  const isDark = useIsDark();
  const reduced = useReducedMotion();
  const mat = getSubtleMaterial(isDark);
  return (
    <motion.div
      className="tasky-bubble-host"
      data-theme={isDark ? 'dark' : 'light'}
      whileHover={reduced ? undefined : { scale: 1.08, y: -1, rotate: -6 }}
      whileTap={reduced ? undefined : { scale: 0.9, rotate: 6 }}
      transition={{ type: 'spring', stiffness: 460, damping: 24 }}
    >
      <SoapBubbleMaterial {...mat}>
        <SoapBubbleIconButton
          className="tasky-bubble-icon tasky-bubble-icon--attach"
          aria-label="Attach files"
          title="Attach images, PDF, Word, Excel, PowerPoint or code files"
          style={{
            width: 34,
            height: 34,
            color: isDark ? '#A9BBD0' : '#35506B',
          }}
          onClick={() => {
            const el = document.getElementById(inputId) as HTMLInputElement | null;
            el?.click();
          }}
        >
          <svg
            viewBox="0 0 24 24"
            width="15"
            height="15"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
          </svg>
        </SoapBubbleIconButton>
      </SoapBubbleMaterial>
    </motion.div>
  );
}

export function TaskyComposerSendBubble({ prefix }: { prefix: string }) {
  const isDark = useIsDark();
  const reduced = useReducedMotion();
  const { state } = useTaskyAnimStore();
  const isPending = state === 'thinking' || state === 'loading_model' || state === 'generating';
  const mat = getStrongMaterial(isDark);
  const w = window as unknown as {
    stopAuraGeneration?: () => void;
    sendAuraChat?: (text?: string, prefix?: string) => void;
  };

  return (
    <motion.div
      className="tasky-bubble-host"
      data-theme={isDark ? 'dark' : 'light'}
      whileHover={reduced ? undefined : { scale: 1.09, y: -1.5 }}
      whileTap={reduced ? undefined : { scale: 0.88, y: 1 }}
      transition={{ type: 'spring', stiffness: 480, damping: 22 }}
    >
      <SoapBubbleMaterial {...mat}>
        <SoapBubbleIconButton
          className={`tasky-bubble-icon tasky-bubble-icon--send ${isPending ? 'is-stop' : ''}`}
          aria-label={isPending ? 'Stop generating' : 'Send message'}
          title={isPending ? 'Stop generating' : 'Send message (Enter)'}
          style={{
            width: 36,
            height: 36,
            color: isDark ? '#F1F6FC' : '#082032',
          }}
          onClick={() => {
            if (isPending) w.stopAuraGeneration?.();
            else w.sendAuraChat?.(undefined, prefix);
          }}
        >
          <motion.span
            className="tasky-send-glyph"
            aria-hidden="true"
            animate={
              reduced
                ? undefined
                : isPending
                  ? { scale: [1, 1.08, 1] }
                  : { scale: 1, y: 0 }
            }
            transition={
              isPending && !reduced
                ? { duration: 1.4, repeat: Infinity, ease: 'easeInOut' }
                : { duration: 0.2 }
            }
          >
            {isPending ? (
              <svg viewBox="0 0 16 16" width="12" height="12" fill="currentColor">
                <rect x="3" y="3" width="10" height="10" rx="2.2" />
              </svg>
            ) : (
              <svg
                viewBox="0 0 24 24"
                width="16"
                height="16"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 19V5" />
                <path d="M6 11l6-6 6 6" />
              </svg>
            )}
          </motion.span>
        </SoapBubbleIconButton>
      </SoapBubbleMaterial>
    </motion.div>
  );
}

export function TaskyDockActionsBubble() {
  const isDark = useIsDark();
  const reduced = useReducedMotion();
  const mat = getSubtleMaterial(isDark);
  const w = window as unknown as {
    auraNewConversation?: () => void;
    expandAuraDock?: () => void;
    closeAuraDock?: () => void;
  };
  const iconStyle = {
    width: 30,
    height: 30,
    color: isDark ? '#E8F2FC' : '#102436',
  };

  return (
    <div className="tasky-bubble-row tasky-bubble-row--dock" data-theme={isDark ? 'dark' : 'light'}>
      <SoapBubbleMaterial {...mat}>
        <motion.div
          whileHover={reduced ? undefined : { scale: 1.07, y: -1 }}
          whileTap={reduced ? undefined : { scale: 0.92 }}
          transition={{ type: 'spring', stiffness: 440, damping: 26 }}
        >
          <SoapBubbleButton
            className="tasky-bubble-btn tasky-dock-new-pill"
            aria-label="New chat"
            title="New chat"
            style={{
              height: 30,
              minHeight: 30,
              padding: '0 10px',
              fontSize: 11,
              fontWeight: 600,
              color: isDark ? '#F1F6FC' : '#102436',
            }}
            onClick={() => w.auraNewConversation?.()}
          >
            ＋ New
          </SoapBubbleButton>
        </motion.div>
        <motion.div
          whileHover={reduced ? undefined : { scale: 1.08, y: -1 }}
          whileTap={reduced ? undefined : { scale: 0.92 }}
          transition={{ type: 'spring', stiffness: 440, damping: 26 }}
        >
          <SoapBubbleIconButton
            className="tasky-bubble-icon tasky-dock-icon-btn"
            aria-label="Expand Tasky workspace"
            title="Expand to full workspace"
            style={iconStyle}
            onClick={() => w.expandAuraDock?.()}
          >
            <svg
              viewBox="0 0 24 24"
              width="14"
              height="14"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M15 3h6v6" />
              <path d="M9 21H3v-6" />
              <path d="M21 3l-7 7" />
              <path d="M3 21l7-7" />
            </svg>
          </SoapBubbleIconButton>
        </motion.div>
        <motion.div
          whileHover={reduced ? undefined : { scale: 1.08, y: -1 }}
          whileTap={reduced ? undefined : { scale: 0.92 }}
          transition={{ type: 'spring', stiffness: 440, damping: 26 }}
        >
          <SoapBubbleIconButton
            className="tasky-bubble-icon tasky-dock-icon-btn"
            aria-label="Close Tasky"
            title="Close Tasky"
            style={iconStyle}
            onClick={() => w.closeAuraDock?.()}
          >
            <svg
              viewBox="0 0 24 24"
              width="14"
              height="14"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M18 6L6 18" />
              <path d="M6 6l12 12" />
            </svg>
          </SoapBubbleIconButton>
        </motion.div>
      </SoapBubbleMaterial>
    </div>
  );
}
