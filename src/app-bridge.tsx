import { Component, Suspense, lazy, useEffect, useState, type ErrorInfo, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import './styles/assignments-bubble.css';
import './styles/subjects-bubble.css';
import { SoapBubbleButton, SoapBubbleMaterial, SoapBubbleToggle } from './components/soap-bubble';
import { focusStore } from './focus/focus-store';
import type { TaskyCoreState } from './tasky/TaskyAnimations';
import { BUBBLE_DARK_MATERIAL, BUBBLE_LIGHT_MATERIAL } from './lib/bubble-presets';
import { REQUIRE_EMAIL_VERIFICATION, getActiveSession, getSupabase, onSupabaseAuthChange } from './lib/supabase';

const LazyFocusStudio = lazy(() =>
  import('./focus/FocusStudio').then((m) => ({ default: m.FocusStudio })),
);

let taskyModulesPromise: Promise<{
  anim: typeof import('./tasky/TaskyAnimations');
  bubbles: typeof import('./tasky/TaskyBubbleControls');
  sidebar: typeof import('./tasky/TaskySidebar');
}> | null = null;

function loadTaskyModules() {
  if (!taskyModulesPromise) {
    taskyModulesPromise = Promise.all([
      import('./tasky/tasky-markdown'),
      import('./tasky/TaskyAnimations'),
      import('./tasky/TaskyBubbleControls'),
      import('./tasky/TaskySidebar'),
    ]).then(([, anim, bubbles, sidebar]) => {
      window.setTaskyAnimState = anim.setTaskyAnimState;
      window.notifyTaskySidebarChange = sidebar.notifyTaskySidebarChange;
      if (document.querySelector('.aura-message.aura-ai')) {
        window.renderPage?.();
      }
      return { anim, bubbles, sidebar };
    });
  }
  return taskyModulesPromise;
}

class FocusStudioErrorBoundary extends Component<
  { children: ReactNode },
  { error: Error | null }
> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[DAYORA Focus Studio] Render failure:', error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div
          role="alert"
          style={{
            padding: 28,
            borderRadius: 16,
            border: '1px solid var(--line, #293D53)',
            background: 'var(--panel, #142338)',
            color: 'var(--ink, #F1F7FC)',
          }}
        >
          <h2 style={{ margin: '0 0 8px' }}>Focus Studio encountered an error</h2>
          <p style={{ margin: '0 0 14px', color: 'var(--sub, #B4C4D5)' }}>
            {this.state.error.message || 'Unable to render Focus Studio.'}
          </p>
          <button
            type="button"
            className="primary"
            onClick={() => this.setState({ error: null })}
          >
            Reload Focus Studio
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

declare global {
  interface Window {
    dayoraAuthUser?: {
      id: string;
      email: string;
      fullName: string;
    } | null;
    dayoraSignOut?: () => Promise<void>;
    syncDayoraAuthProfile?: (name: string, email: string) => void;
    toggleDark?: (v: boolean) => void;
    openEditor?: (id?: string | null) => void;
    syncProfileUI?: () => void;
    go?: (page: string) => void;
    renderPage?: () => void;
    mountDayoraFocusStudio?: (host: HTMLElement | null) => void;
    unmountDayoraFocusStudio?: () => void;
    mountDayoraTaskyVisuals?: () => void;
    unmountDayoraTaskyVisuals?: () => void;
    mountDayoraTaskyDockVisuals?: (prefix: string) => void;
    unmountDayoraTaskyDockVisuals?: () => void;
    setTaskyAnimState?: (state: TaskyCoreState, label?: string) => void;
    notifyTaskySidebarChange?: () => void;
    extractTaskyPdfClient?: (
      file: File,
      onStage?: (stage: { status: 'processing' | 'extracting' | 'ocr'; progress: number; label: string }) => void,
    ) => Promise<{
      extractedText: string;
      pageImages: string[];
      meta: {
        pageCount: number;
        processedPages: number;
        textPages: number[];
        ocrPages: number[];
        unreadablePages: number[];
        clientExtracted: boolean;
      };
    }>;
  }
}

function WorkspaceBubbleToolbar() {
  const [isDark, setIsDark] = useState(() => document.body.classList.contains('dark'));
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    const sync = () => {
      const darkNow = document.body.classList.contains('dark');
      setIsDark(darkNow);
      document.documentElement.setAttribute('data-theme', darkNow ? 'dark' : 'light');
    };
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, []);

  const material = isDark ? BUBBLE_DARK_MATERIAL : BUBBLE_LIGHT_MATERIAL;

  return (
    <div data-theme={isDark ? 'dark' : 'light'} style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      <SoapBubbleMaterial {...material}>
        <SoapBubbleButton
          className="dayora-app-bubble-btn"
          style={{
            fontSize: 12,
            minHeight: '2.4em',
            padding: '0 1em',
            color: isDark ? '#F1F7FC' : '#172B3A',
          }}
          onClick={() => window.openEditor?.()}
        >
          + New
        </SoapBubbleButton>
        <div
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
        >
          <SoapBubbleToggle
            checked={isDark}
            onCheckedChange={(v) => window.toggleDark?.(v)}
            color={isDark ? '#35B8C8' : '#287FA3'}
            scale={0.78}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          />
        </div>
        <SoapBubbleButton
          className="dayora-app-bubble-btn"
          disabled={signingOut}
          style={{
            fontSize: 12,
            minHeight: '2.4em',
            padding: '0 0.95em',
            color: isDark ? '#F1F7FC' : '#172B3A',
          }}
          onClick={async () => {
            setSigningOut(true);
            await window.dayoraSignOut?.();
          }}
        >
          {signingOut ? 'Signing out…' : 'Sign Out'}
        </SoapBubbleButton>
      </SoapBubbleMaterial>
    </div>
  );
}

