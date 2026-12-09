import { useEffect, useRef, useState, type ReactNode } from 'react';

interface Drop {
  x: number;
  y: number;
  len: number;
  speed: number;
  width: number;
  alpha: number;
  layer: number;
}

interface Ripple {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
}

interface Lamp {
  nx: number;
  ny: number;
  radius: number;
  color: string;
  reflectionAlpha: number;
  phase: number;
}

const STREET_LAMPS: Lamp[] = [
  { nx: 0.14, ny: 0.56, radius: 130, color: '232, 183, 101', reflectionAlpha: 0.18, phase: 0.2 },
  { nx: 0.31, ny: 0.60, radius: 110, color: '53, 184, 200', reflectionAlpha: 0.14, phase: 1.5 },
  { nx: 0.52, ny: 0.63, radius: 95, color: '232, 183, 101', reflectionAlpha: 0.11, phase: 2.7 },
  { nx: 0.72, ny: 0.59, radius: 120, color: '53, 184, 200', reflectionAlpha: 0.16, phase: 4.1 },
  { nx: 0.88, ny: 0.55, radius: 145, color: '232, 183, 101', reflectionAlpha: 0.2, phase: 5.3 },
];

const SKYLINE = [
  [0.0, 0.24, 0.08],
  [0.07, 0.31, 0.07],
  [0.13, 0.22, 0.09],
  [0.21, 0.28, 0.06],
  [0.26, 0.19, 0.08],
  [0.34, 0.25, 0.09],
  [0.64, 0.26, 0.08],
  [0.71, 0.18, 0.09],
  [0.79, 0.29, 0.08],
  [0.86, 0.23, 0.07],
  [0.92, 0.30, 0.09],
];

