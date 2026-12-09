import { GravityStarsBackground } from '@/components/animate-ui/backgrounds/gravity-stars';
import { Navbar } from '../components/Navbar';
import { SoapBubbleButton } from '../components/soap-bubble';
import { navigate } from '../lib/router';

export function LandingHero({ hasSession = false }: { hasSession?: boolean }) {
  return (
    <section className="dayora-hero-wrap" aria-label="DAYORA Hero">
      <GravityStarsBackground
        className="absolute inset-0"
        starsCount={260}
        starsSize={1.75}
        starsOpacity={0.85}
        glowIntensity={14}
        glowAnimation="ease"
        movementSpeed={0.28}
        mouseInfluence={185}
        mouseGravity="attract"
        gravityStrength={68}
      />
      <div className="dayora-hero-copy">
        <h1>{'Make every day\ncount.'}</h1>
        <div className="dayora-hero-actions">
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
                className="dayora-bubble-primary"
                onClick={() => navigate('/signup')}
              >
                Get Started
              </SoapBubbleButton>
              <SoapBubbleButton
                className="dayora-bubble-ghost"
                onClick={() => navigate('/signin')}
              >
                Sign In
              </SoapBubbleButton>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

export function LandingPage({ hasSession }: { hasSession: boolean }) {
  return (
    <div className="dayora-shell">
      <Navbar hasSession={hasSession} />
      <main>
        <LandingHero hasSession={hasSession} />
      </main>
    </div>
  );
}
