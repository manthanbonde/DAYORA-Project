import { createClient, type AuthChangeEvent, type Session, type SupabaseClient } from '@supabase/supabase-js';

export const REQUIRE_EMAIL_VERIFICATION = false;

export interface AuthRuntimeConfig {
  url: string;
  publishableKey: string;
  googleEnabled: boolean;
}

let configPromise: Promise<AuthRuntimeConfig> | null = null;
let clientPromise: Promise<SupabaseClient> | null = null;

const AUTH_CFG_KEY = 'dayora.authConfig.v1';
const AUTH_CFG_TTL_MS = 60 * 60 * 1000;

export async function getAuthConfig(): Promise<AuthRuntimeConfig> {
  if (!configPromise) {
    try {
      const cached = localStorage.getItem(AUTH_CFG_KEY) || sessionStorage.getItem('dayora.authConfig');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed?.url && parsed?.publishableKey && (!parsed.expiresAt || parsed.expiresAt > Date.now())) {
          configPromise = Promise.resolve({
            url: String(parsed.url),
            publishableKey: String(parsed.publishableKey),
            googleEnabled: Boolean(parsed.googleEnabled),
          });
          return configPromise;
        }
      }
    } catch {}
    configPromise = fetch('/api/auth/config', { cache: 'no-store' }).then(async (res) => {
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.url || !data?.publishableKey) {
        throw new Error(data?.error || 'Supabase authentication is not configured.');
      }
      const cfg = {
        url: String(data.url),
        publishableKey: String(data.publishableKey),
        googleEnabled: Boolean(data.googleEnabled),
      };
      try {
        localStorage.setItem(AUTH_CFG_KEY, JSON.stringify({ ...cfg, expiresAt: Date.now() + AUTH_CFG_TTL_MS }));
      } catch {}
      return cfg;
    });
  }
  return configPromise;
}

export async function getSupabase(): Promise<SupabaseClient> {
  if (!clientPromise) {
    clientPromise = getAuthConfig().then((cfg) =>
      createClient(cfg.url, cfg.publishableKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      }),
    );
  }
  return clientPromise;
}

export async function getActiveSession(): Promise<Session | null> {
  const supabase = await getSupabase();
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session;
}

export function onSupabaseAuthChange(
  handler: (event: AuthChangeEvent, session: Session | null) => void,
): Promise<() => void> {
  return getSupabase().then((supabase) => {
    const { data } = supabase.auth.onAuthStateChange(handler);
    return () => data.subscription.unsubscribe();
  });
}

export function friendlyAuthError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err || 'Authentication failed.');
  const msg = raw.toLowerCase();
  if (msg.includes('invalid login credentials')) {
    return 'Incorrect email or password. Please check your credentials and try again.';
  }
  if (msg.includes('email not confirmed')) {
    return 'Please verify your email address from the confirmation link before signing in.';
  }
  if (msg.includes('user already registered')) {
    return 'An account with this email already exists. Try signing in instead.';
  }
  if (msg.includes('password should be at least')) {
    return 'Password must be at least 6 characters long.';
  }
  if (msg.includes('rate limit') || msg.includes('too many requests')) {
    return 'Too many attempts in a short time. Please wait a moment and try again.';
  }
  if (msg.includes('failed to fetch') || msg.includes('networkerror') || msg.includes('timed out')) {
    return 'Unable to reach the authentication server. Check your internet connection and try again.';
  }
  return raw;
}
