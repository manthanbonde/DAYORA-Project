'use client';

import * as React from 'react';
import { useInView } from 'motion/react';

import {
  ReducedMotionConfig,
  useShouldReduceMotion,
} from '@animate-ui/react/utils/motion';
import { usePageVisible } from '@animate-ui/react/utils/use-page-visible';
import { cn } from 'cn';

type MouseGravity = 'attract' | 'repel';
type GlowAnimation = 'instant' | 'ease' | 'spring';
type StarsInteractionType = 'bounce' | 'merge';

type GravityStarsProps = {
  starsCount?: number;
  starsSize?: number;
  starsOpacity?: number;
  glowIntensity?: number;
  glowAnimation?: GlowAnimation;
  movementSpeed?: number;
  mouseInfluence?: number;
  mouseGravity?: MouseGravity;
  gravityStrength?: number;
  starsInteraction?: boolean;
  starsInteractionType?: StarsInteractionType;
} & React.ComponentProps<'div'>;

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseVx: number;
  baseVy: number;
  size: number;
  depth: number;
  phase: number;
  opacity: number;
  baseOpacity: number;
  mass: number;
  tint: string;
  glowMultiplier: number;
  glowVelocity: number;
};

// Silver-white (#DCE5EF) & muted slate-grey monochrome palette (no bright blue/purple/rainbow)
const STAR_PALETTE = [
  '220, 229, 239', // #DCE5EF primary silver-white
  '232, 238, 245', // soft icy silver-white
  '198, 210, 224', // cool silver
  '164, 176, 192', // muted silver-grey
  '132, 144, 160', // deep muted grey
];

const ICY_WHITE_GLOW = '220, 229, 239';