function redirectToLanding() {
  window.location.replace('/');
}

function applyAuthUser(user: { id: string; email?: string; user_metadata?: Record<string, unknown> } | null) {
  if (!user) {
    window.dayoraAuthUser = null;
    return;
  }
  const metaName = typeof user.user_metadata?.full_name === 'string' ? user.user_metadata.full_name.trim() : '';
  const fallbackName = (user.email || 'Student').split('@')[0];
  window.dayoraAuthUser = {
    id: user.id,
    email: user.email || '',
    fullName: metaName || fallbackName,
  };
  try {
    const raw = localStorage.getItem('taskflow.profile');
    const existing = raw ? JSON.parse(raw) : {};
    if (!existing?.name && window.dayoraAuthUser.fullName) {
      localStorage.setItem(
        'taskflow.profile',
        JSON.stringify({ ...existing, name: window.dayoraAuthUser.fullName }),
      );
    }
  } catch {}
  window.syncDayoraAuthProfile?.(window.dayoraAuthUser.fullName, window.dayoraAuthUser.email);
  window.syncProfileUI?.();
}

let focusStudioRoot: Root | null = null;
let focusStudioHost: HTMLElement | null = null;
let focusSubInstalled = false;

function installFocusStudioMount(): void {
  window.mountDayoraFocusStudio = (host: HTMLElement | null) => {
    if (!host) return;
    if (focusStudioRoot && focusStudioHost !== host) {
      focusStudioRoot.unmount();
      focusStudioRoot = null;
    }
    if (!focusStudioRoot) {
      focusStudioHost = host;
      focusStudioRoot = createRoot(host);
    }
    focusStore.syncExternalData();
    focusStudioRoot.render(
      <FocusStudioErrorBoundary>
        <Suspense fallback={<div style={{ padding: 28, color: 'var(--sub, #B4C4D5)' }}>Loading Focus Studio…</div>}>
          <LazyFocusStudio />
        </Suspense>
      </FocusStudioErrorBoundary>,
    );
  };

  window.unmountDayoraFocusStudio = () => {
    if (focusStudioRoot) {
      focusStudioRoot.unmount();
      focusStudioRoot = null;
      focusStudioHost = null;
    }
  };

  if (!focusSubInstalled) {
    focusSubInstalled = true;
    focusStore.subscribe(() => {
      const dt = document.getElementById('dashboardPomoTime');
      const dr = document.getElementById('dashboardPomoRing');
      const ds = document.getElementById('dashboardPomoState');
      if (!dt && !dr && !ds) return;
      const snap = focusStore.getSnapshot();
      const total = snap.timerPhase === 'focus' ? snap.focusDurationSec : snap.relaxDurationSec;
      const pct = Math.round(((total - snap.remainingSec) / Math.max(1, total)) * 100);
      const mm = String(Math.floor(snap.remainingSec / 60)).padStart(2, '0');
      const ss = String(snap.remainingSec % 60).padStart(2, '0');
      if (dt) dt.textContent = `${mm}:${ss}`;
      if (dr) dr.style.setProperty('--pomo-pct', `${pct}%`);
      if (ds) {
        ds.textContent =
          snap.status === 'running'
            ? snap.timerPhase === 'relax'
              ? 'RELAXING'
              : 'FOCUSING'
            : snap.status === 'paused'
              ? 'PAUSED'
              : snap.status === 'complete'
                ? 'COMPLETE'
                : 'READY';
      }
    });
  }

  window.dispatchEvent(new Event('dayora:focus-ready'));
  const existingHost = document.getElementById('dayoraFocusStudioMount');
  if (existingHost) {
    window.mountDayoraFocusStudio(existingHost);
  }
}

