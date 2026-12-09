/* DAYORA Motion Runtime
 * Implements Motion (motion.dev) vanilla JS animate/stagger/spring patterns over WAAPI,
 * React Bits (SpotlightCard, CountUp, ClickSpark), Aceternity (sliding nav pill),
 * and Lottie-inspired theme-adaptive vector empty states.
 */
(() => {
  const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const isReduced = () => reducedQuery.matches;

  // Approximate spring curve via cubic-bezier or multi-point linear()
  function springEasing(bounce = 0.28) {
    if (typeof CSS !== 'undefined' && CSS.supports && CSS.supports('animation-timing-function', 'linear(0, 1)')) {
      return bounce > 0.3
        ? 'linear(0, 0.009, 0.035 2.1%, 0.141 4.4%, 0.723 12.9%, 0.938 16.7%, 1.017, 1.077, 1.106, 1.113 24.3%, 1.107 26.2%, 1.033 34%, 1.006 37.9%, 0.989 42.1%, 0.985 46.7%, 1)'
        : 'cubic-bezier(0.22, 1, 0.36, 1)';
    }
    return 'cubic-bezier(0.22, 1, 0.36, 1)';
  }

  function spring(opts = {}) {
    return {
      easing: springEasing(opts.bounce ?? 0.25),
      duration: (opts.duration ?? 0.45) * 1000,
    };
  }

  function stagger(stepSec = 0.045, opts = {}) {
    const startMs = (opts.start || 0) * 1000;
    const stepMs = stepSec * 1000;
    return (index) => startMs + Math.min(index, 12) * stepMs;
  }

  function resolveElements(target) {
    if (!target) return [];
    if (typeof target === 'string') return Array.from(document.querySelectorAll(target));
    if (target instanceof Element) return [target];
    return Array.from(target).filter((el) => el instanceof Element);
  }

  // Motion-compatible animate(target, keyframes, options)
  function animate(target, keyframes, options = {}) {
    const els = resolveElements(target);
    if (!els.length) return [];
    const reduced = isReduced();
    const springCfg = options.type === spring ? spring(options) : null;
    const duration = reduced ? 0 : (springCfg ? springCfg.duration : (options.duration ?? 0.35) * 1000);
    const easing = springCfg ? springCfg.easing : (options.easing || 'cubic-bezier(0.22, 1, 0.36, 1)');
    const delayOpt = options.delay ?? 0;

    return els.map((el, i) => {
      if (reduced || typeof el.animate !== 'function') {
        if (keyframes.opacity !== undefined) el.style.opacity = String(Array.isArray(keyframes.opacity) ? keyframes.opacity.at(-1) : keyframes.opacity);
        if (keyframes.transform !== undefined) el.style.transform = String(Array.isArray(keyframes.transform) ? keyframes.transform.at(-1) : keyframes.transform);
        return null;
      }
      const delay = typeof delayOpt === 'function' ? delayOpt(i, els.length) : delayOpt * 1000;
      const frames = [];
      const keys = Object.keys(keyframes);
      const from = {};
      const to = {};
      for (const k of keys) {
        const val = keyframes[k];
        if (Array.isArray(val)) {
          from[k] = val[0];
          to[k] = val[val.length - 1];
        } else {
          to[k] = val;
        }
      }
      if (Object.keys(from).length) frames.push(from);
      frames.push(to);
      return el.animate(frames, {
        duration,
        delay,
        easing,
        fill: options.fill || 'both',
      });
    });
  }

  // Aceternity-style sliding active indicator in sidebar #nav
  function syncNavPill(instant = false) {
    const nav = document.getElementById('nav');
    if (!nav) return;
    let pill = nav.querySelector('.nav-active-pill');
    if (!pill) {
      pill = document.createElement('span');
      pill.className = 'nav-active-pill';
      pill.setAttribute('aria-hidden', 'true');
      nav.prepend(pill);
    }
    const active = nav.querySelector('button.active');
    if (!active) {
      pill.style.opacity = '0';
      return;
    }
    if (instant || isReduced()) {
      pill.style.transition = 'none';
    } else {
      pill.style.transition = '';
    }
    pill.style.height = `${active.offsetHeight}px`;
    pill.style.transform = `translateY(${active.offsetTop}px)`;
    pill.style.opacity = '1';
    if (instant || isReduced()) {
      void pill.offsetHeight;
      pill.style.transition = '';
    }
  }

  // React Bits CountUp for numeric KPIs (.stat-value)
  function countUpStats(root = document) {
    if (isReduced()) return;
    const nodes = root.querySelectorAll('.stat-value');
    nodes.forEach((el, idx) => {
      const raw = el.textContent.trim();
      const match = raw.match(/^(\d+(?:\.\d+)?)(.*)$/);
      if (!match) return;
      const target = Number(match[1]);
      const suffix = match[2] || '';
      if (!Number.isFinite(target) || target === 0) return;
      const hasDecimal = match[1].includes('.');
      const duration = 420 + idx * 45;
      const start = performance.now();
      const step = (now) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        const val = target * eased;
        el.textContent = (hasDecimal ? val.toFixed(1) : Math.round(val)) + suffix;
        if (t < 1) requestAnimationFrame(step);
        else el.textContent = raw;
      };
      requestAnimationFrame(step);
    });
  }

  // React Bits ClickSpark micro-celebration on task completion
  let sparkLayer = null;
  function getSparkLayer() {
    if (!sparkLayer || !sparkLayer.isConnected) {
      sparkLayer = document.createElement('div');
      sparkLayer.className = 'duezy-spark-layer';
      sparkLayer.setAttribute('aria-hidden', 'true');
      document.body.appendChild(sparkLayer);
    }
    return sparkLayer;
  }

  function sparkAt(target) {
    if (isReduced()) return;
    let x = window.innerWidth - 60;
    let y = 96;
    if (target && typeof target.getBoundingClientRect === 'function') {
      const r = target.getBoundingClientRect();
      if (r.width || r.height) {
        x = r.left + r.width / 2;
        y = r.top + r.height / 2;
      }
    }
    const layer = getSparkLayer();
    const colors = ['var(--green)', 'var(--violet)', 'var(--blue)', 'var(--purple)'];
    const count = 8;
    const frag = document.createDocumentFragment();
    const created = [];
    for (let i = 0; i < count; i++) {
      const s = document.createElement('span');
      s.className = 'duezy-spark';
      s.style.left = `${x}px`;
      s.style.top = `${y}px`;
      s.style.background = colors[i % colors.length];
      s.style.setProperty('--ang', `${(360 / count) * i + 22}deg`);
      frag.appendChild(s);
      created.push(s);
    }
    layer.appendChild(frag);
    window.setTimeout(() => created.forEach((s) => s.remove()), 520);
  }

  // Delegated SpotlightCard & Chromatic Button pointer glow (desktop fine pointer only)
  let spotRaf = 0;
  let lastCard = null;
  let lastChromatic = null;
  let lastEvent = null;
  if (finePointer.matches) {
    document.addEventListener('pointermove', (e) => {
      lastEvent = e;
      if (spotRaf || isReduced()) return;
      spotRaf = requestAnimationFrame(() => {
        spotRaf = 0;
        const ev = lastEvent;
        if (!ev) return;
        const el = ev.target instanceof Element ? ev.target : null;
        const card = el ? el.closest('.card') : null;
        if (lastCard && lastCard !== card) {
          lastCard.style.setProperty('--spot-opacity', '0');
          lastCard = null;
        }
        if (card) {
          if (!card.classList.contains('spotlight-active')) card.classList.add('spotlight-active');
          const rect = card.getBoundingClientRect();
          card.style.setProperty('--mx', `${ev.clientX - rect.left}px`);
          card.style.setProperty('--my', `${ev.clientY - rect.top}px`);
          card.style.setProperty('--spot-opacity', '1');
          lastCard = card;
        }
        const cbtn = el ? el.closest('.rd-chromatic-btn') : null;
        if (cbtn) {
          const r = cbtn.getBoundingClientRect();
          cbtn.style.setProperty('--cx', `${ev.clientX - r.left}px`);
          cbtn.style.setProperty('--cy', `${ev.clientY - r.top}px`);
          lastChromatic = cbtn;
        } else if (lastChromatic) {
          lastChromatic = null;
        }
      });
    }, { passive: true });
  }

  // ReactDrops Topographic Flow (lightweight 2D contour canvas for Hero & Focus Mode)
  let topoCleanup = null;
  function mountTopographicFlow(container, variant = 'hero') {
    if (topoCleanup) {
      topoCleanup();
      topoCleanup = null;
    }
    if (!container) return;
    let canvas = container.querySelector('.rd-topo-canvas');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.className = 'rd-topo-canvas';
      canvas.setAttribute('aria-hidden', 'true');
      container.prepend(canvas);
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let visible = true;
    let width = 0;
    let height = 0;
    let lastDraw = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const resize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawFrame(performance.now() * 0.00045);
    };

    const drawFrame = (t) => {
      ctx.clearRect(0, 0, width, height);
      const isHero = variant === 'hero';
      const lines = isHero ? 7 : 6;
      const baseAlpha = isHero ? 0.13 : 0.09;
      const strokeBase = isHero ? '255, 255, 255' : (document.body.classList.contains('dark') ? '145, 169, 255' : '88, 119, 232');

      ctx.lineWidth = isHero ? 1.1 : 1.0;
      for (let l = 0; l < lines; l++) {
        const frac = (l + 0.7) / (lines + 0.4);
        const baseY = isHero ? height * (0.14 + frac * 0.78) : height * (0.1 + frac * 0.82);
        const amp = isHero ? 14 + (l % 3) * 6 : 18 + (l % 3) * 8;
        ctx.beginPath();
        ctx.strokeStyle = `rgba(${strokeBase}, ${(baseAlpha - l * 0.008).toFixed(3)})`;
        ctx.setLineDash(l % 2 === 1 ? [6, 7] : []);
        const step = Math.max(14, Math.floor(width / 28));
        for (let x = -20; x <= width + 20; x += step) {
          const nx = x / Math.max(width, 320);
          const y = baseY
            + Math.sin(nx * 5.2 + t + l * 0.75) * amp
            + Math.cos(nx * 9.5 - t * 0.7 + l * 1.1) * (amp * 0.42);
          if (x === -20) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.setLineDash([]);
    };

    const tick = (now) => {
      if (!canvas.isConnected) {
        if (topoCleanup) topoCleanup();
        return;
      }
      if (!isReduced() && visible && !document.hidden) {
        drawFrame(now * 0.00055);
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(container);
    const io = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver((entries) => {
          visible = entries[0]?.isIntersecting ?? true;
          if (visible && !isReduced() && !rafId) rafId = requestAnimationFrame(tick);
          else if (!visible && rafId) { cancelAnimationFrame(rafId); rafId = 0; }
        })
      : null;
    io?.observe(container);

    const onVis = () => {
      if (!document.hidden && visible && !isReduced() && !rafId) rafId = requestAnimationFrame(tick);
    };
    document.addEventListener('visibilitychange', onVis);

    resize();
    if (!isReduced()) rafId = requestAnimationFrame(tick);

    topoCleanup = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
      ro?.disconnect();
      io?.disconnect();
      document.removeEventListener('visibilitychange', onVis);
    };
  }

  // ReactDrops Liquid Glass Logo (one-time startup droplet settle on .brandmark)
  let logoBooted = false;
  function initLiquidGlassLogo() {
    const mark = document.querySelector('.sidebar .brandmark');
    if (!mark) return;
    mark.classList.add('rd-liquid-logo');
    if (!logoBooted && !isReduced()) {
      logoBooted = true;
      mark.classList.add('is-intro');
      window.setTimeout(() => mark.classList.remove('is-intro'), 1050);
    }
  }

  // ReactDrops Chromatic Button + Bubble UI wiring
  let lastPomoIndex = -1;
  let lastPomoPage = '';
  function wireReactDropsControls(content, page) {
    content.querySelectorAll('.hero .primary, .focus-controls .primary').forEach((btn) => {
      btn.classList.add('rd-chromatic-btn');
    });
    content.querySelectorAll('.quick-filters, .calendar-views, .pomo-mode').forEach((group) => {
      group.classList.add('rd-bubble-group');
      const btns = Array.from(group.querySelectorAll('button'));
      btns.forEach((btn) => btn.classList.add('rd-bubble-btn'));
      if (group.classList.contains('pomo-mode')) {
        let pill = group.querySelector('.rd-bubble-pill');
        if (!pill) {
          pill = document.createElement('span');
          pill.className = 'rd-bubble-pill';
          pill.setAttribute('aria-hidden', 'true');
          group.prepend(pill);
        }
        const activeIdx = btns.findIndex((b) => b.classList.contains('active'));
        const active = btns[activeIdx];
        if (active) {
          const prev = (lastPomoPage === page && lastPomoIndex >= 0 && lastPomoIndex !== activeIdx) ? btns[lastPomoIndex] : null;
          if (prev && !isReduced()) {
            pill.style.transition = 'none';
            pill.style.width = `${prev.offsetWidth}px`;
            pill.style.transform = `translateX(${prev.offsetLeft}px)`;
            pill.style.opacity = '1';
            requestAnimationFrame(() => {
              pill.style.transition = '';
              pill.style.width = `${active.offsetWidth}px`;
              pill.style.transform = `translateX(${active.offsetLeft}px)`;
            });
          } else {
            pill.style.transition = 'none';
            pill.style.width = `${active.offsetWidth}px`;
            pill.style.transform = `translateX(${active.offsetLeft}px)`;
            pill.style.opacity = '1';
            requestAnimationFrame(() => { pill.style.transition = ''; });
          }
          lastPomoIndex = activeIdx;
          lastPomoPage = page;
        }
      }
    });
  }

  // Calendar transition state
  let pendingCalAnim = '';
  function setCalTransition(kind) {
    pendingCalAnim = kind; // 'cal-slide-next' | 'cal-slide-prev' | 'cal-view-switch'
  }

  // ReactDrops Depth Field (3D Z-depth ambient cards/nodes for Student Toolbox)
  let depthCleanup = null;
  function mountDepthField(container) {
    if (depthCleanup) {
      depthCleanup();
      depthCleanup = null;
    }
    if (!container) return;
    container.classList.add('rd-depth-host');
    let canvas = container.querySelector('.rd-depth-canvas');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.className = 'rd-depth-canvas';
      canvas.setAttribute('aria-hidden', 'true');
      container.prepend(canvas);
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let width = 1, height = 1, rafId = 0, lastDraw = 0, visible = true;
    let mx = 0, my = 0;

    const items = Array.from({ length: 16 }, (_, i) => ({
      x: (((i * 73) % 100) / 100 - 0.5) * 1.4,
      y: (((i * 41) % 100) / 100 - 0.5) * 1.2,
      z: 0.18 + (i / 16) * 1.15,
      w: 22 + (i % 4) * 10,
      h: 14 + (i % 3) * 8,
      hue: i % 3 === 0 ? '98, 217, 234' : i % 3 === 1 ? '107, 118, 238' : '162, 116, 228',
    }));

    const resize = () => {
      const r = container.getBoundingClientRect();
      width = Math.max(1, Math.floor(r.width));
      height = Math.max(1, Math.floor(r.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(0);
    };

    const draw = (dt) => {
      ctx.clearRect(0, 0, width, height);
      const dark = document.body.classList.contains('dark');
      const alphaScale = dark ? 0.16 : 0.11;
      for (const p of items) {
        if (dt > 0) {
          p.z -= dt * 0.14;
          if (p.z <= 0.12) p.z = 1.32;
        }
        const scale = 0.55 / p.z;
        const sx = width * 0.5 + (p.x * width * 0.52 + mx * 24) * scale;
        const sy = height * 0.5 + (p.y * height * 0.52 + my * 18) * scale;
        const rw = p.w * scale;
        const rh = p.h * scale;
        const fade = Math.min(1, (1.32 - p.z) * 1.8) * Math.min(1, (p.z - 0.12) * 3.2);
        if (fade <= 0.02) continue;

        ctx.save();
        ctx.translate(sx, sy);
        ctx.fillStyle = `rgba(${p.hue}, ${(alphaScale * fade).toFixed(3)})`;
        ctx.strokeStyle = `rgba(${p.hue}, ${(alphaScale * 1.9 * fade).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(-rw / 2, -rh / 2, rw, rh, 5 * scale);
        else ctx.rect(-rw / 2, -rh / 2, rw, rh);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    };

    const onMove = (e) => {
      if (!finePointer.matches) return;
      const r = container.getBoundingClientRect();
      mx = ((e.clientX - r.left) / Math.max(r.width, 1) - 0.5) * 2;
      my = ((e.clientY - r.top) / Math.max(r.height, 1) - 0.5) * 2;
    };
    if (finePointer.matches) container.addEventListener('pointermove', onMove, { passive: true });

    const tick = (now) => {
      if (!canvas.isConnected) {
        if (depthCleanup) depthCleanup();
        return;
      }
      if (!isReduced() && visible && !document.hidden) {
        if (!lastDraw) lastDraw = now;
        const dt = Math.min(now - lastDraw, 50) / 1000;
        lastDraw = now;
        draw(dt);
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
        lastDraw = 0;
      }
    };

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(container);
    const io = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver((entries) => {
          visible = entries[0]?.isIntersecting ?? true;
          if (visible && !isReduced() && !rafId) rafId = requestAnimationFrame(tick);
          else if (!visible && rafId) { cancelAnimationFrame(rafId); rafId = 0; }
        })
      : null;
    io?.observe(container);

    resize();
    if (!isReduced()) rafId = requestAnimationFrame(tick);

    depthCleanup = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
      ro?.disconnect();
      io?.disconnect();
      container.removeEventListener('pointermove', onMove);
    };
  }

  // ReactDrops Fluid Typing (opening wave, natural cadence, caret liquid ripples & tap waves)
  let fluidCleanups = [];
  const typedOnceKeys = new Set();
  let quoteTypedPending = false;
  let aiRepliedPending = false;

  function clearFluidTypings() {
    while (fluidCleanups.length) {
      const fn = fluidCleanups.pop();
      try { fn(); } catch {}
    }
  }

  function mountFluidTyping(el, opts = {}) {
    if (!el || isReduced()) return;
    if (el.dataset.fluidMounted === '1') return;
    if (opts.sessionKey) {
      if (typedOnceKeys.has(opts.sessionKey)) return;
      typedOnceKeys.add(opts.sessionKey);
    }
    const fullText = el.textContent.trim();
    if (!fullText) return;

    el.dataset.fluidMounted = '1';
    el.setAttribute('aria-label', fullText);
    el.innerHTML = `<span class="rd-fluid-wrap is-interactive"><canvas class="rd-fluid-canvas" aria-hidden="true"></canvas><span class="rd-fluid-text"></span><span class="rd-fluid-caret" aria-hidden="true"></span></span>`;

    const wrap = el.querySelector('.rd-fluid-wrap');
    const canvas = el.querySelector('.rd-fluid-canvas');
    const textEl = el.querySelector('.rd-fluid-text');
    const caretEl = el.querySelector('.rd-fluid-caret');
    const ctx = canvas?.getContext('2d');
    if (!wrap || !canvas || !textEl || !caretEl || !ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const charMs = opts.charMs ?? 20;
    const stepChars = opts.stepChars ?? 1;
    const rippleRgb = opts.lightInk ? '225, 245, 255' : '98, 217, 234';
    let w = 260, h = 56, rafId = 0, timerId = 0, idx = 0, alive = true;
    const ripples = [];

    const syncSize = () => {
      const r = canvas.getBoundingClientRect();
      w = Math.max(120, Math.floor(r.width));
      h = Math.max(44, Math.floor(r.height));
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const spawnRipple = (x, y, maxR = 32) => {
      if (!alive) return;
      ripples.push({ x, y, r: 3, maxR, alpha: opts.lightInk ? 0.42 : 0.55 });
      if (ripples.length > 14) ripples.shift();
      if (!rafId) rafId = requestAnimationFrame(tick);
    };

    const tick = () => {
      if (!alive || !canvas.isConnected) {
        rafId = 0;
        return;
      }
      ctx.clearRect(0, 0, w, h);
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += 1.05;
        rp.alpha *= 0.935;
        if (rp.alpha < 0.02 || rp.r >= rp.maxR) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.54, 0, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${rippleRgb}, ${rp.alpha.toFixed(3)})`;
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }
      if (ripples.length) rafId = requestAnimationFrame(tick);
      else rafId = 0;
    };

    const onTap = (e) => {
      const r = canvas.getBoundingClientRect();
      spawnRipple(e.clientX - r.left, e.clientY - r.top, 46);
    };
    wrap.addEventListener('pointerdown', onTap, { passive: true });

    syncSize();
    spawnRipple(w * 0.42, h * 0.5, 56);

    const stepType = () => {
      if (!alive || !textEl.isConnected) return;
      idx = Math.min(fullText.length, idx + stepChars);
      textEl.textContent = fullText.slice(0, idx);
      if (idx % Math.max(2, stepChars * 3) === 1 || idx === fullText.length) {
        const cRect = canvas.getBoundingClientRect();
        const kRect = caretEl.getBoundingClientRect();
        const cx = Math.max(16, Math.min(w - 16, kRect.left - cRect.left));
        const cy = Math.max(14, Math.min(h - 14, kRect.top - cRect.top + kRect.height * 0.5));
        spawnRipple(cx, cy, idx === fullText.length ? 42 : 26);
      }
      if (idx < fullText.length) {
        timerId = window.setTimeout(stepType, charMs + (idx % 3) * 5);
      } else {
        window.setTimeout(() => { if (caretEl.isConnected) caretEl.classList.add('is-done'); }, 700);
      }
    };
    timerId = window.setTimeout(stepType, 55);

    fluidCleanups.push(() => {
      alive = false;
      clearTimeout(timerId);
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
      wrap.removeEventListener('pointerdown', onTap);
    });
  }

  function animateDockReply(panel) {
    if (!aiRepliedPending || !panel || isReduced()) {
      aiRepliedPending = false;
      return;
    }
    aiRepliedPending = false;
    const msgs = panel.querySelectorAll('.aura-message.aura-ai .aura-markdown p');
    const target = msgs[msgs.length - 1];
    if (target && target.textContent.trim().length <= 240 && !target.querySelector('strong, code, a')) {
      mountFluidTyping(target, { charMs: 12, stepChars: 2 });
    }
  }

  // ReactDrops Shape Physics (Isolated interactive 2D rigid-body study tokens in Achievement Gallery)
  let physicsCleanup = null;
  function mountShapePhysics(panel) {
    if (physicsCleanup) {
      physicsCleanup();
      physicsCleanup = null;
    }
    if (!panel) return;
    let stage = panel.querySelector('.rd-physics-stage');
    if (!stage) {
      stage = document.createElement('div');
      stage.className = 'rd-physics-stage';
      stage.innerHTML = `<canvas class="rd-physics-canvas" aria-label="Interactive achievement study tokens"></canvas><span class="rd-physics-caption">Interactive study tokens · hover or click to toss</span>`;
      panel.appendChild(stage);
    }
    const canvas = stage.querySelector('.rd-physics-canvas');
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let w = 320, h = 92, rafId = 0, visible = true;
    const palette = ['#287FA3', '#35B8C8', '#23845B', '#48C995', '#A96819'];
    const kinds = ['hex', 'star', 'diamond', 'circle', 'pill'];

    const bodies = Array.from({ length: 12 }, (_, i) => ({
      x: 34 + (i * 52) % 260,
      y: 16 + (i % 3) * 14,
      vx: ((i % 2 ? 1 : -1) * 0.6),
      vy: 0,
      r: 10 + (i % 3) * 2.5,
      ang: (i * 0.6) % (Math.PI * 2),
      va: (i % 2 ? 0.02 : -0.02),
      kind: kinds[i % kinds.length],
      color: palette[i % palette.length],
    }));

    const resize = () => {
      const r = stage.getBoundingClientRect();
      w = Math.max(120, Math.floor(r.width));
      h = Math.max(60, Math.floor(r.height));
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      bodies.forEach((b, i) => {
        b.x = Math.min(w - b.r - 4, Math.max(b.r + 4, ((i + 0.5) / bodies.length) * (w - 40) + 20));
        if (isReduced()) b.y = h - b.r - 6;
      });
      drawShapes();
    };

    const drawShape = (b) => {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.ang);
      ctx.fillStyle = b.color;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      if (b.kind === 'circle') {
        ctx.arc(0, 0, b.r * 0.78, 0, Math.PI * 2);
      } else if (b.kind === 'pill') {
        if (ctx.roundRect) ctx.roundRect(-b.r, -b.r * 0.5, b.r * 2, b.r, b.r * 0.5);
        else ctx.rect(-b.r, -b.r * 0.5, b.r * 2, b.r);
      } else if (b.kind === 'diamond') {
        ctx.moveTo(0, -b.r * 0.9);
        ctx.lineTo(b.r * 0.78, 0);
        ctx.lineTo(0, b.r * 0.9);
        ctx.lineTo(-b.r * 0.78, 0);
        ctx.closePath();
      } else if (b.kind === 'hex') {
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3;
          const px = Math.cos(a) * b.r * 0.85;
          const py = Math.sin(a) * b.r * 0.85;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
      } else {
        for (let k = 0; k < 10; k++) {
          const rad = k % 2 === 0 ? b.r * 0.95 : b.r * 0.44;
          const a = (k * Math.PI) / 5;
          const px = Math.cos(a) * rad;
          const py = Math.sin(a) * rad;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
      }
      ctx.fill();
      ctx.restore();
    };

    const drawShapes = () => {
      ctx.clearRect(0, 0, w, h);
      bodies.forEach(drawShape);
    };

    const stepPhysics = () => {
      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];
        b.vy += 0.24;
        b.vx *= 0.99;
        b.vy *= 0.99;
        b.x += b.vx;
        b.y += b.vy;
        b.ang += b.va + b.vx * 0.015;
        if (b.x < b.r + 3) { b.x = b.r + 3; b.vx = Math.abs(b.vx) * 0.72; }
        if (b.x > w - b.r - 3) { b.x = w - b.r - 3; b.vx = -Math.abs(b.vx) * 0.72; }
        if (b.y > h - b.r - 4) {
          b.y = h - b.r - 4;
          b.vy = -Math.abs(b.vy) * 0.48;
          if (Math.abs(b.vy) < 0.35) b.vy = 0;
          b.vx *= 0.94;
          b.va *= 0.9;
        }
        if (b.y < b.r + 2) { b.y = b.r + 2; b.vy = Math.abs(b.vy) * 0.5; }
      }
      // Simple pairwise circle separation
      for (let i = 0; i < bodies.length; i++) {
        for (let j = i + 1; j < bodies.length; j++) {
          const a = bodies[i], b = bodies[j];
          const dx = b.x - a.x, dy = b.y - a.y;
          const minD = a.r + b.r;
          const distSq = dx * dx + dy * dy;
          if (distSq > 0.01 && distSq < minD * minD) {
            const dist = Math.sqrt(distSq);
            const overlap = (minD - dist) * 0.5;
            const nx = dx / dist, ny = dy / dist;
            a.x -= nx * overlap; a.y -= ny * overlap;
            b.x += nx * overlap; b.y += ny * overlap;
            const push = 0.28;
            a.vx -= nx * push; a.vy -= ny * push;
            b.vx += nx * push; b.vy += ny * push;
          }
        }
      }
    };

    const tick = () => {
      if (!canvas.isConnected) {
        if (physicsCleanup) physicsCleanup();
        return;
      }
      if (!isReduced() && visible && !document.hidden) {
        stepPhysics();
        drawShapes();
        rafId = requestAnimationFrame(tick);
      }
    };

    const nudge = (clientX, clientY, power = 1) => {
      if (isReduced()) return;
      const r = canvas.getBoundingClientRect();
      const px = clientX - r.left, py = clientY - r.top;
      for (const b of bodies) {
        const dx = b.x - px, dy = b.y - py;
        const d = Math.hypot(dx, dy);
        if (d < 72) {
          const f = ((72 - d) / 72) * 3.8 * power;
          b.vx += (dx / Math.max(d, 4)) * f;
          b.vy -= (1.8 + Math.random() * 2.2) * power;
          b.va = (Math.random() - 0.5) * 0.14;
        }
      }
    };
    const onMove = (e) => nudge(e.clientX, e.clientY, 0.35);
    const onClick = (e) => nudge(e.clientX, e.clientY, 1.8);
    canvas.addEventListener('pointermove', onMove, { passive: true });
    canvas.addEventListener('click', onClick);

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(stage);
    const io = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver((entries) => {
          visible = entries[0]?.isIntersecting ?? true;
          if (visible && !isReduced() && !rafId) rafId = requestAnimationFrame(tick);
          else if (!visible && rafId) { cancelAnimationFrame(rafId); rafId = 0; }
        })
      : null;
    io?.observe(stage);

    resize();
    if (!isReduced()) rafId = requestAnimationFrame(tick);

    physicsCleanup = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
      ro?.disconnect();
      io?.disconnect();
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('click', onClick);
    };
  }

  // ReactDrops Showcase Pointer (On-demand interactive guided tour — never permanent)
  let activeTourCleanup = null;
  function startShowcaseTour() {
    if (activeTourCleanup) {
      activeTourCleanup();
      activeTourCleanup = null;
    }
    const steps = [
      { sel: '.hero .primary', title: 'Add assignments fast', body: 'Create coursework with due dates, priority levels, and step-by-step checklists.' },
      { sel: '[data-page="Study Planner"]', title: 'Plan realistic study blocks', body: 'Map focused study sessions onto your week and track completion.' },
      { sel: '[data-page="Focus Mode"]', title: 'Distraction-free Pomodoro', body: 'Run timed focus & break sprints that log straight to your study streak.' },
      { sel: '.zyra-robot-launcher', title: 'Ask Tasky anytime', body: 'Open the assistant dock for study coaching, deadline analysis, and smart schedules.' },
    ].filter((s) => document.querySelector(s.sel));
    if (!steps.length) return;

    const layer = document.createElement('div');
    layer.className = 'rd-showcase-layer';
    layer.innerHTML = `
      <div class="rd-showcase-highlight"></div>
      <div class="rd-showcase-ripple"></div>
      <div class="rd-showcase-pointer">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M5 3L19 10.5L12.4 12.8L9.8 19.5L5 3Z" fill="var(--violet)" stroke="#ffffff" stroke-width="1.6" stroke-linejoin="round"/>
        </svg>
        <span class="rd-showcase-badge">Tasky Guide</span>
      </div>
      <div class="rd-showcase-card" role="dialog" aria-label="Workspace tour">
        <div class="rd-showcase-card-top">
          <span id="rdTourStepLabel">TOUR · 1 / ${steps.length}</span>
          <button class="textbutton" id="rdTourClose" type="button">Skip</button>
        </div>
        <strong id="rdTourTitle"></strong>
        <p id="rdTourBody"></p>
        <div class="rd-showcase-card-actions">
          <button class="primary" id="rdTourNext" type="button">Next →</button>
        </div>
      </div>
    `;
    document.body.appendChild(layer);

    const hl = layer.querySelector('.rd-showcase-highlight');
    const ptr = layer.querySelector('.rd-showcase-pointer');
    const rip = layer.querySelector('.rd-showcase-ripple');
    const stepLabel = layer.querySelector('#rdTourStepLabel');
    const titleEl = layer.querySelector('#rdTourTitle');
    const bodyEl = layer.querySelector('#rdTourBody');
    const nextBtn = layer.querySelector('#rdTourNext');
    const closeBtn = layer.querySelector('#rdTourClose');

    let idx = 0;
    let popTimer = 0;

    const showStep = (i) => {
      const s = steps[i];
      const target = document.querySelector(s.sel);
      if (!target) { finish(); return; }
      const r = target.getBoundingClientRect();
      hl.style.left = `${r.left - 5}px`;
      hl.style.top = `${r.top - 5}px`;
      hl.style.width = `${r.width + 10}px`;
      hl.style.height = `${r.height + 10}px`;
      hl.style.opacity = '1';

      const px = Math.min(window.innerWidth - 110, Math.max(12, r.left + r.width * 0.58));
      const py = Math.min(window.innerHeight - 90, Math.max(12, r.top + r.height * 0.58));
      ptr.style.opacity = '1';
      ptr.style.transform = `translate3d(${px}px, ${py}px, 0)`;

      clearTimeout(popTimer);
      popTimer = window.setTimeout(() => {
        ptr.classList.add('is-clicking');
        rip.style.left = `${px}px`;
        rip.style.top = `${py}px`;
        rip.classList.remove('is-pop');
        void rip.offsetWidth;
        rip.classList.add('is-pop');
        window.setTimeout(() => ptr.classList.remove('is-clicking'), 180);
      }, isReduced() ? 0 : 420);

      stepLabel.textContent = `TOUR · ${i + 1} / ${steps.length}`;
      titleEl.textContent = s.title;
      delete bodyEl.dataset.fluidMounted;
      bodyEl.textContent = s.body;
      mountFluidTyping(bodyEl, { charMs: 14, stepChars: 2 });
      nextBtn.textContent = i === steps.length - 1 ? 'Done ✓' : 'Next →';
    };

    const finish = () => {
      clearTimeout(popTimer);
      document.removeEventListener('keydown', onKey);
      layer.remove();
      activeTourCleanup = null;
    };
    const onKey = (e) => { if (e.key === 'Escape') finish(); };
    document.addEventListener('keydown', onKey);
    closeBtn.onclick = finish;
    nextBtn.onclick = () => {
      if (idx < steps.length - 1) {
        idx++;
        showStep(idx);
      } else {
        finish();
      }
    };

    activeTourCleanup = finish;
    requestAnimationFrame(() => showStep(0));
  }

  // Highlight recently added or edited item
  let highlightId = '';
  function markUpdatedId(id) {
    highlightId = id || '';
  }

  // Exit animation helper before DOM removal
  function animateExit(el, done) {
    if (!el || isReduced()) {
      done();
      return;
    }
    el.classList.add('is-exiting-row');
    window.setTimeout(done, 190);
  }

  // Legacy Focus Mode particles removed (replaced by FocusStudio)
  let focusParticlesCleanup = null;

  // Run coordinated page animations after renderPage()
  function runPageAnimations(page, pageChanged) {
    const content = document.getElementById('content');
    if (!content) return;

    initLiquidGlassLogo();
    wireReactDropsControls(content, page);

    // Ensure hero has MovingBorder beam element + Topographic Flow on Dashboard
    const hero = content.querySelector('.hero');
    if (hero) {
      if (!hero.querySelector('.hero-beam')) {
        hero.insertAdjacentHTML('afterbegin', '<span class="hero-beam" aria-hidden="true"></span>');
      }
      mountTopographicFlow(hero, 'hero');
    } else if (topoCleanup) {
      topoCleanup();
      topoCleanup = null;
    }
    if (focusParticlesCleanup) {
      focusParticlesCleanup();
      focusParticlesCleanup = null;
    }

    // ReactDrops Depth Field on Student Toolbox home
    const toolboxGrid = content.querySelector('.toolbox-grid');
    const toolboxPanel = content.querySelector('#toolboxPanel');
    if (page === 'Student Toolbox' && toolboxGrid && toolboxPanel) {
      mountDepthField(toolboxPanel);
    } else if (depthCleanup) {
      depthCleanup();
      depthCleanup = null;
    }

    // ReactDrops Fluid Typing across thoughtful contextual text areas
    clearFluidTypings();
    const auraTagline = content.querySelector('.aura-welcome .aura-tagline');
    if ((page === 'Tasky' || page === 'ZYRA') && auraTagline) {
      mountFluidTyping(auraTagline, { charMs: 22 });
    }
    aiRepliedPending = false;
    if (page === 'Dashboard') {
      const heroSub = content.querySelector('.hero p');
      if (heroSub) mountFluidTyping(heroSub, { sessionKey: 'dashboard-hero-sub', charMs: 18, lightInk: true });
      if (quoteTypedPending) {
        quoteTypedPending = false;
        const quoteEl = content.querySelector('.quote-widget blockquote');
        if (quoteEl) mountFluidTyping(quoteEl, { charMs: 16 });
      }
    }
    if (pageChanged) {
      const emptySub = content.querySelector('.duezy-empty-sub');
      if (emptySub) mountFluidTyping(emptySub, { charMs: 16 });
    }

    // ReactDrops Shape Physics isolated inside Achievement Gallery
    const achPanel = content.querySelector('.achievement-panel');
    if (page === 'Progress & Analytics' && achPanel) {
      mountShapePhysics(achPanel);
    } else if (physicsCleanup) {
      physicsCleanup();
      physicsCleanup = null;
    }

    if (pageChanged) {
      content.classList.remove('duezy-page-enter');
      requestAnimationFrame(() => content.classList.add('duezy-page-enter'));
    }

    // Calendar directional slide / view switch
    if (page === 'Calendar' && pendingCalAnim) {
      const days = content.querySelector('.days');
      if (days) {
        days.classList.remove('cal-slide-next', 'cal-slide-prev', 'cal-view-switch');
        days.classList.add(pendingCalAnim);
      }
      pendingCalAnim = '';
    }

    // Highlight newly added / edited item
    if (highlightId) {
      const target = content.querySelector(`[data-item-id="${CSS.escape(highlightId)}"]`);
      if (target) target.classList.add('is-new-item');
      highlightId = '';
    }

    if (!pageChanged || isReduced()) return;

    // Animate upward bars on Dashboard weekly workload & Analytics charts
    content.querySelectorAll('.week-bar, .barcol').forEach((bar, idx) => {
      bar.classList.add('duezy-bar-grow');
      bar.style.animationDelay = `${Math.min(idx, 10) * 45}ms`;
    });

    if (page === 'Dashboard') {
      animate(content.querySelectorAll('.stats .stat'), { opacity: [0, 1], transform: ['translate3d(0,12px,0)', 'translate3d(0,0,0)'] }, { delay: stagger(0.04), duration: 0.36, type: spring, bounce: 0.18 });
      animate(content.querySelectorAll('.widget-grid .dash-widget'), { opacity: [0, 1], transform: ['translate3d(0,14px,0)', 'translate3d(0,0,0)'] }, { delay: stagger(0.045, { start: 0.06 }), duration: 0.38, type: spring, bounce: 0.16 });
      animate(content.querySelectorAll('.workload-grid .workload-card'), { opacity: [0, 1], transform: ['translate3d(0,10px,0)', 'translate3d(0,0,0)'] }, { delay: stagger(0.035, { start: 0.08 }), duration: 0.34, type: spring });
      // Smooth scroll-into-view reveal for lower Dashboard cards
      if (typeof IntersectionObserver !== 'undefined') {
        const lowerCards = content.querySelectorAll('.focus-layout > .card, .grid-main > .card, .subject-strip .mini-subject');
        const revealObs = new IntersectionObserver((entries, obs) => {
          const hit = [];
          for (const e of entries) {
            if (e.isIntersecting) {
              hit.push(e.target);
              obs.unobserve(e.target);
            }
          }
          if (hit.length) {
            animate(hit, { opacity: [0, 1], transform: ['translate3d(0,12px,0)', 'translate3d(0,0,0)'] }, { delay: stagger(0.04), duration: 0.36, type: spring, bounce: 0.15 });
          }
        }, { threshold: 0.06 });
        lowerCards.forEach((el) => {
          const rect = el.getBoundingClientRect();
          if (rect.top > window.innerHeight * 0.92) {
            el.style.opacity = '0';
            revealObs.observe(el);
          } else {
            animate(el, { opacity: [0, 1], transform: ['translate3d(0,10px,0)', 'translate3d(0,0,0)'] }, { delay: 0.08, duration: 0.34, type: spring });
          }
        });
      }
      countUpStats(content);
    } else if (page === 'Progress & Analytics') {
      animate(content.querySelectorAll('.stats .stat, .analytics-grid .card, .heatmap-panel, .achievement-panel'), { opacity: [0, 1], transform: ['translate3d(0,12px,0)', 'translate3d(0,0,0)'] }, { delay: stagger(0.045), duration: 0.36, type: spring, bounce: 0.18 });
      animate(content.querySelectorAll('.achievement-grid .achievement'), { opacity: [0, 1], transform: ['translate3d(0,8px,0) scale(0.98)', 'translate3d(0,0,0) scale(1)'] }, { delay: stagger(0.035, { start: 0.1 }), duration: 0.32, type: spring });
      countUpStats(content);
    } else if (page === 'Subjects' || page === 'Student Toolbox') {
      animate(content.querySelectorAll('.subject-card, .toolbox-tile, .panel'), { opacity: [0, 1], transform: ['translate3d(0,10px,0) scale(0.985)', 'translate3d(0,0,0) scale(1)'] }, { delay: stagger(0.035), duration: 0.34, type: spring, bounce: 0.2 });
    } else if (page === 'All Assignments') {
      animate(content.querySelectorAll('.card'), { opacity: [0, 1], transform: ['translate3d(0,10px,0)', 'translate3d(0,0,0)'] }, { duration: 0.3, type: spring });
      animate(content.querySelectorAll('.table-row-wrap'), { opacity: [0, 1], transform: ['translate3d(0,8px,0)', 'translate3d(0,0,0)'] }, { delay: stagger(0.025, { start: 0.04 }), duration: 0.3, type: spring });
    } else if (page === 'Upcoming Deadlines' || page === 'Study Planner') {
      animate(content.querySelectorAll('.card, .planner-stat'), { opacity: [0, 1], transform: ['translate3d(0,10px,0)', 'translate3d(0,0,0)'] }, { delay: stagger(0.04), duration: 0.32, type: spring });
      animate(content.querySelectorAll('.taskrow, .planner-task-row, .planner-idea'), { opacity: [0, 1], transform: ['translate3d(0,6px,0)', 'translate3d(0,0,0)'] }, { delay: stagger(0.024, { start: 0.06 }), duration: 0.28 });
    } else if (page === 'Calendar') {
      animate(content.querySelectorAll('.calendar-layout > *'), { opacity: [0, 1], transform: ['translate3d(0,10px,0)', 'translate3d(0,0,0)'] }, { delay: stagger(0.05), duration: 0.34, type: spring });
    } else if (page === 'Settings' || page === 'Profile') {
      animate(content.querySelectorAll('.card'), { opacity: [0, 1], transform: ['translate3d(0,10px,0)', 'translate3d(0,0,0)'] }, { delay: stagger(0.035), duration: 0.32, type: spring });
    } else if (page === 'Focus Mode') {
      animate(content.querySelectorAll('.focus-eyebrow, .focus-stage-main > h1, .focus-stage-main > p'), { opacity: [0, 1], transform: ['translate3d(0,8px,0)', 'translate3d(0,0,0)'] }, { delay: stagger(0.035), duration: 0.36, type: spring });
      animate(content.querySelector('.focus-orb-wrap'), { opacity: [0, 1], transform: ['scale(0.95)', 'scale(1)'] }, { delay: 0.06, duration: 0.48, type: spring, bounce: 0.1 });
      animate(content.querySelectorAll('.focus-duration, .focus-controls, .focus-music-card, .focus-stats-bar, .focus-note'), { opacity: [0, 1], transform: ['translate3d(0,10px,0)', 'translate3d(0,0,0)'] }, { delay: stagger(0.045, { start: 0.12 }), duration: 0.36, type: spring });
    }
  }

  // Lottie-inspired animated vector empty states (theme-aware, 0 external requests)
  const LOTTIE_SCENES = {
    checklist: `<svg class="duezy-lottie-svg" viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <circle class="duezy-lottie-pulse" cx="48" cy="48" r="38" fill="color-mix(in srgb, var(--violet) 9%, transparent)"/>
      <g class="duezy-lottie-float">
        <rect x="24" y="20" width="48" height="56" rx="11" fill="var(--panel)" stroke="var(--line)" stroke-width="2"/>
        <rect x="34" y="33" width="28" height="4" rx="2" fill="color-mix(in srgb, var(--violet) 32%, var(--line))"/>
        <rect x="34" y="45" width="20" height="4" rx="2" fill="color-mix(in srgb, var(--blue) 28%, var(--line))"/>
        <circle cx="58" cy="60" r="11" fill="color-mix(in srgb, var(--green) 16%, var(--panel))" stroke="var(--green)" stroke-width="2"/>
        <path class="duezy-lottie-draw" d="M53.5 60.2 L56.8 63.3 L62.8 56.8" stroke="var(--green)" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
      </g>
    </svg>`,
    calendar: `<svg class="duezy-lottie-svg" viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <circle class="duezy-lottie-pulse" cx="48" cy="48" r="37" fill="color-mix(in srgb, var(--blue) 9%, transparent)"/>
      <g class="duezy-lottie-float">
        <rect x="21" y="25" width="54" height="49" rx="11" fill="var(--panel)" stroke="var(--line)" stroke-width="2"/>
        <path d="M21 38 H75" stroke="var(--line)" stroke-width="2"/>
        <path d="M35 20 V29 M61 20 V29" stroke="var(--violet)" stroke-width="2.5" stroke-linecap="round"/>
        <circle cx="36" cy="51" r="3" fill="color-mix(in srgb, var(--sub) 35%, transparent)"/>
        <circle cx="48" cy="51" r="3" fill="color-mix(in srgb, var(--sub) 35%, transparent)"/>
        <circle cx="60" cy="51" r="4" fill="var(--violet)"/>
        <circle cx="36" cy="63" r="3" fill="color-mix(in srgb, var(--sub) 35%, transparent)"/>
        <circle cx="48" cy="63" r="3" fill="color-mix(in srgb, var(--sub) 35%, transparent)"/>
      </g>
    </svg>`,
    progress: `<svg class="duezy-lottie-svg" viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <circle class="duezy-lottie-pulse" cx="48" cy="48" r="37" fill="color-mix(in srgb, var(--violet) 9%, transparent)"/>
      <g class="duezy-lottie-float">
        <circle cx="48" cy="48" r="24" stroke="color-mix(in srgb, var(--violet) 18%, var(--line))" stroke-width="5"/>
        <circle class="duezy-lottie-ring" cx="48" cy="48" r="24" stroke="var(--violet)" stroke-width="5" stroke-linecap="round"/>
        <path d="M48 39 V48 L54 52" stroke="var(--blue)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      </g>
    </svg>`,
    planner: `<svg class="duezy-lottie-svg" viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <circle class="duezy-lottie-pulse" cx="48" cy="48" r="37" fill="color-mix(in srgb, var(--purple) 9%, transparent)"/>
      <g class="duezy-lottie-float">
        <circle cx="48" cy="48" r="25" fill="var(--panel)" stroke="var(--line)" stroke-width="2"/>
        <circle cx="48" cy="48" r="19" stroke="color-mix(in srgb, var(--violet) 26%, transparent)" stroke-width="1.5" stroke-dasharray="4 4"/>
        <path d="M48 35 V48 L58 53" stroke="var(--violet)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="48" cy="48" r="3" fill="var(--blue)"/>
      </g>
    </svg>`,
    subjects: `<svg class="duezy-lottie-svg" viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <circle class="duezy-lottie-pulse" cx="48" cy="48" r="37" fill="color-mix(in srgb, var(--violet) 9%, transparent)"/>
      <g class="duezy-lottie-float">
        <rect x="24" y="23" width="44" height="50" rx="8" fill="var(--panel)" stroke="var(--line)" stroke-width="2"/>
        <path d="M33 23 V73" stroke="var(--violet)" stroke-width="2.2"/>
        <rect x="41" y="34" width="19" height="4" rx="2" fill="color-mix(in srgb, var(--violet) 35%, var(--line))"/>
        <rect x="41" y="44" width="15" height="4" rx="2" fill="color-mix(in srgb, var(--blue) 30%, var(--line))"/>
      </g>
    </svg>`,
  };

  function renderEmptyLottie(kind, title, subtitle = '', actionHtml = '', compact = false) {
    const svg = LOTTIE_SCENES[kind] || LOTTIE_SCENES.checklist;
    return `<div class="duezy-empty-state ${compact ? 'compact' : ''}">
      <div class="duezy-lottie-wrap">${svg}</div>
      <div class="duezy-empty-title">${title}</div>
      ${subtitle ? `<div class="duezy-empty-sub">${subtitle}</div>` : ''}
      ${actionHtml || ''}
    </div>`;
  }

  window.addEventListener('resize', () => syncNavPill(true), { passive: true });
  window.DuezyMotion = {
    animate,
    stagger,
    spring,
    syncNavPill,
    runPageAnimations,
    sparkAt,
    countUpStats,
    renderEmptyLottie,
    animateExit,
    markUpdatedId,
    setCalTransition,
    startShowcaseTour,
    markQuoteTyped: () => { quoteTypedPending = true; },
    markAiReplied: () => { aiRepliedPending = true; },
    animateDockReply,
  };
})();
