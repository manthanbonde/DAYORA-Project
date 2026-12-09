import { useEffect, useRef } from 'react';
import { focusStore } from './focus-store';
import type { TrackVisualKind } from './focus-tracks';

interface MusicVisualizerProps {
  visualKind: TrackVisualKind;
  isPlaying: boolean;
  isDark: boolean;
  hasError: boolean;
  accentRgb: string;
  secondaryRgb: string;
  glowRgb: string;
}

export function MusicVisualizerCanvas({
  visualKind,
  isPlaying,
  isDark,
  hasError,
  accentRgb,
  secondaryRgb,
  glowRgb,
}: MusicVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    let width = 320;
    let height = 104;
    let rafId = 0;
    let isVisible = true;

    const freqData = new Uint8Array(64);
    const timeData = new Uint8Array(64);

    // Pre-seeded deterministic particle & raindrop pools (zero per-frame allocations)
    const drops = Array.from({ length: 28 }, (_, i) => ({
      x: ((i * 37 + 5) % 98) / 100 + 0.01,
      y: ((i * 53 + 13) % 100) / 100,
      speed: 0.42 + (i % 5) * 0.14,
      len: 7 + (i % 4) * 3,
    }));

    const nodes = Array.from({ length: 18 }, (_, i) => ({
      x: ((i * 29 + 11) % 94) / 100 + 0.03,
      y: ((i * 47 + 7) % 80) / 100 + 0.1,
      vx: (i % 2 ? 1 : -1) * (0.035 + (i % 3) * 0.018),
      vy: (i % 3 ? -1 : 1) * (0.028 + (i % 2) * 0.018),
      r: 1.6 + (i % 3) * 1.0,
    }));

    const bokeh = Array.from({ length: 12 }, (_, i) => ({
      x: ((i * 41 + 9) % 92) / 100 + 0.04,
      y: ((i * 61 + 17) % 76) / 100 + 0.12,
      r: 3 + (i % 4) * 2.2,
      phase: i * 0.85,
    }));

    const drawSmoothWaveform = (
      colorRgb: string,
      alpha: number,
      lineWidth: number,
      ampScale: number,
      yOffset = 0,
    ) => {
      ctx.save();
      ctx.strokeStyle = `rgba(${colorRgb}, ${alpha.toFixed(3)})`;
      ctx.lineWidth = lineWidth;
      ctx.shadowColor = `rgba(${colorRgb}, ${Math.min(0.65, alpha).toFixed(3)})`;
      ctx.shadowBlur = isDark ? 10 : 5;
      ctx.beginPath();
      for (let i = 0; i < timeData.length; i++) {
        const px = (i / (timeData.length - 1)) * width;
        const sample = (timeData[i] - 128) / 128;
        const py = height * 0.5 + yOffset + sample * (height * ampScale);
        if (i === 0) {
          ctx.moveTo(px, py);
        } else {
          const prevX = ((i - 1) / (timeData.length - 1)) * width;
          const prevSample = (timeData[i - 1] - 128) / 128;
          const prevY = height * 0.5 + yOffset + prevSample * (height * ampScale);
          const cx = (prevX + px) * 0.5;
          const cy = (prevY + py) * 0.5;
          ctx.quadraticCurveTo(prevX, prevY, cx, cy);
        }
      }
      ctx.stroke();
      ctx.restore();
    };

    const drawFrame = (nowMs: number, staticOnly = false) => {
      ctx.clearRect(0, 0, width, height);
      const t = nowMs * 0.001;

      const live = isPlaying && !hasError && focusStore.readAnalyser(freqData, timeData);
      let energy = 0;
      let bass = 0;
      if (live) {
        for (let i = 0; i < 24; i++) energy += freqData[i];
        energy = energy / (24 * 255);
        for (let i = 0; i < 6; i++) bass += freqData[i];
        bass = bass / (6 * 255);
      }

      // Soft ambient backdrop pulse
      const bgGlow = ctx.createRadialGradient(
        width * 0.5,
        height * 0.55,
        4,
        width * 0.5,
        height * 0.55,
        width * 0.55,
      );
      const glowAlpha = live ? 0.14 + energy * 0.22 : isDark ? 0.08 : 0.06;
      bgGlow.addColorStop(0, `rgba(${glowRgb}, ${glowAlpha.toFixed(3)})`);
      bgGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = bgGlow;
      ctx.fillRect(0, 0, width, height);

      // Calm idle baseline when paused or unavailable
      if (!live) {
        ctx.strokeStyle = `rgba(${accentRgb}, ${isDark ? 0.28 : 0.3})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(14, height * 0.5);
        ctx.lineTo(width - 14, height * 0.5);
        ctx.stroke();
        return;
      }

      if (visualKind === 'geometric-particles') {
        // Deep Focus: midnight cyan waveform + drifting geometric constellation
        if (!staticOnly && !reducedMotion) {
          for (const nd of nodes) {
            nd.x += nd.vx * (0.007 + energy * 0.025);
            nd.y += nd.vy * (0.007 + energy * 0.025);
            if (nd.x < 0.04 || nd.x > 0.96) nd.vx *= -1;
            if (nd.y < 0.12 || nd.y > 0.88) nd.vy *= -1;
          }
        }
        ctx.strokeStyle = `rgba(${secondaryRgb}, ${(0.12 + energy * 0.28).toFixed(3)})`;
        ctx.lineWidth = 0.9;
        for (let i = 0; i < nodes.length; i++) {
          for (let j = i + 1; j < nodes.length; j++) {
            const dx = (nodes[i].x - nodes[j].x) * width;
            const dy = (nodes[i].y - nodes[j].y) * height;
            if (dx * dx + dy * dy < 3800) {
              ctx.beginPath();
              ctx.moveTo(nodes[i].x * width, nodes[i].y * height);
              ctx.lineTo(nodes[j].x * width, nodes[j].y * height);
              ctx.stroke();
            }
          }
        }
        nodes.forEach((nd, idx) => {
          const bin = freqData[idx % 24] / 255;
          const rad = nd.r + bin * 2.8;
          ctx.fillStyle = `rgba(${accentRgb}, ${(0.42 + bin * 0.48).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(nd.x * width, nd.y * height, rad, 0, Math.PI * 2);
          ctx.fill();
        });
        drawSmoothWaveform(secondaryRgb, 0.72, 1.8, 0.32);
        return;
      }

      if (visualKind === 'rhythmic-bars') {
        // Lo-fi Study: floating bokeh + warm violet-blue equalizer bars
        for (const bk of bokeh) {
          const drift = reducedMotion ? 0 : Math.sin(t * 0.7 + bk.phase) * 4;
          ctx.fillStyle = `rgba(${accentRgb}, ${(0.1 + energy * 0.16).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(bk.x * width, bk.y * height + drift, bk.r + bass * 3, 0, Math.PI * 2);
          ctx.fill();
        }
        const count = 28;
        const gap = 4;
        const barW = Math.max(3, (width - gap * (count - 1) - 18) / count);
        for (let i = 0; i < count; i++) {
          const bin = freqData[Math.min(freqData.length - 1, Math.floor(i * 1.25))] / 255;
          const bh = Math.max(4, bin * (height - 20));
          const x = 9 + i * (barW + gap);
          const y = (height - bh) * 0.5;
          const grad = ctx.createLinearGradient(x, y, x, y + bh);
          grad.addColorStop(0, `rgba(${accentRgb}, ${(0.62 + bin * 0.35).toFixed(3)})`);
          grad.addColorStop(1, `rgba(${secondaryRgb}, ${(0.48 + bin * 0.38).toFixed(3)})`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.roundRect(x, y, barW, bh, 3);
          ctx.fill();
        }
        return;
      }

      if (visualKind === 'flowing-wave') {
        // Piano Flow: slow expanding sound rings + delicate lavender waveforms
        for (let r = 0; r < 3; r++) {
          const phase = ((t * 0.24 + r * 0.33) % 1);
          const radius = 12 + phase * (Math.min(width, height) * 0.48) + bass * 10;
          const alpha = (1 - phase) * (0.32 + energy * 0.35);
          ctx.strokeStyle = `rgba(${secondaryRgb}, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(width * 0.5, height * 0.5, radius, 0, Math.PI * 2);
          ctx.stroke();
        }
        drawSmoothWaveform(accentRgb, 0.78, 2.0, 0.34, 0);
        drawSmoothWaveform(secondaryRgb, 0.42, 1.2, 0.22, 3);
        return;
      }

      if (visualKind === 'rainfall-ripples') {
        // Gentle Rain: soft blurred rainy window glow, slow rainfall & subtle sliding glass droplets
        const winGlow = ctx.createLinearGradient(0, 0, 0, height);
        winGlow.addColorStop(0, `rgba(${glowRgb}, ${isDark ? 0.24 : 0.14})`);
        winGlow.addColorStop(1, `rgba(${accentRgb}, 0.05)`);
        ctx.fillStyle = winGlow;
        ctx.fillRect(0, 0, width, height);

        // Soft blurred window bokeh spots
        for (let b = 0; b < 6; b++) {
          const bx = width * (0.12 + b * 0.16);
          const by = height * (0.34 + ((b % 2) * 0.24));
          const bGrad = ctx.createRadialGradient(bx, by, 2, bx, by, 24);
          bGrad.addColorStop(0, `rgba(${secondaryRgb}, ${(0.08 + energy * 0.08).toFixed(3)})`);
          bGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = bGrad;
          ctx.beginPath();
          ctx.arc(bx, by, 24, 0, Math.PI * 2);
          ctx.fill();
        }

        if (!staticOnly && !reducedMotion) {
          for (const d of drops) {
            d.y += d.speed * (0.0065 + energy * 0.012);
            if (d.y > 1.08) {
              d.y = -0.1;
              d.x = ((d.x * 100 + 23) % 96) / 100 + 0.02;
            }
          }
        }
        ctx.strokeStyle = `rgba(${secondaryRgb}, ${(0.24 + energy * 0.25).toFixed(3)})`;
        ctx.lineWidth = 1.05;
        for (const d of drops) {
          const x = d.x * width;
          const y = d.y * height;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x - 1.5, y + d.len * 0.85);
          ctx.stroke();
        }

        // Subtle water droplets sliding gently down glass
        for (let i = 0; i < 6; i++) {
          const gx = width * (0.14 + i * 0.145);
          const gy = ((t * (0.07 + (i % 3) * 0.02) + i * 0.19) % 1.05) * height;
          ctx.strokeStyle = `rgba(${secondaryRgb}, 0.18)`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(gx, Math.max(0, gy - 14));
          ctx.lineTo(gx, gy);
          ctx.stroke();
          ctx.fillStyle = `rgba(${secondaryRgb}, ${(0.42 + energy * 0.25).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(gx, gy, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
        return;
      }

      if (visualKind === 'ocean-waves') {
        // Ocean Calm: gentle blue coastal gradient, slow underwater light rays & soft flowing particles
        const seaGrad = ctx.createLinearGradient(0, 0, 0, height);
        seaGrad.addColorStop(0, `rgba(${secondaryRgb}, 0.06)`);
        seaGrad.addColorStop(1, `rgba(${glowRgb}, ${isDark ? 0.28 : 0.14})`);
        ctx.fillStyle = seaGrad;
        ctx.fillRect(0, 0, width, height);

        for (let ray = 0; ray < 3; ray++) {
          const rx = width * (0.22 + ray * 0.27) + (reducedMotion ? 0 : Math.sin(t * 0.28 + ray) * 16);
          const rayGrad = ctx.createLinearGradient(rx, 0, rx + 28, height);
          rayGrad.addColorStop(0, `rgba(${secondaryRgb}, ${(0.08 + energy * 0.1).toFixed(3)})`);
          rayGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = rayGrad;
          ctx.beginPath();
          ctx.moveTo(rx - 18, 0);
          ctx.lineTo(rx + 14, 0);
          ctx.lineTo(rx + 42, height);
          ctx.lineTo(rx - 6, height);
          ctx.closePath();
          ctx.fill();
        }

        // Soft flowing water particles
        for (const bk of bokeh) {
          const px = ((bk.x + (reducedMotion ? 0 : t * 0.015)) % 1) * width;
          const py = bk.y * height + (reducedMotion ? 0 : Math.sin(t * 0.6 + bk.phase) * 4);
          ctx.fillStyle = `rgba(${secondaryRgb}, ${(0.22 + energy * 0.24).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(px, py, 1.3 + (bk.r * 0.18), 0, Math.PI * 2);
          ctx.fill();
        }

        for (let l = 0; l < 3; l++) {
          ctx.beginPath();
          const col = l === 1 ? secondaryRgb : accentRgb;
          ctx.strokeStyle = `rgba(${col}, ${(0.58 - l * 0.14).toFixed(2)})`;
          ctx.lineWidth = l === 0 ? 1.9 : 1.2;
          for (let i = 0; i < timeData.length; i++) {
            const px = (i / (timeData.length - 1)) * width;
            const sample = (timeData[i] - 128) / 128;
            const mod = Math.sin(t * (0.55 + l * 0.18) + i * 0.16 + l) * (4.5 + energy * 7);
            const py = height * (0.52 + l * 0.06) + sample * (height * 0.18) + mod;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
        return;
      }

      // organic-canopy (Forest Morning): warm morning sunbeams through trees, gentle leaf sway & floating dust
      for (let beam = 0; beam < 3; beam++) {
        const bx = width * (0.16 + beam * 0.28) + (reducedMotion ? 0 : Math.sin(t * 0.22 + beam) * 12);
        const sunGrad = ctx.createLinearGradient(bx, 0, bx + 48, height);
        sunGrad.addColorStop(0, `rgba(${secondaryRgb}, ${(0.14 + energy * 0.1).toFixed(3)})`);
        sunGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = sunGrad;
        ctx.beginPath();
        ctx.moveTo(bx - 16, 0);
        ctx.lineTo(bx + 20, 0);
        ctx.lineTo(bx + 64, height);
        ctx.lineTo(bx + 12, height);
        ctx.closePath();
        ctx.fill();
      }

      // Gentle swaying leaves silhouettes
      for (let lf = 0; lf < 5; lf++) {
        const lx = width * (0.1 + lf * 0.2);
        const sway = reducedMotion ? 0 : Math.sin(t * 0.6 + lf * 1.3) * 5;
        ctx.save();
        ctx.translate(lx + sway, height * (0.18 + (lf % 2) * 0.1));
        ctx.rotate(0.35 + (sway * 0.02));
        ctx.fillStyle = `rgba(${accentRgb}, 0.22)`;
        ctx.beginPath();
        ctx.ellipse(0, 0, 10, 4.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Delicate sunlit dust particles
      for (const bk of bokeh) {
        const dx = reducedMotion ? 0 : Math.cos(t * 0.35 + bk.phase) * 7;
        const dy = reducedMotion ? 0 : Math.sin(t * 0.42 + bk.phase) * 5;
        const bin = freqData[Math.floor(bk.phase * 3) % 24] / 255;
        ctx.fillStyle = `rgba(${secondaryRgb}, ${(0.28 + bin * 0.38).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(bk.x * width + dx, bk.y * height + dy, 1.3 + bin * 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      drawSmoothWaveform(accentRgb, 0.56, 1.5, 0.22);
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(180, Math.floor(rect.width));
      height = Math.max(72, Math.floor(rect.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawFrame(performance.now(), true);
    };

    const startLoop = () => {
      if (!rafId && isPlaying && !hasError && !reducedMotion && isVisible && !document.hidden) {
        rafId = window.requestAnimationFrame(loop);
      }
    };

    const loop = (now: number) => {
      drawFrame(now, false);
      if (isPlaying && !hasError && !reducedMotion && isVisible && !document.hidden) {
        rafId = window.requestAnimationFrame(loop);
      } else {
        rafId = 0;
      }
    };

    const handleVisibility = () => {
      if (document.hidden && rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      } else {
        startLoop();
      }
    };

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              isVisible = entries[0]?.isIntersecting ?? true;
              if (!isVisible && rafId) {
                window.cancelAnimationFrame(rafId);
                rafId = 0;
              } else {
                startLoop();
              }
            },
            { threshold: 0.05 },
          )
        : null;
    io?.observe(canvas);

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(canvas);
    document.addEventListener('visibilitychange', handleVisibility);
    resize();
    startLoop();

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', handleVisibility);
      ro?.disconnect();
      io?.disconnect();
    };
  }, [visualKind, isPlaying, isDark, hasError, accentRgb, secondaryRgb, glowRgb]);

  return (
    <canvas
      ref={canvasRef}
      className="fs-visualizer-canvas"
      aria-label={isPlaying && !hasError ? 'Live audio visualization' : 'Audio visualization idle'}
    />
  );
}