function GravityStarsBackgroundContent({
  starsCount = 75,
  starsSize = 2,
  starsOpacity = 0.75,
  glowIntensity = 15,
  glowAnimation = 'ease',
  movementSpeed = 0.3,
  mouseInfluence = 100,
  mouseGravity = 'attract',
  gravityStrength = 75,
  starsInteraction = false,
  starsInteractionType = 'bounce',
  ref,
  className,
  children,
  onMouseMove,
  onTouchMove,
  ...props
}: GravityStarsProps) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  React.useImperativeHandle(ref, () => containerRef.current as HTMLDivElement);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const starsRef = React.useRef<Particle[]>([]);
  const mouseRef = React.useRef<{ x: number; y: number } | null>(null);

  const inView = useInView(containerRef);
  const pageVisible = usePageVisible();
  const reduce = useShouldReduceMotion();
  const playing = inView && pageVisible && !reduce;

  const options = {
    starsCount,
    starsSize,
    starsOpacity,
    glowIntensity,
    glowAnimation,
    movementSpeed,
    mouseInfluence,
    mouseGravity,
    gravityStrength,
    starsInteraction,
    starsInteractionType,
  };
  const optionsRef = React.useRef(options);
  React.useEffect(() => {
    optionsRef.current = options;
  });

  const engineRef = React.useRef<{
    start: () => void;
    stop: () => void;
    reset: () => void;
    retune: () => void;
  } | null>(null);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let color = '#E2E8F0';
    let running = false;
    let frameId = 0;
    let elapsedTicks = 0;

    const createStar = (index: number): Particle => {
      const { movementSpeed, starsSize, starsOpacity } = optionsRef.current;
      // Depth distributes particles across far, mid, and near layers
      const depth = 0.28 + Math.random() * 0.72;
      const angle = Math.random() * Math.PI * 2;
      const speed = movementSpeed * (0.35 + depth * 0.95);
      const baseVx = Math.cos(angle) * speed;
      const baseVy = Math.sin(angle) * speed;
      const baseOpacity = Math.min(1, starsOpacity * (0.4 + depth * 0.6));
      const tintIdx = Math.min(
        STAR_PALETTE.length - 1,
        Math.floor((1 - depth) * STAR_PALETTE.length * 0.85 + (index % 2)),
      );
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        vx: baseVx,
        vy: baseVy,
        baseVx,
        baseVy,
        size: Math.max(0.7, starsSize * (0.42 + depth * 0.82)),
        depth,
        phase: Math.random() * Math.PI * 2,
        opacity: baseOpacity,
        baseOpacity,
        mass: 0.45 + depth * 0.65,
        tint: STAR_PALETTE[tintIdx]!,
        glowMultiplier: 1,
        glowVelocity: 0,
      };
    };

    const draw = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const { glowIntensity } = optionsRef.current;
      const stars = starsRef.current;
      const baseGlowScale = Math.max(0.5, glowIntensity / 12);

      for (let i = 0; i < stars.length; i++) {
        const p = stars[i]!;
        const px = p.x * dpr;
        const py = p.y * dpr;
        const radius = p.size * dpr;
        const twinkle = 0.88 + 0.12 * Math.sin(elapsedTicks * 0.02 + p.phase);
        const alpha = Math.min(1, Math.max(0.18, p.opacity * twinkle));
        const glowBoost = p.glowMultiplier;

        // Subtle icy-white feathery glow around brighter or cursor-approached stars (no hard circle edges)
        if (glowBoost > 1.08 || p.depth > 0.72) {
          const haloRadius =
            radius * (2.2 + (glowBoost - 1) * 1.15 * baseGlowScale);
          const haloAlpha = Math.min(
            0.38,
            (0.065 * p.depth + (glowBoost - 1) * 0.16) * alpha,
          );
          if (haloAlpha > 0.015) {
            const grad = ctx.createRadialGradient(px, py, 0, px, py, haloRadius);
            grad.addColorStop(0, `rgba(${ICY_WHITE_GLOW}, ${haloAlpha.toFixed(3)})`);
            grad.addColorStop(0.45, `rgba(${ICY_WHITE_GLOW}, ${(haloAlpha * 0.35).toFixed(3)})`);
            grad.addColorStop(1, `rgba(${ICY_WHITE_GLOW}, 0)`);
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(px, py, haloRadius, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Crisp star core in monochrome silver-white / muted grey
        const coreColor = glowBoost > 1.35 ? ICY_WHITE_GLOW : p.tint;
        ctx.fillStyle = `rgba(${coreColor}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, radius * (1 + (glowBoost - 1) * 0.12), 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const readColor = () => {
      color = getComputedStyle(container).color || '#E2E8F0';
      void color;
      if (!running) draw();
    };

    const retuneStars = () => {
      const { starsOpacity, movementSpeed } = optionsRef.current;
      for (const p of starsRef.current) {
        p.baseOpacity = Math.min(1, starsOpacity * (0.4 + p.depth * 0.6));
        p.opacity = p.baseOpacity;
        const currentBaseSpd = Math.hypot(p.baseVx, p.baseVy);
        const targetSpd = movementSpeed * (0.35 + p.depth * 0.95);
        if (currentBaseSpd > 0) {
          const ratio = targetSpd / currentBaseSpd;
          p.baseVx *= ratio;
          p.baseVy *= ratio;
        }
      }
    };

    const createStars = () => {
      starsRef.current = Array.from(
        { length: optionsRef.current.starsCount },
        (_, i) => createStar(i),
      );
    };

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const nextDpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 2));
      const sizeChanged = rect.width !== width || rect.height !== height;
      if (!sizeChanged && nextDpr === dpr && starsRef.current.length > 0)
        return;
      width = rect.width;
      height = rect.height;
      dpr = nextDpr;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      readColor();
      if (starsRef.current.length === 0) {
        createStars();
      } else {
        for (const p of starsRef.current) {
          p.x = Math.random() * width;
          p.y = Math.random() * height;
        }
        if (sizeChanged) retuneStars();
      }
      if (!running) draw();
    };

    const update = () => {
      elapsedTicks += 1;
      const {
        mouseInfluence,
        mouseGravity,
        gravityStrength,
        glowAnimation,
        starsInteraction,
        starsInteractionType,
      } = optionsRef.current;
      const mouse = mouseRef.current;
      const stars = starsRef.current;
      const influenceSq = mouseInfluence * mouseInfluence;

      for (let i = 0; i < stars.length; i++) {
        const p = stars[i]!;

        const dx = mouse ? mouse.x - p.x : 0;
        const dy = mouse ? mouse.y - p.y : 0;
        const distSq = mouse ? dx * dx + dy * dy : Infinity;

        if (mouse && distSq < influenceSq && distSq > 1) {
          const dist = Math.sqrt(distSq);
          const force = (mouseInfluence - dist) / mouseInfluence;
          const nx = dx / dist;
          const ny = dy / dist;
          // Depth slightly scales gravitational responsiveness for natural parallax feel
          const g = force * (gravityStrength * 0.0014) * (0.65 + p.depth * 0.6);

          if (mouseGravity === 'attract') {
            p.vx += nx * g;
            p.vy += ny * g;
          } else {
            p.vx -= nx * g;
            p.vy -= ny * g;
          }

          // Gentle damping during attraction keeps stars swirling smoothly instead of overshooting
          p.vx *= 0.985;
          p.vy *= 0.985;

          p.opacity = Math.min(1, p.baseOpacity + force * 0.45);
          const targetGlow = 1 + force * 1.9;
          const currentGlow = p.glowMultiplier;

          if (glowAnimation === 'instant') {
            p.glowMultiplier = targetGlow;
          } else if (glowAnimation === 'ease') {
            p.glowMultiplier = currentGlow + (targetGlow - currentGlow) * 0.16;
          } else {
            const spring = (targetGlow - currentGlow) * 0.2;
            p.glowVelocity = p.glowVelocity * 0.85 + spring;
            p.glowMultiplier = currentGlow + p.glowVelocity;
          }
        } else {
          // Smoothly relax opacity, glow, and velocity back toward natural drifting baseline
          p.opacity += (p.baseOpacity - p.opacity) * 0.04;
          p.vx += (p.baseVx - p.vx) * 0.025;
          p.vy += (p.baseVy - p.vy) * 0.025;

          const targetGlow = 1;
          const currentGlow = p.glowMultiplier;
          if (glowAnimation === 'instant') {
            p.glowMultiplier = targetGlow;
          } else if (glowAnimation === 'ease') {
            p.glowMultiplier = Math.max(
              1,
              currentGlow + (targetGlow - currentGlow) * 0.08,
            );
          } else {
            const spring = (targetGlow - currentGlow) * 0.15;
            p.glowVelocity = p.glowVelocity * 0.9 + spring;
            p.glowMultiplier = Math.max(1, currentGlow + p.glowVelocity);
          }
        }

        if (starsInteraction) {
          for (let j = i + 1; j < stars.length; j++) {
            const o = stars[j]!;
            const dx2 = o.x - p.x;
            const dy2 = o.y - p.y;
            const dSq = dx2 * dx2 + dy2 * dy2;
            const minD = p.size + o.size + 5;
            if (dSq < minD * minD && dSq > 0) {
              const d = Math.sqrt(dSq);
              if (starsInteractionType === 'bounce') {
                const nx = dx2 / d;
                const ny = dy2 / d;
                const rvx = p.vx - o.vx;
                const rvy = p.vy - o.vy;
                const speed = rvx * nx + rvy * ny;
                if (speed < 0) continue;
                const impulse = (2 * speed) / (p.mass + o.mass);
                p.vx -= impulse * o.mass * nx;
                p.vy -= impulse * o.mass * ny;
                o.vx += impulse * p.mass * nx;
                o.vy += impulse * p.mass * ny;
              } else {
                const mergeForce = (minD - d) / minD;
                p.glowMultiplier += mergeForce * 0.4;
                o.glowMultiplier += mergeForce * 0.4;
              }
            }
          }
        }

        p.x += p.vx;
        p.y += p.vy;

        if (p.x < -4) p.x = width + 4;
        if (p.x > width + 4) p.x = -4;
        if (p.y < -4) p.y = height + 4;
        if (p.y > height + 4) p.y = -4;
      }
    };

    const tick = () => {
      update();
      draw();
      frameId = requestAnimationFrame(tick);
    };

    const start = () => {
      if (running) return;
      running = true;
      frameId = requestAnimationFrame(tick);
    };

    const stop = () => {
      running = false;
      cancelAnimationFrame(frameId);
    };

    const reset = () => {
      createStars();
      if (!running) draw();
    };

    const retune = () => {
      retuneStars();
      if (!running) draw();
    };

    // Track cursor cleanly across the full hero bounds (even over fixed nav or buttons)
    const handleWindowMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (x >= 0 && x <= rect.width && y >= 0 && y <= rect.height) {
        mouseRef.current = { x, y };
      } else {
        mouseRef.current = null;
      }
    };

    const clearMouse = () => {
      mouseRef.current = null;
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', handleWindowMouseMove, { passive: true });
    window.addEventListener('blur', clearMouse);
    document.addEventListener('mouseleave', clearMouse);

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);

    const mutationObserver = new MutationObserver(readColor);
    mutationObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'style', 'data-theme'],
    });
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    mql.addEventListener('change', readColor);

    engineRef.current = { start, stop, reset, retune };

    return () => {
      stop();
      engineRef.current = null;
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handleWindowMouseMove);
      window.removeEventListener('blur', clearMouse);
      document.removeEventListener('mouseleave', clearMouse);
      resizeObserver.disconnect();
      mutationObserver.disconnect();
      mql.removeEventListener('change', readColor);
    };
  }, []);

  React.useEffect(() => {
    engineRef.current?.reset();
  }, [starsCount, starsSize]);

  React.useEffect(() => {
    engineRef.current?.retune();
  }, [starsOpacity, movementSpeed, glowIntensity]);

  React.useEffect(() => {
    const engine = engineRef.current;
    if (!playing || !engine) return;
    engine.start();
    return engine.stop;
  }, [playing]);

  const handlePointerMove = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const point = 'touches' in e ? e.touches[0] : e;
    if (!point) return;
    mouseRef.current = {
      x: point.clientX - rect.left,
      y: point.clientY - rect.top,
    };
  };

  return (
    <div
      ref={containerRef}
      data-slot="gravity-stars-background"
      className={cn('relative size-full overflow-hidden', className)}
      onMouseMove={(e) => {
        handlePointerMove(e);
        onMouseMove?.(e);
      }}
      onTouchStart={(e) => {
        handlePointerMove(e);
        props.onTouchStart?.(e);
      }}
      onTouchMove={(e) => {
        handlePointerMove(e);
        onTouchMove?.(e);
      }}
      onTouchEnd={(e) => {
        mouseRef.current = null;
        props.onTouchEnd?.(e);
      }}
      onTouchCancel={(e) => {
        mouseRef.current = null;
        props.onTouchCancel?.(e);
      }}
      {...props}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 block size-full"
      />
      {children}
    </div>
  );
}

function GravityStarsBackground(props: GravityStarsProps) {
  return (
    <ReducedMotionConfig>
      <GravityStarsBackgroundContent {...props} />
    </ReducedMotionConfig>
  );
}

export { GravityStarsBackground, type GravityStarsProps };
