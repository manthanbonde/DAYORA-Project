import { useEffect, useState } from 'react';
import { SoapBubbleButton, SoapBubbleIconButton } from './soap-bubble';
import { DayoraLogo } from './DayoraLogo';
import { navigate } from '../lib/router';

interface NavbarProps {
  hasSession: boolean;
  onScrollToSection?: (sectionId: string) => void;
}

export function Navbar({ hasSession }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  return (
    <header className={`dayora-header ${scrolled ? 'is-scrolled' : ''}`}>
      <div className="dayora-nav-inner">
        <a
          href="/"
          className="dayora-logo-link"
          aria-label="DAYORA Home"
          onClick={(e) => {
            e.preventDefault();
            setMenuOpen(false);
            navigate('/');
          }}
        >
          <DayoraLogo />
        </a>

        <div className="dayora-nav-actions">
          {hasSession ? (
            <SoapBubbleButton
              className="dayora-bubble-primary"
              onClick={() => navigate('/app')}
            >
              Open DAYORA
            </SoapBubbleButton>
          ) : (
            <>
              <SoapBubbleButton
                className="dayora-bubble-ghost"
                onClick={() => navigate('/signin')}
              >
                Sign In
              </SoapBubbleButton>
              <SoapBubbleButton
                className="dayora-bubble-primary"
                onClick={() => navigate('/signup')}
              >
                Get Started
              </SoapBubbleButton>
            </>
          )}
        </div>

        <div className="dayora-mobile-trigger">
          <SoapBubbleIconButton
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            className="dayora-bubble-ghost"
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            )}
          </SoapBubbleIconButton>
        </div>
      </div>

      {menuOpen && (
        <div className="dayora-mobile-drawer" role="dialog" aria-label="Mobile menu">
          <div className="dayora-mobile-drawer-actions">
            {hasSession ? (
              <SoapBubbleButton
                className="dayora-bubble-primary"
                onClick={() => {
                  setMenuOpen(false);
                  navigate('/app');
                }}
              >
                Open DAYORA
              </SoapBubbleButton>
            ) : (
              <>
                <SoapBubbleButton
                  className="dayora-bubble-ghost"
                  onClick={() => {
                    setMenuOpen(false);
                    navigate('/signin');
                  }}
                >
                  Sign In
                </SoapBubbleButton>
                <SoapBubbleButton
                  className="dayora-bubble-primary"
                  onClick={() => {
                    setMenuOpen(false);
                    navigate('/signup');
                  }}
                >
                  Get Started
                </SoapBubbleButton>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
