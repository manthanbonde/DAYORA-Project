import { useEffect, useRef, type ReactNode } from 'react';

interface Star {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  baseAlpha: number;
  twinkleSpeed: number;
  phase: number;
  isBlue: boolean;
  layer: 0 | 1 | 2;
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  len: number;
  alpha: number;
  life: number;
  maxLife: number;
}

export function CosmicStarfieldBackdrop({ children }: { children?: ReactNode }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let rafId = 0;
    let lastTime = 0;
    let nextShootAt = 2400;
    let elapsed = 0;
    let stars: Star[] = [];
    let shootingStars: ShootingStar[] = [];

    const createStars = () => {
      const areaScale = Math.min(1.4, Math.max(0.65, (width * height) / (1440 * 900)));
      const counts: Array<[number, 0 | 1 | 2]> = [
        [Math.round(135 * areaScale), 0], // far layer
        [Math.round(80 * areaScale), 1],  // mid layer
        [Math.round(36 * areaScale), 2],  // near layer
      ];
      const next: Star[] = [];
      for (const [count, layer] of counts) {
        for (let i = 0; i < count; i++) {
          const isBlue = layer > 0 && Math.random() < (layer === 2 ? 0.24 : 0.1);
          const speedBase = layer === 0 ? 0.008 : layer === 1 ? 0.018 : 0.032;
          next.push({
            x: Math.random() * width,
            y: Math.random() * height,
            vx: (Math.random() - 0.5) * speedBase * 1.4,
            vy: -speedBase * (0.6 + Math.random() * 0.8),
            radius: layer === 0 ? 0.55 + Math.random() * 0.45 : layer === 1 ? 0.95 + Math.random() * 0.55 : 1.35 + Math.random() * 0.85,
            baseAlpha: layer === 0 ? 0.22 + Math.random() * 0.3 : layer === 1 ? 0.42 + Math.random() * 0.34 : 0.62 + Math.random() * 0.32,
            twinkleSpeed: 0.6 + Math.random() * 1.8,
            phase: Math.random() * Math.PI * 2,
            isBlue,
            layer,
          });
        }
      }
      stars = next;
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      createStars();
    };

    const spawnShootingStar = () => {
      const startX = width * (0.15 + Math.random() * 0.7);
      const startY = height * (0.04 + Math.random() * 0.32);
      const angle = Math.PI * (0.14 + Math.random() * 0.16);
      const speed = 0.65 + Math.random() * 0.35;
      shootingStars.push({
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        len: 70 + Math.random() * 55,
        alpha: 0.72,
        life: 0,
        maxLife: 680 + Math.random() * 260,
      });
    };

    const drawFrame = (dt: number, animate: boolean) => {
      ctx.fillStyle = '#050505';
      ctx.fillRect(0, 0, width, height);

      for (const s of stars) {
        if (animate) {
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          if (s.x < -4) s.x = width + 4;
          if (s.x > width + 4) s.x = -4;
          if (s.y < -4) s.y = height + 4;
          if (s.y > height + 4) s.y = -4;
        }

        const twinkle = animate
          ? 0.68 + 0.32 * Math.sin(elapsed * 0.001 * s.twinkleSpeed + s.phase)
          : 0.85;
        const alpha = Math.max(0.08, Math.min(1, s.baseAlpha * twinkle));

        if (s.isBlue) {
          const glowR = s.radius * 4.2;
          const grad = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, glowR);
          grad.addColorStop(0, `rgba(125, 226, 245, ${alpha})`);
          grad.addColorStop(0.35, `rgba(53, 197, 213, ${alpha * 0.42})`);
          grad.addColorStop(1, 'rgba(53, 197, 213, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(s.x, s.y, glowR, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = s.isBlue
          ? `rgba(195, 243, 255, ${alpha})`
          : `rgba(232, 240, 250, ${alpha})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      if (animate) {
        if (elapsed >= nextShootAt) {
          spawnShootingStar();
          nextShootAt = elapsed + 4200 + Math.random() * 3800;
        }

        for (let i = shootingStars.length - 1; i >= 0; i--) {
          const st = shootingStars[i];
          st.life += dt;
          st.x += st.vx * dt;
          st.y += st.vy * dt;
          const progress = st.life / st.maxLife;
          if (progress >= 1) {
            shootingStars.splice(i, 1);
            continue;
          }
          const fade = Math.sin(progress * Math.PI);
          const norm = Math.hypot(st.vx, st.vy) || 1;
          const tailX = st.x - (st.vx / norm) * st.len;
          const tailY = st.y - (st.vy / norm) * st.len;
          const grad = ctx.createLinearGradient(tailX, tailY, st.x, st.y);
          grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
          grad.addColorStop(0.65, `rgba(125, 211, 252, ${0.28 * fade})`);
          grad.addColorStop(1, `rgba(240, 249, 255, ${0.85 * fade})`);
          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.35;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(tailX, tailY);
          ctx.lineTo(st.x, st.y);
          ctx.stroke();
        }
      }
    };

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = requestAnimationFrame(tick);
        return;
      }
      const dt = lastTime ? Math.min(48, now - lastTime) : 16;
      lastTime = now;
      elapsed += dt;
      drawFrame(dt, !reducedMotion.matches);
      if (!reducedMotion.matches) {
        rafId = requestAnimationFrame(tick);
      }
    };

    resize();
    if (reducedMotion.matches) {
      drawFrame(0, false);
    } else {
      rafId = requestAnimationFrame(tick);
    }

    const onResize = () => {
      resize();
      if (reducedMotion.matches) drawFrame(0, false);
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <div className="dayora-cosmic-stage">
      <canvas ref={canvasRef} className="dayora-cosmic-canvas" aria-hidden="true" />
      <div className="dayora-cosmic-ambient" aria-hidden="true" />
      <div className="dayora-cosmic-content">{children}</div>
    </div>
  );
}
