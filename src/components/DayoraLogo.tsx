export function DayoraLogo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="dayora-brand">
      <span className="dayora-brand-mark" aria-hidden="true">
        <img
          src="/assets/brand/dayora-logo.png"
          alt="DAYORA"
          className="dayora-brand-img"
          width={36}
          height={36}
          decoding="async"
        />
      </span>
      {!compact && <span className="dayora-brand-word">DAYORA</span>}
    </span>
  );
}
