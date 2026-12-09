import { useEffect, useState, type FormEvent } from 'react';
import { DayoraLogo } from '../components/DayoraLogo';
import { CosmicStarfieldBackdrop } from '../components/CosmicStarfieldBackdrop';
import { SoapBubbleButton, SoapBubbleIconButton, SoapBubbleToggle } from '../components/soap-bubble';
import { navigate } from '../lib/router';
import { REQUIRE_EMAIL_VERIFICATION, friendlyAuthError, getSupabase } from '../lib/supabase';

export type AuthMode = 'signin' | 'signup' | 'reset-password';

function EyeIcon({ visible }: { visible: boolean }) {
  return visible ? (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a21.77 21.77 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a21.8 21.8 0 0 1-3.17 4.49" />
      <path d="M1 1l22 22" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function getSafeRedirectTarget(): string {
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('redirect') || '/app';
  if (raw.startsWith('/') && !raw.startsWith('//')) return raw;
  return '/app';
}

function validateEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function AuthPages({ mode }: { mode: AuthMode }) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState(() => localStorage.getItem('dayora.rememberedEmail') || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(() => localStorage.getItem('dayora.rememberMe') !== 'false');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [forgotView, setForgotView] = useState(false);

  const [loading, setLoading] = useState(false);
  const [fadingOut, setFadingOut] = useState(false);
  const [banner, setBanner] = useState<{ kind: 'error' | 'success'; text: string; subtext?: string } | null>(null);
  const [resendEmail, setResendEmail] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resending, setResending] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setTimeout(() => setResendCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [resendCooldown]);

  useEffect(() => {
    setBanner(null);
    setFieldErrors({});
    setForgotView(false);
    setResendEmail(null);

    const searchParams = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const errCode = searchParams.get('error_code') || hashParams.get('error_code') || '';
    const errDesc = searchParams.get('error_description') || hashParams.get('error_description') || '';
    const errParam = searchParams.get('error') || hashParams.get('error') || '';

    if (errParam || errCode || errDesc) {
      const text =
        errCode === 'otp_expired' || errDesc.toLowerCase().includes('expired')
          ? 'This link has expired or has already been used. Please request a new one.'
          : errDesc || 'This verification or reset link is invalid. Please request a new one.';
      setBanner({ kind: 'error', text });
      window.history.replaceState({}, '', window.location.pathname);
      return;
    }

    if (mode === 'signin') {
      const hasCode = searchParams.has('code');
      const isVerified =
        REQUIRE_EMAIL_VERIFICATION &&
        (searchParams.get('verified') === '1' || hashParams.get('type') === 'signup' || hasCode);
      const isReset = searchParams.get('reset') === '1';
      const isUnverified = REQUIRE_EMAIL_VERIFICATION && searchParams.get('unverified') === '1';

      if (isVerified) {
        let active = true;
        void (async () => {
          try {
            const sb = await getSupabase();
            await sb.auth.getSession();
            const { data } = await sb.auth.getUser();
            if (!active) return;
            if (data?.user?.email_confirmed_at) {
              await sb.auth.signOut().catch(() => {});
              setBanner({ kind: 'success', text: 'Email verified! You can now sign in.' });
            } else if (!hasCode) {
              setBanner({ kind: 'success', text: 'Email verified! You can now sign in.' });
            } else {
              setBanner({
                kind: 'error',
                text: 'This verification link could not be confirmed or has already been used.',
              });
            }
          } catch {
            if (active) {
              setBanner({
                kind: 'error',
                text: 'This verification link has expired or is invalid. Please request a new one.',
              });
            }
          } finally {
            window.history.replaceState({}, '', '/signin');
          }
        })();
        return () => {
          active = false;
        };
      } else if (isReset) {
        setBanner({ kind: 'success', text: 'Password updated! Please sign in with your new password.' });
        window.history.replaceState({}, '', '/signin');
      } else if (isUnverified) {
        setBanner({
          kind: 'error',
          text: "Your email address hasn't been verified yet.",
          subtext: 'Check your inbox for the confirmation link, or request a new one.',
        });
        window.history.replaceState({}, '', '/signin');
      }
    }
  }, [mode]);

  const handleSignIn = async (e: FormEvent) => {
    e.preventDefault();
    setBanner(null);
    const errors: Record<string, string> = {};
    if (!validateEmail(email)) errors.email = 'Enter a valid email address.';
    if (!password) errors.password = 'Enter your password.';
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;

    setLoading(true);
    setResendEmail(null);
    try {
      const supabase = await getSupabase();
      const signInPromise = supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Sign-in request timed out. Please try again.')), 15000),
      );
      const { data, error } = await Promise.race([signInPromise, timeoutPromise]);
      if (error) throw error;
      if (!data.session || !data.user) {
        throw new Error('No active session was returned. Please try again.');
      }
      if (REQUIRE_EMAIL_VERIFICATION && !data.user.email_confirmed_at) {
        await supabase.auth.signOut().catch(() => {});
        setResendEmail(email.trim());
        setBanner({
          kind: 'error',
          text: "Your email address hasn't been verified yet.",
          subtext: 'Check your inbox for the confirmation link, or request a new one.',
        });
        return;
      }
      if (rememberMe) {
        localStorage.setItem('dayora.rememberMe', 'true');
        localStorage.setItem('dayora.rememberedEmail', email.trim());
        sessionStorage.removeItem('dayora.ephemeral');
      } else {
        localStorage.setItem('dayora.rememberMe', 'false');
        localStorage.removeItem('dayora.rememberedEmail');
        sessionStorage.setItem('dayora.ephemeral', '1');
      }
      try {
        sessionStorage.setItem('dayora.loginFade', '1');
      } catch {}
      const target = getSafeRedirectTarget();
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) {
        window.location.replace(target);
      } else {
        setFadingOut(true);
        window.setTimeout(() => {
          window.location.replace(target);
        }, 180);
      }
    } catch (err) {
      const raw = err instanceof Error ? err.message : String(err || '');
      if (REQUIRE_EMAIL_VERIFICATION && raw.toLowerCase().includes('email not confirmed')) {
        setResendEmail(email.trim());
        setBanner({
          kind: 'error',
          text: "Your email address hasn't been verified yet.",
          subtext: 'Check your inbox for the confirmation link, or request a new one.',
        });
      } else {
        setBanner({ kind: 'error', text: friendlyAuthError(err) });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBanner(null);
    const errors: Record<string, string> = {};
    if (!validateEmail(email)) errors.email = 'Enter the email address for your DAYORA account.';
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;

    setLoading(true);
    try {
      const supabase = await getSupabase();
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      setBanner({
        kind: 'success',
        text: 'If an account is associated with this email, a password-reset link will be sent.',
      });
    } catch (err) {
      setBanner({ kind: 'error', text: friendlyAuthError(err) });
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (e: FormEvent) => {
    e.preventDefault();
    setBanner(null);
    setResendEmail(null);
    const errors: Record<string, string> = {};
    if (!fullName.trim()) errors.fullName = 'Enter your full name.';
    if (!validateEmail(email)) errors.email = 'Enter a valid email address.';
    if (password.length < 6) errors.password = 'Password must be at least 6 characters.';
    if (confirmPassword !== password) errors.confirmPassword = 'Passwords do not match.';
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;

    setLoading(true);
    try {
      const supabase = await getSupabase();
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: fullName.trim() },
          emailRedirectTo: `${window.location.origin}/signin?verified=1`,
        },
      });
      if (error) throw error;

      if (data.session && (!REQUIRE_EMAIL_VERIFICATION || data.user?.email_confirmed_at)) {
        window.location.replace('/app');
        return;
      }

      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        setBanner({
          kind: 'error',
          text: 'An account with this email already exists. Try signing in instead.',
        });
        return;
      }

      if (!REQUIRE_EMAIL_VERIFICATION) {
        const { data: loginData, error: loginErr } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (!loginErr && loginData.session) {
          window.location.replace('/app');
          return;
        }
        setBanner({
          kind: 'error',
          text:
            loginErr && loginErr.message.toLowerCase().includes('email not confirmed')
              ? 'Account created, but email confirmation is still enabled in Supabase Dashboard (Authentication → Providers → Email). Disable "Confirm email" there to allow instant sign-up.'
              : friendlyAuthError(loginErr || new Error('Unable to complete sign-in after registration.')),
        });
        return;
      }

      if (data.session) {
        await supabase.auth.signOut().catch(() => {});
      }

      setResendEmail(email.trim());
      setResendCooldown(60);
      setBanner({
        kind: 'success',
        text: 'Verification link sent. Please check your email.',
      });
    } catch (err) {
      setBanner({ kind: 'error', text: friendlyAuthError(err) });
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    const targetEmail = (resendEmail || email).trim();
    if (!targetEmail || resendCooldown > 0 || resending) return;
    setResending(true);
    setBanner(null);
    try {
      const supabase = await getSupabase();
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: targetEmail,
        options: { emailRedirectTo: `${window.location.origin}/signin?verified=1` },
      });
      if (error) throw error;
      setResendCooldown(60);
      setBanner({
        kind: 'success',
        text: "If the verification email can be sent, you'll receive a new link shortly. Check your inbox and spam folder.",
      });
    } catch (err) {
      setBanner({ kind: 'error', text: friendlyAuthError(err) });
    } finally {
      setResending(false);
    }
  };

  const handleResetPassword = async (e: FormEvent) => {
    e.preventDefault();
    setBanner(null);
    const errors: Record<string, string> = {};
    if (password.length < 6) errors.password = 'New password must be at least 6 characters.';
    if (confirmPassword !== password) errors.confirmPassword = 'Passwords do not match.';
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;

    setLoading(true);
    try {
      const supabase = await getSupabase();
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) {
        throw new Error('Recovery session missing or expired. Request a new password reset link.');
      }
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      await supabase.auth.signOut().catch(() => {});
      setBanner({ kind: 'success', text: 'Password updated! Redirecting to sign in…' });
      setTimeout(() => window.location.replace('/signin?reset=1'), 900);
    } catch (err) {
      setBanner({ kind: 'error', text: friendlyAuthError(err) });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="dayora-auth-stage"
      style={
        fadingOut
          ? {
              opacity: 0,
              transform: 'scale(0.99)',
              transition: 'opacity 0.18s cubic-bezier(0.22, 1, 0.36, 1), transform 0.18s cubic-bezier(0.22, 1, 0.36, 1)',
            }
          : undefined
      }
    >
      <CosmicStarfieldBackdrop>
        <div className="dayora-auth-chrome">
          <div className="dayora-auth-topbar">
            <a
              href="/"
              aria-label="Back to DAYORA home"
              onClick={(e) => {
                e.preventDefault();
                navigate('/');
              }}
            >
              <DayoraLogo />
            </a>
            <SoapBubbleButton
              className="dayora-bubble-ghost"
              onClick={() => navigate('/')}
            >
              Back to home
            </SoapBubbleButton>
          </div>

          <main className="dayora-auth-center">
            <section className="dayora-auth-card" aria-labelledby="authHeading">
              {mode === 'signin' && !forgotView && (
                <>
                  <header className="dayora-auth-head">
                    <h1 id="authHeading">Welcome back.</h1>
                    <p>Continue building better days with DAYORA.</p>
                  </header>

                  <form className="dayora-auth-form" onSubmit={handleSignIn} noValidate>
                    {banner && (
                      <div className={`dayora-auth-banner ${banner.kind === 'error' ? 'is-error' : 'is-success'}`} role="alert">
                        <div>{banner.text}</div>
                        {banner.subtext && (
                          <div style={{ marginTop: 4, opacity: 0.88, fontSize: 12.5 }}>{banner.subtext}</div>
                        )}
                      </div>
                    )}

                    {REQUIRE_EMAIL_VERIFICATION && resendEmail && (
                      <SoapBubbleButton
                        className="dayora-bubble-ghost"
                        disabled={loading || resending || resendCooldown > 0}
                        onClick={handleResendVerification}
                      >
                        {resending
                          ? 'Sending verification email…'
                          : resendCooldown > 0
                            ? `Resend Verification Email (${resendCooldown}s)`
                            : 'Resend Verification Email'}
                      </SoapBubbleButton>
                    )}

                    <div className="dayora-field">
                      <label htmlFor="signinEmail">Email address</label>
                      <input
                        id="signinEmail"
                        type="email"
                        autoComplete="email"
                        placeholder="you@university.edu"
                        className="dayora-input"
                        value={email}
                        aria-invalid={Boolean(fieldErrors.email)}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                      {fieldErrors.email && <span className="dayora-field-error">{fieldErrors.email}</span>}
                    </div>

                    <div className="dayora-field">
                      <label htmlFor="signinPassword">Password</label>
                      <div className="dayora-input-wrap">
                        <input
                          id="signinPassword"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="current-password"
                          placeholder="Enter your password"
                          className="dayora-input has-toggle"
                          value={password}
                          aria-invalid={Boolean(fieldErrors.password)}
                          onChange={(e) => setPassword(e.target.value)}
                        />
                        <SoapBubbleIconButton
                          className="dayora-pw-toggle"
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          onClick={() => setShowPassword((v) => !v)}
                        >
                          <EyeIcon visible={showPassword} />
                        </SoapBubbleIconButton>
                      </div>
                      {fieldErrors.password && <span className="dayora-field-error">{fieldErrors.password}</span>}
                    </div>

                    <div className="dayora-auth-options">
                      <label className="dayora-remember-label">
                        <SoapBubbleToggle
                          checked={rememberMe}
                          onCheckedChange={setRememberMe}
                          color="#35B8C8"
                          scale={0.78}
                          aria-label="Remember me"
                        />
                        <span>Remember me</span>
                      </label>
                      <button
                        type="button"
                        className="dayora-text-action"
                        onClick={() => {
                          setBanner(null);
                          setFieldErrors({});
                          setForgotView(true);
                        }}
                      >
                        Forgot password?
                      </button>
                    </div>

                    <SoapBubbleButton
                      type="submit"
                      className="dayora-auth-submit"
                      disabled={loading}
                    >
                      {loading ? 'Signing in…' : 'Sign In'}
                    </SoapBubbleButton>
                  </form>

                  <footer className="dayora-auth-foot">
                    New to DAYORA?
                    <a
                      href="/signup"
                      onClick={(e) => {
                        e.preventDefault();
                        navigate('/signup');
                      }}
                    >
                      Create an account.
                    </a>
                  </footer>
                </>
              )}

              {mode === 'signin' && forgotView && (
                <>
                  <header className="dayora-auth-head">
                    <h1 id="authHeading">Reset password.</h1>
                    <p>Enter your account email to receive a Supabase password recovery link.</p>
                  </header>

                  <form className="dayora-auth-form" onSubmit={handleForgotSubmit} noValidate>
                    {banner && (
                      <div className={`dayora-auth-banner ${banner.kind === 'error' ? 'is-error' : 'is-success'}`} role="alert">
                        <div>{banner.text}</div>
                        {banner.subtext && (
                          <div style={{ marginTop: 4, opacity: 0.88, fontSize: 12.5 }}>{banner.subtext}</div>
                        )}
                      </div>
                    )}

                    {REQUIRE_EMAIL_VERIFICATION && resendEmail && (
                      <SoapBubbleButton
                        className="dayora-bubble-ghost"
                        disabled={loading || resending || resendCooldown > 0}
                        onClick={handleResendVerification}
                      >
                        {resending
                          ? 'Sending verification email…'
                          : resendCooldown > 0
                            ? `Resend Verification Email (${resendCooldown}s)`
                            : 'Resend Verification Email'}
                      </SoapBubbleButton>
                    )}

                    <div className="dayora-field">
                      <label htmlFor="forgotEmail">Email address</label>
                      <input
                        id="forgotEmail"
                        type="email"
                        autoComplete="email"
                        placeholder="you@university.edu"
                        className="dayora-input"
                        value={email}
                        aria-invalid={Boolean(fieldErrors.email)}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                      {fieldErrors.email && <span className="dayora-field-error">{fieldErrors.email}</span>}
                    </div>

                    <SoapBubbleButton
                      type="submit"
                      className="dayora-auth-submit"
                      disabled={loading}
                    >
                      {loading ? 'Sending link…' : 'Send Reset Link'}
                    </SoapBubbleButton>
                  </form>

                  <footer className="dayora-auth-foot">
                    Remembered your password?
                    <button
                      type="button"
                      className="dayora-text-action"
                      onClick={() => {
                        setBanner(null);
                        setFieldErrors({});
                        setForgotView(false);
                      }}
                    >
                      Back to Sign In
                    </button>
                  </footer>
                </>
              )}

              {mode === 'signup' && (
                <>
                  <header className="dayora-auth-head">
                    <h1 id="authHeading">Create an account.</h1>
                    <p>Start organizing your assignments, study blocks, and deadlines in DAYORA.</p>
                  </header>

                  <form className="dayora-auth-form" onSubmit={handleSignUp} noValidate>
                    {banner && (
                      <div className={`dayora-auth-banner ${banner.kind === 'error' ? 'is-error' : 'is-success'}`} role="alert">
                        <div>{banner.text}</div>
                        {REQUIRE_EMAIL_VERIFICATION && resendEmail && (
                          <button
                            type="button"
                            className="dayora-text-action"
                            style={{ marginTop: 8 }}
                            disabled={loading || resendCooldown > 0}
                            onClick={handleResendVerification}
                          >
                            {resendCooldown > 0
                              ? `Resend verification email (${resendCooldown}s)`
                              : 'Resend verification email'}
                          </button>
                        )}
                      </div>
                    )}

                    <div className="dayora-field">
                      <label htmlFor="signupName">Full name</label>
                      <input
                        id="signupName"
                        type="text"
                        autoComplete="name"
                        placeholder="Your full name"
                        className="dayora-input"
                        value={fullName}
                        aria-invalid={Boolean(fieldErrors.fullName)}
                        onChange={(e) => setFullName(e.target.value)}
                      />
                      {fieldErrors.fullName && <span className="dayora-field-error">{fieldErrors.fullName}</span>}
                    </div>

                    <div className="dayora-field">
                      <label htmlFor="signupEmail">Email address</label>
                      <input
                        id="signupEmail"
                        type="email"
                        autoComplete="email"
                        placeholder="you@university.edu"
                        className="dayora-input"
                        value={email}
                        aria-invalid={Boolean(fieldErrors.email)}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                      {fieldErrors.email && <span className="dayora-field-error">{fieldErrors.email}</span>}
                    </div>

                    <div className="dayora-field">
                      <label htmlFor="signupPassword">Password</label>
                      <div className="dayora-input-wrap">
                        <input
                          id="signupPassword"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          placeholder="At least 6 characters"
                          className="dayora-input has-toggle"
                          value={password}
                          aria-invalid={Boolean(fieldErrors.password)}
                          onChange={(e) => setPassword(e.target.value)}
                        />
                        <SoapBubbleIconButton
                          className="dayora-pw-toggle"
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          onClick={() => setShowPassword((v) => !v)}
                        >
                          <EyeIcon visible={showPassword} />
                        </SoapBubbleIconButton>
                      </div>
                      {fieldErrors.password && <span className="dayora-field-error">{fieldErrors.password}</span>}
                    </div>

                    <div className="dayora-field">
                      <label htmlFor="signupConfirm">Confirm password</label>
                      <div className="dayora-input-wrap">
                        <input
                          id="signupConfirm"
                          type={showConfirm ? 'text' : 'password'}
                          autoComplete="new-password"
                          placeholder="Repeat your password"
                          className="dayora-input has-toggle"
                          value={confirmPassword}
                          aria-invalid={Boolean(fieldErrors.confirmPassword)}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                        />
                        <SoapBubbleIconButton
                          className="dayora-pw-toggle"
                          aria-label={showConfirm ? 'Hide confirmation password' : 'Show confirmation password'}
                          onClick={() => setShowConfirm((v) => !v)}
                        >
                          <EyeIcon visible={showConfirm} />
                        </SoapBubbleIconButton>
                      </div>
                      {fieldErrors.confirmPassword && (
                        <span className="dayora-field-error">{fieldErrors.confirmPassword}</span>
                      )}
                    </div>

                    <SoapBubbleButton
                      type="submit"
                      className="dayora-auth-submit"
                      disabled={loading}
                    >
                      {loading ? 'Creating account…' : 'Create Account'}
                    </SoapBubbleButton>
                  </form>

                  <footer className="dayora-auth-foot">
                    Already have an account?
                    <a
                      href="/signin"
                      onClick={(e) => {
                        e.preventDefault();
                        navigate('/signin');
                      }}
                    >
                      Sign In
                    </a>
                  </footer>
                </>
              )}

              {mode === 'reset-password' && (
                <>
                  <header className="dayora-auth-head">
                    <h1 id="authHeading">Set a new password.</h1>
                    <p>Choose a new password for your DAYORA account.</p>
                  </header>

                  <form className="dayora-auth-form" onSubmit={handleResetPassword} noValidate>
                    {banner && (
                      <div className={`dayora-auth-banner ${banner.kind === 'error' ? 'is-error' : 'is-success'}`} role="alert">
                        <div>{banner.text}</div>
                        {banner.subtext && (
                          <div style={{ marginTop: 4, opacity: 0.88, fontSize: 12.5 }}>{banner.subtext}</div>
                        )}
                      </div>
                    )}

                    {REQUIRE_EMAIL_VERIFICATION && resendEmail && (
                      <SoapBubbleButton
                        className="dayora-bubble-ghost"
                        disabled={loading || resending || resendCooldown > 0}
                        onClick={handleResendVerification}
                      >
                        {resending
                          ? 'Sending verification email…'
                          : resendCooldown > 0
                            ? `Resend Verification Email (${resendCooldown}s)`
                            : 'Resend Verification Email'}
                      </SoapBubbleButton>
                    )}

                    <div className="dayora-field">
                      <label htmlFor="resetPassword">New password</label>
                      <div className="dayora-input-wrap">
                        <input
                          id="resetPassword"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          placeholder="At least 6 characters"
                          className="dayora-input has-toggle"
                          value={password}
                          aria-invalid={Boolean(fieldErrors.password)}
                          onChange={(e) => setPassword(e.target.value)}
                        />
                        <SoapBubbleIconButton
                          className="dayora-pw-toggle"
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          onClick={() => setShowPassword((v) => !v)}
                        >
                          <EyeIcon visible={showPassword} />
                        </SoapBubbleIconButton>
                      </div>
                      {fieldErrors.password && <span className="dayora-field-error">{fieldErrors.password}</span>}
                    </div>

                    <div className="dayora-field">
                      <label htmlFor="resetConfirm">Confirm new password</label>
                      <div className="dayora-input-wrap">
                        <input
                          id="resetConfirm"
                          type={showConfirm ? 'text' : 'password'}
                          autoComplete="new-password"
                          placeholder="Repeat your new password"
                          className="dayora-input has-toggle"
                          value={confirmPassword}
                          aria-invalid={Boolean(fieldErrors.confirmPassword)}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                        />
                        <SoapBubbleIconButton
                          className="dayora-pw-toggle"
                          aria-label={showConfirm ? 'Hide confirmation password' : 'Show confirmation password'}
                          onClick={() => setShowConfirm((v) => !v)}
                        >
                          <EyeIcon visible={showConfirm} />
                        </SoapBubbleIconButton>
                      </div>
                      {fieldErrors.confirmPassword && (
                        <span className="dayora-field-error">{fieldErrors.confirmPassword}</span>
                      )}
                    </div>

                    <SoapBubbleButton
                      type="submit"
                      className="dayora-auth-submit"
                      disabled={loading}
                    >
                      {loading ? 'Updating password…' : 'Update Password'}
                    </SoapBubbleButton>
                  </form>

                  <footer className="dayora-auth-foot">
                    Need to start over?
                    <a
                      href="/signin"
                      onClick={(e) => {
                        e.preventDefault();
                        navigate('/signin');
                      }}
                    >
                      Sign In
                    </a>
                  </footer>
                </>
              )}
            </section>
          </main>
        </div>
      </CosmicStarfieldBackdrop>
    </div>
  );
}
