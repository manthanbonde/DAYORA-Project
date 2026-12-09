import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { SoapBubbleMaterial } from './components/soap-bubble';
import { BUBBLE_DARK_MATERIAL } from './lib/bubble-presets';
import { navigate, useLocationPath } from './lib/router';
import { REQUIRE_EMAIL_VERIFICATION, getActiveSession, onSupabaseAuthChange } from './lib/supabase';
import { AuthPages } from './pages/AuthPages';
import { LandingPage } from './pages/LandingPage';
import { LegalPage } from './pages/LegalPages';

export function App() {
  const path = useLocationPath();
  const [hasSession, setHasSession] = useState(false);
  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', 'dark');
    document.body.classList.remove('dark');
  }, []);

  useEffect(() => {
    let mounted = true;
    getActiveSession()
      .then((session) => {
        if (!mounted) return;
        const params = new URLSearchParams(window.location.search);
        const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
        const isAuthCallback =
          params.get('reset') === '1' ||
          (REQUIRE_EMAIL_VERIFICATION &&
            (params.get('verified') === '1' || params.has('code') || hashParams.get('type') === 'signup'));
        const signedIn = REQUIRE_EMAIL_VERIFICATION
          ? Boolean(session?.user?.email_confirmed_at)
          : Boolean(session);
        setHasSession(signedIn);
        if (signedIn && !isAuthCallback && (path === '/signin' || path === '/signup')) {
          window.location.replace('/app');
        }
      })
      .catch(() => {
        if (mounted) setHasSession(false);
      });

    let unsub: (() => void) | undefined;
    void onSupabaseAuthChange((event, session) => {
      if (!mounted) return;
      const signedIn = Boolean(session);
      setHasSession(signedIn);
      if (event === 'PASSWORD_RECOVERY') {
        navigate('/reset-password', { replace: true });
      }
    }).then((fn) => {
      unsub = fn;
    });

    return () => {
      mounted = false;
      unsub?.();
    };
  }, [path]);

  let view = <LandingPage hasSession={hasSession} />;
  if (path === '/signin') view = <AuthPages mode="signin" />;
  else if (path === '/signup') view = <AuthPages mode="signup" />;
  else if (path === '/reset-password') view = <AuthPages mode="reset-password" />;
  else if (path === '/privacy') view = <LegalPage kind="privacy" hasSession={hasSession} />;
  else if (path === '/terms') view = <LegalPage kind="terms" hasSession={hasSession} />;

  return (
    <div data-theme="dark" style={{ background: '#050505', minHeight: '100svh' }}>
      <SoapBubbleMaterial {...BUBBLE_DARK_MATERIAL}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={path}
            initial={reducedMotion ? false : { opacity: 0, scale: 0.99 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0, scale: 0.99 }}
            transition={{ duration: reducedMotion ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            {view}
          </motion.div>
        </AnimatePresence>
      </SoapBubbleMaterial>
    </div>
  );
}