installFocusStudioMount();

async function bootAuthGuard() {
  installFocusStudioMount();
  let explicitSignOut = false;

  window.dayoraSignOut = async () => {
    explicitSignOut = true;
    try {
      focusStore.stopAudio();
      focusStore.pause();
      window.unmountDayoraFocusStudio?.();
    } catch {}
    try {
      const supabase = await getSupabase();
      await supabase.auth.signOut();
    } catch {}
    sessionStorage.removeItem('dayora.ephemeral');
    window.location.replace('/signin');
  };

  try {
    const params = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const oauthErr =
      params.get('error_description') ||
      hashParams.get('error_description') ||
      params.get('error') ||
      hashParams.get('error');
    if (oauthErr) {
      document.documentElement.classList.remove('dayora-auth-optimistic');
      window.location.replace('/signin?error_description=' + encodeURIComponent(oauthErr));
      return;
    }

    const session = await getActiveSession();
    if (!session) {
      document.documentElement.classList.remove('dayora-auth-optimistic');
      redirectToLanding();
      return;
    }
    if (params.has('code') || hashParams.has('access_token')) {
      window.history.replaceState({}, '', '/app');
    }

    if (REQUIRE_EMAIL_VERIFICATION && !session.user?.email_confirmed_at) {
      document.documentElement.classList.remove('dayora-auth-optimistic');
      const sb = await getSupabase();
      await sb.auth.signOut().catch(() => {});
      window.location.replace('/signin?unverified=1');
      return;
    }

    // Unlock the workspace immediately from the verified local session,
    // while re-validating with Supabase in the background (never blocking startup).
    applyAuthUser(session.user);
    let playLoginFade = false;
    try {
      playLoginFade = sessionStorage.getItem('dayora.loginFade') === '1';
      sessionStorage.removeItem('dayora.loginFade');
      sessionStorage.removeItem('dayora.cosmicWelcome');
    } catch {}

    const shellEl = document.querySelector<HTMLElement>('.shell');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (playLoginFade && shellEl && !reducedMotion) {
      shellEl.style.opacity = '0';
      shellEl.style.transform = 'scale(0.99)';
      shellEl.style.transition = 'opacity 0.32s cubic-bezier(0.22, 1, 0.36, 1), transform 0.32s cubic-bezier(0.22, 1, 0.36, 1)';
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          shellEl.style.opacity = '1';
          shellEl.style.transform = 'scale(1)';
          window.setTimeout(() => {
            shellEl.style.transition = '';
            shellEl.style.transform = '';
            shellEl.style.opacity = '';
          }, 360);
        });
      });
    }

    document.documentElement.classList.add('dayora-auth-verified');
    document.getElementById('dayoraAuthGate')?.remove();

    const mount = document.getElementById('dayoraBubbleMount');
    if (mount) {
      document.getElementById('themeToggle')?.classList.add('dayora-hidden-legacy-toggle');
      createRoot(mount).render(<WorkspaceBubbleToolbar />);
    }

    const focusHost = document.getElementById('dayoraFocusStudioMount');
    if (focusHost) {
      window.mountDayoraFocusStudio?.(focusHost);
    }
    if (document.getElementById('dashboardPomoTime')) {
      window.renderPage?.();
    }

    void onSupabaseAuthChange((event, nextSession) => {
      if (explicitSignOut) return;
      if (event === 'SIGNED_OUT' || !nextSession) {
        redirectToLanding();
      } else {
        applyAuthUser(nextSession.user);
      }
    });

    // Non-blocking background token verification with Supabase
    void (async () => {
      try {
        const supabase = await getSupabase();
        const { data: userData, error: userErr } = await supabase.auth.getUser();
        const verifiedUser = userData?.user;
        const msg = String(userErr?.message || '').toLowerCase();
        const isAuthInvalid =
          Boolean(userErr) &&
          (userErr?.status === 401 || userErr?.status === 403 || msg.includes('jwt') || msg.includes('expired') || msg.includes('invalid'));
        if (isAuthInvalid || (!userErr && !verifiedUser)) {
          document.documentElement.classList.remove('dayora-auth-optimistic', 'dayora-auth-verified');
          await supabase.auth.signOut().catch(() => {});
          redirectToLanding();
          return;
        }
        if (verifiedUser) {
          applyAuthUser(verifiedUser);
        }
      } catch {}
    })();
  } catch {
    redirectToLanding();
  }
}

