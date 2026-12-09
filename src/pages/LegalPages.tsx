import { Navbar } from '../components/Navbar';
import { SoapBubbleButton } from '../components/soap-bubble';
import { navigate } from '../lib/router';

export function LegalPage({
  kind,
  hasSession,
}: {
  kind: 'privacy' | 'terms';
  hasSession: boolean;
}) {
  const isPrivacy = kind === 'privacy';
  return (
    <div className="dayora-shell">
      <Navbar hasSession={hasSession} />
      <main className="dayora-legal-wrap">
        <span className="dayora-kicker">{isPrivacy ? 'Privacy Policy' : 'Terms of Service'}</span>
        <h1>{isPrivacy ? 'Your workspace stays yours.' : 'Using DAYORA thoughtfully.'}</h1>
        {isPrivacy ? (
          <>
            <p>
              DAYORA stores your assignments, subjects, study planner blocks, focus sessions, and workspace preferences directly in your browser’s local storage on your device.
            </p>
            <h2>Authentication & Account Access</h2>
            <p>
              Account registration, sign-in, session persistence, and password recovery are powered by Supabase Auth using your email address and password.
            </p>
            <h2>Tasky AI Requests</h2>
            <p>
              When you send a message to Tasky, your prompt is sent to the configured AI assistant endpoint. Coursework records are included only when you opt in with “Use relevant academic data”.
            </p>
          </>
        ) : (
          <>
            <p>
              DAYORA is a student productivity and academic organization tool built to help you track coursework deadlines, plan study sessions, and manage focus blocks.
            </p>
            <h2>Personal Responsibility</h2>
            <p>
              You remain responsible for verifying submission dates against your official institution syllabi and keeping regular JSON backups of local data via Settings.
            </p>
            <h2>Acceptable Use</h2>
            <p>
              Do not abuse AI endpoints, attempt unauthorized access to backend services, or use Tasky to submit unoriginal academic work as your own.
            </p>
          </>
        )}

        <div style={{ marginTop: 32, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <SoapBubbleButton className="dayora-bubble-primary" onClick={() => navigate('/')}>
            Return to DAYORA
          </SoapBubbleButton>
          {hasSession && (
            <SoapBubbleButton className="dayora-bubble-ghost" onClick={() => navigate('/app')}>
              Open Workspace
            </SoapBubbleButton>
          )}
        </div>
      </main>
    </div>
  );
}