export function RainyStreetBackdrop({ children }: { children?: ReactNode }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let width = 1280;
    let height = 720;
    let dpr = 1;
    let rafId = 0;
    let lastStamp = 0;
    let disposed = false;

    let drops: Drop[] = [];
    const ripples: Ripple[] = [];

    const makeDrop = (randomY = false): Drop => {
      const layer = Math.random(); // 0 far, 1 near
      return {
        x: Math.random() * (width + 180) - 90,
        y: randomY ? Math.random() * height : -40 - Math.random() * 140,
        len: 10 + layer * 24,
        speed: 420 + layer * 540,
        width: 0.55 + layer * 0.75,
        alpha: 0.09 + layer * 0.19,
        layer,
      };
    };

    const initScene = () => {
      const isCompact = width < 760;
      const targetDrops = isCompact ? 54 : 92;
      drops = Array.from({ length: targetDrops }, () => makeDrop(true));
      ripples.length = 0;
      const horizonY = height * 0.67;
      for (let i = 0; i < (isCompact ? 5 : 9); i++) {
        ripples.push({
          x: Math.random() * width,
          y: horizonY + Math.random() * (height - horizonY) * 0.92,
          r: Math.random() * 16,
          maxR: 12 + Math.random() * 16,
          alpha: 0.14 + Math.random() * 0.14,
        });
      }
    };

    const resize = () => {
      const rect = host.getBoundingClientRect();
      width = Math.max(320, Math.floor(rect.width));
      height = Math.max(480, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initScene();
      draw(0.016, performance.now() * 0.001);
    };

    const draw = (dt: number, t: number) => {
      const horizonY = height * 0.67;

      // Night sky -> midnight navy gradient
      const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
      sky.addColorStop(0, '#090F1A');
      sky.addColorStop(0.55, '#0E1726');
      sky.addColorStop(1, '#142338');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, horizonY + 2);

      // Subtle architectural skyline silhouettes receding into mist
      ctx.fillStyle = '#0B1321';
      for (const [nx, hFrac, wFrac] of SKYLINE) {
        const bx = nx * width;
        const bw = Math.max(24, wFrac * width);
        const bh = hFrac * height;
        ctx.fillRect(bx, horizonY - bh, bw, bh + 4);
      }

      // Streetlight atmospheric blooms
      for (const lamp of STREET_LAMPS) {
        const lx = lamp.nx * width;
        const ly = lamp.ny * height;
        const sway = Math.sin(t * 0.7 + lamp.phase) * 0.06 + 0.94;
        const g = ctx.createRadialGradient(lx, ly, 2, lx, ly, lamp.radius);
        g.addColorStop(0, `rgba(${lamp.color}, ${(0.22 * sway).toFixed(3)})`);
        g.addColorStop(0.35, `rgba(${lamp.color}, ${(0.08 * sway).toFixed(3)})`);
        g.addColorStop(1, `rgba(${lamp.color}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(lx, ly, lamp.radius, 0, Math.PI * 2);
        ctx.fill();

        // Crisp distant lamp bulb
        ctx.fillStyle = `rgba(${lamp.color}, 0.78)`;
        ctx.beginPath();
        ctx.arc(lx, ly, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Wet dark asphalt surface
      const road = ctx.createLinearGradient(0, horizonY, 0, height);
      road.addColorStop(0, '#101C2D');
      road.addColorStop(0.32, '#0B1422');
      road.addColorStop(1, '#070C16');
      ctx.fillStyle = road;
      ctx.fillRect(0, horizonY, width, height - horizonY);

      // Soft atmospheric mist along street horizon
      const mist = ctx.createLinearGradient(0, horizonY - 55, 0, horizonY + 55);
      mist.addColorStop(0, 'rgba(53, 184, 200, 0)');
      mist.addColorStop(0.5, 'rgba(53, 184, 200, 0.085)');
      mist.addColorStop(1, 'rgba(9, 15, 26, 0)');
      ctx.fillStyle = mist;
      ctx.fillRect(0, horizonY - 55, width, 110);

      // Wet street vertical shimmer reflections under each streetlight
      for (const lamp of STREET_LAMPS) {
        const lx = lamp.nx * width;
        const colH = height - horizonY;
        const pillar = ctx.createLinearGradient(0, horizonY, 0, height);
        pillar.addColorStop(0, `rgba(${lamp.color}, ${lamp.reflectionAlpha})`);
        pillar.addColorStop(0.65, `rgba(${lamp.color}, ${(lamp.reflectionAlpha * 0.35).toFixed(3)})`);
        pillar.addColorStop(1, `rgba(${lamp.color}, 0)`);
        ctx.fillStyle = pillar;
        for (let r = 0; r < 14; r++) {
          const ry = horizonY + (r / 14) * colH;
          const rw = 14 + r * 3.2;
          const drift = Math.sin(t * 2.1 + r * 0.9 + lamp.phase) * (2.5 + r * 0.45);
          ctx.fillRect(lx - rw / 2 + drift, ry, rw, 3.2);
        }
      }

      // Rain ripples hitting the wet asphalt
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        if (dt > 0) {
          rp.r += dt * 26;
          rp.alpha -= dt * 0.24;
        }
        if (rp.alpha <= 0.01 || rp.r >= rp.maxR) {
          if (dt > 0) {
            rp.x = Math.random() * width;
            rp.y = horizonY + 12 + Math.random() * (height - horizonY - 24);
            rp.r = 1;
            rp.maxR = 10 + Math.random() * 18;
            rp.alpha = 0.24;
          } else {
            continue;
          }
        }
        ctx.strokeStyle = `rgba(198, 220, 236, ${Math.max(0, rp.alpha).toFixed(3)})`;
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.3, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Continuous realistic diagonal falling raindrops
      const windDx = -0.14; // subtle night breeze slant
      ctx.lineCap = 'round';
      for (let i = 0; i < drops.length; i++) {
        const d = drops[i];
        if (dt > 0) {
          d.y += d.speed * dt;
          d.x += d.speed * windDx * dt;
          if (d.y - d.len > height || d.x < -80) {
            const next = makeDrop(false);
            drops[i] = next;
          }
        }
        const x2 = d.x + d.len * windDx;
        const y2 = d.y + d.len;
        const g = ctx.createLinearGradient(d.x, d.y, x2, y2);
        g.addColorStop(0, 'rgba(204, 224, 240, 0)');
        g.addColorStop(1, `rgba(214, 231, 244, ${d.alpha.toFixed(3)})`);
        ctx.strokeStyle = g;
        ctx.lineWidth = d.width;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
    };

    const tick = (now: number) => {
      if (disposed) return;
      if (reducedQuery.matches || document.hidden) {
        rafId = 0;
        lastStamp = 0;
        return;
      }
      if (!lastStamp) lastStamp = now;
      const dt = Math.min((now - lastStamp) / 1000, 0.05);
      lastStamp = now;
      draw(dt, now * 0.001);
      rafId = requestAnimationFrame(tick);
    };

    const syncLoop = () => {
      if (!reducedQuery.matches && !document.hidden) {
        if (!rafId) rafId = requestAnimationFrame(tick);
      } else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
        lastStamp = 0;
      }
    };

    const ro = new ResizeObserver(resize);
    ro.observe(host);
    document.addEventListener('visibilitychange', syncLoop);
    reducedQuery.addEventListener('change', syncLoop);

    resize();
    setReady(true);
    if (!reducedQuery.matches) {
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      document.removeEventListener('visibilitychange', syncLoop);
      reducedQuery.removeEventListener('change', syncLoop);
    };
  }, []);

  return (
    <div ref={hostRef} className="rainy-street-backdrop" data-ready={ready}>
      <canvas ref={canvasRef} className="rainy-street-canvas" aria-hidden="true" />
      <div className="rainy-street-vignette" aria-hidden="true" />
      <div className="rainy-street-content">{children}</div>
    </div>
  );
}