const taskyRoots = new Map<string, { root: Root; host: HTMLElement }>();

function syncTaskyIsland(id: string, node: ReactNode) {
  const host = document.getElementById(id);
  const prev = taskyRoots.get(id);
  if (!host) {
    if (prev) {
      prev.root.unmount();
      taskyRoots.delete(id);
    }
    return;
  }
  if (prev && prev.host === host) {
    prev.root.render(node);
    return;
  }
  if (prev) {
    prev.root.unmount();
  }
  const root = createRoot(host);
  root.render(node);
  taskyRoots.set(id, { root, host });
}

window.setTaskyAnimState = (state: TaskyCoreState, label?: string) => {
  void loadTaskyModules().then(({ anim }) => anim.setTaskyAnimState(state, label));
};
window.notifyTaskySidebarChange = () => {
  void loadTaskyModules().then(({ sidebar }) => sidebar.notifyTaskySidebarChange());
};
window.extractTaskyPdfClient = async (file, onStage) => {
  const mod = await import('./tasky/tasky-pdf-client');
  return mod.extractPdfClient(file, onStage);
};

window.mountDayoraTaskyVisuals = () => {
  void loadTaskyModules().then(({ anim, bubbles, sidebar }) => {
    const { TaskyAmbientBackground, TaskyAiCore, TaskyThinkingBar } = anim;
    const { TaskyHeaderActionsBubble, TaskyComposerAttachBubble, TaskyComposerSendBubble } = bubbles;
    const { TaskySidebarPanel } = sidebar;
    syncTaskyIsland('taskyAmbientMount', <TaskyAmbientBackground />);
    syncTaskyIsland('taskyWelcomeCoreMount', <TaskyAiCore size="lg" />);
    syncTaskyIsland('taskyHeaderCoreMount', <TaskyAiCore size="sm" />);
    syncTaskyIsland('taskySidebarCoreMount', <TaskyAiCore size="sm" />);
    syncTaskyIsland('taskyThinkingMount', <TaskyThinkingBar />);
    syncTaskyIsland('taskySidebarMount', <TaskySidebarPanel />);
    syncTaskyIsland('taskyHeaderActionsMount', <TaskyHeaderActionsBubble />);
    syncTaskyIsland('auraAttachBubbleMount', <TaskyComposerAttachBubble inputId="auraFileInput" />);
    syncTaskyIsland('auraSendBubbleMount', <TaskyComposerSendBubble prefix="aura" />);
  });
};

window.mountDayoraTaskyDockVisuals = (prefix: string) => {
  void loadTaskyModules().then(({ anim, bubbles }) => {
    const { TaskyAmbientBackground, TaskyAiCore, TaskyThinkingBar } = anim;
    const { TaskyDockActionsBubble, TaskyComposerAttachBubble, TaskyComposerSendBubble } = bubbles;
    syncTaskyIsland('taskyDockAmbientMount', <TaskyAmbientBackground />);
    syncTaskyIsland('taskyDockCoreMount', <TaskyAiCore size="sm" />);
    syncTaskyIsland('taskyDockWelcomeCoreMount', <TaskyAiCore size="lg" />);
    syncTaskyIsland('taskyDockThinkingMount', <TaskyThinkingBar />);
    syncTaskyIsland('taskyDockActionsMount', <TaskyDockActionsBubble />);
    syncTaskyIsland(`${prefix}AttachBubbleMount`, <TaskyComposerAttachBubble inputId={`${prefix}FileInput`} />);
    syncTaskyIsland(`${prefix}SendBubbleMount`, <TaskyComposerSendBubble prefix={prefix} />);
  });
};

window.unmountDayoraTaskyDockVisuals = () => {
  for (const id of [
    'taskyDockAmbientMount',
    'taskyDockCoreMount',
    'taskyDockWelcomeCoreMount',
    'taskyDockThinkingMount',
    'taskyDockActionsMount',
    'auraMiniAttachBubbleMount',
    'auraMiniSendBubbleMount',
    'auraFullAttachBubbleMount',
    'auraFullSendBubbleMount',
  ]) {
    const prev = taskyRoots.get(id);
    if (prev) {
      prev.root.unmount();
      taskyRoots.delete(id);
    }
  }
};

window.unmountDayoraTaskyVisuals = () => {
  for (const [, entry] of taskyRoots) {
    entry.root.unmount();
  }
  taskyRoots.clear();
};

window.dispatchEvent(new CustomEvent('dayora:tasky-ready'));

void bootAuthGuard();
