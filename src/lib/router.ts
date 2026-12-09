import { useEffect, useState } from 'react';

export function normalizePath(pathname: string): string {
  if (!pathname) return '/';
  const cleaned = pathname.replace(/\/+$/, '') || '/';
  return cleaned;
}

export function navigate(to: string, opts?: { replace?: boolean }) {
  if (to.startsWith('#')) {
    const id = to.slice(1);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
    return;
  }
  const url = new URL(to, window.location.origin);
  if (url.pathname === '/app' || url.pathname === '/app.html') {
    window.location.assign(url.pathname + url.search + url.hash);
    return;
  }
  const target = url.pathname + url.search + url.hash;
  if (opts?.replace) {
    window.history.replaceState(null, '', target);
  } else {
    window.history.pushState(null, '', target);
  }
  window.dispatchEvent(new PopStateEvent('popstate'));
  if (url.hash) {
    const id = url.hash.slice(1);
    requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    });
  } else {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
}

export function useLocationPath(): string {
  const [loc, setLoc] = useState(() => normalizePath(window.location.pathname));

  useEffect(() => {
    const onPop = () => setLoc(normalizePath(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  return loc;
}
