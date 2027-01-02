/**
 * Yajurvedh Motion Engine — Code-Split & Zero-Eval
 *
 * Timing defaults (no motion design SKILL.md found in project or user skills folder):
 *   - micro-interactions : 120–200ms
 *   - panels & menus     : 250–320ms
 *   - page transitions   : 300ms
 *   - easing             : ease-out (enter), ease-in (exit)
 *   - springs            : stiffness 380–420, damping 30–34 (toggles & tab pills)
 *
 * Heavy libraries (lottie-light, two.js, konva) are loaded via dynamic import()
 * so initial bundle stays well below 500 kB per chunk.
 * Lume (and its transitive Three.js + Draco decoder) was removed because no 3D
 * model/Draco loading is used; the hero card uses GPU-accelerated CSS 3D perspective.
 */
import { animate as motionAnimate, spring as motionSpring } from 'motion';
import { animate as animeAnimate, stagger as animeStagger } from 'animejs';
import * as TWEEN from '@tweenjs/tween.js';
import { tween as shiftyTween } from 'shifty';
import Ola from 'ola';
import { isReducedMotion } from '../settings.js';

const MAX_CONCURRENT = 6;
let activeAnimations = 0;

function trackAnim(promiseOrDuration) {
  activeAnimations = Math.min(activeAnimations + 1, MAX_CONCURRENT + 2);
  const done = () => {
    activeAnimations = Math.max(0, activeAnimations - 1);
  };
  if (promiseOrDuration && typeof promiseOrDuration.then === 'function') {
    promiseOrDuration.then(done, done);
  } else {
    window.setTimeout(done, typeof promiseOrDuration === 'number' ? promiseOrDuration : 300);
  }
}

function canAnimateHeavy() {
  return !isReducedMotion() && activeAnimations < MAX_CONCURRENT;
}

// Shared Tween.js RAF loop (auto-stops when idle)
let tweenRafId = null;
const activeTweens = new TWEEN.Group();

function ensureTweenLoop() {
  if (tweenRafId !== null) return;
  const tick = (now) => {
    activeTweens.update(now);
    if (activeTweens.getAll().length > 0) {
      tweenRafId = requestAnimationFrame(tick);
    } else {
      tweenRafId = null;
    }
  };
  tweenRafId = requestAnimationFrame(tick);
}

// Page transition (300ms ease-out)
export function animatePageEnter(el) {
  if (!el) return;
  if (isReducedMotion()) {
    el.style.opacity = '1';
    el.style.transform = 'none';
    return;
  }
  const ctrl = motionAnimate(
    el,
    { opacity: [0, 1], transform: ['translateY(8px)', 'translateY(0)'] },
    { duration: 0.3, ease: [0.16, 1, 0.3, 1] }
  );
  trackAnim(ctrl?.finished);
}

// PART 8 — Theme toggle pill squash & drop spring
export function animateThemeToggle(btn, isLight, compact = false) {
  const knob = btn?.querySelector('.theme-toggle-knob');
  if (!knob) return;
  const max = compact ? 24 : 26;
  const targetX = isLight ? max : 0;
  const prevX = isLight ? 0 : max;
  if (isReducedMotion()) {
    const ctrl = motionAnimate(
      knob,
      { transform: [`translateX(${prevX}px)`, `translateX(${targetX}px)`] },
      { duration: 0.12, ease: 'ease-out' }
    );
    trackAnim(ctrl?.finished);
    return;
  }
  const midX = (prevX + targetX) / 2;
  const ctrl = motionAnimate(
    knob,
    {
      transform: [
        `translateX(${prevX}px) scaleX(1) scaleY(1)`,
        `translateX(${midX}px) scaleX(1.24) scaleY(0.82)`,
        `translateX(${targetX}px) scaleX(1) scaleY(1)`,
      ],
    },
    { type: motionSpring, stiffness: 380, damping: 26, duration: 0.28 }
  );
  trackAnim(ctrl?.finished);
}

// 1. Search expand: 280ms ease-out morph + 40ms result stagger
export function animateSearchOpen(el) {
  if (!el) return;
  if (isReducedMotion()) {
    el.style.opacity = '1';
    el.style.transform = 'scaleX(1)';
    return;
  }
  const ctrl = motionAnimate(
    el,
    { opacity: [0, 1], transform: ['scaleX(0.28)', 'scaleX(1)'] },
    { duration: 0.28, ease: [0.16, 1, 0.3, 1] }
  );
  trackAnim(ctrl?.finished);
}

export function animateSearchClose(el, onDone) {
  if (!el) {
    onDone?.();
    return;
  }
  if (isReducedMotion()) {
    el.style.opacity = '0';
    el.style.transform = 'scaleX(0.28)';
    onDone?.();
    return;
  }
  const ctrl = motionAnimate(
    el,
    { opacity: [1, 0], transform: ['scaleX(1)', 'scaleX(0.28)'] },
    { duration: 0.2, ease: [0.4, 0, 1, 1] }
  );
  trackAnim(ctrl?.finished);
  Promise.resolve(ctrl?.finished).then(() => onDone?.());
}

export function staggerSearchResults(nodes) {
  const list = Array.from(nodes || []);
  if (!list.length) return;
  if (isReducedMotion()) {
    list.forEach((n) => {
      n.style.opacity = '1';
      n.style.transform = 'none';
    });
    return;
  }
  animeAnimate(list, {
    opacity: [0, 1],
    translateY: [8, 0],
    duration: 240,
    delay: animeStagger(40),
    ease: 'outQuad',
  });
  trackAnim(240 + list.length * 40);
}

export function staggerEntrance(nodes, stepMs = 40) {
  const list = Array.from(nodes || []);
  if (!list.length || !canAnimateHeavy()) return;
  animeAnimate(list, {
    opacity: [0, 1],
    translateY: [12, 0],
    duration: 300,
    delay: animeStagger(stepMs),
    ease: 'outCubic',
  });
  trackAnim(300 + list.length * stepMs);
}

// 2. Skeleton handoff: cross-fade with identical dimensions
export function runSkeletonHandoff(skeletonEl, liveEl, delayMs = 300) {
  if (!skeletonEl || !liveEl) return;
  const finish = () => {
    if (isReducedMotion()) {
      skeletonEl.style.opacity = '0';
      skeletonEl.hidden = true;
      liveEl.style.opacity = '1';
      return;
    }
    animeAnimate(skeletonEl, {
      opacity: [1, 0],
      duration: 250,
      ease: 'outQuad',
      onComplete: () => {
        skeletonEl.hidden = true;
      },
    });
    animeAnimate(liveEl, {
      opacity: [0, 1],
      duration: 280,
      ease: 'outQuad',
    });
    trackAnim(300);
  };
  window.setTimeout(finish, isReducedMotion() ? 60 : delayMs);
}

// 3. Tab pill glide: single shared-layout pill, spring stiffness 380, damping 32; icon 1.0 -> 1.08 -> 1.0
export function animateNavPill(indicatorEl, xPx, iconWrapEl, { widthPx = null, immediate = false } = {}) {
  if (!indicatorEl) return;

  if (widthPx !== null && widthPx > 0) {
    if (immediate || isReducedMotion()) {
      indicatorEl.style.width = `${widthPx}px`;
    }
  }

  if (immediate) {
    indicatorEl.style.opacity = '1';
    indicatorEl.style.transform = `translateX(${xPx}px)`;
    if (widthPx !== null && widthPx > 0) indicatorEl.style.width = `${widthPx}px`;
    return;
  }

  if (isReducedMotion()) {
    indicatorEl.style.transform = `translateX(${xPx}px)`;
    if (widthPx !== null && widthPx > 0) indicatorEl.style.width = `${widthPx}px`;
    motionAnimate(indicatorEl, { opacity: [0.35, 1] }, { duration: 0.12, ease: 'ease-out' });
    return;
  }

  const target = widthPx !== null && widthPx > 0
    ? { transform: `translateX(${xPx}px)`, width: `${widthPx}px` }
    : { transform: `translateX(${xPx}px)` };

  const ctrl = motionAnimate(
    indicatorEl,
    target,
    { type: motionSpring, stiffness: 380, damping: 32 }
  );
  trackAnim(ctrl?.finished);

  if (iconWrapEl) {
    motionAnimate(
      iconWrapEl,
      { transform: ['scale(1)', 'scale(1.08)', 'scale(1)'] },
      { duration: 0.32, ease: [0.2, 0, 0, 1] }
    );
  }
}

export function animateActiveTabPress(iconWrapEl) {
  if (!iconWrapEl || isReducedMotion()) return;
  motionAnimate(
    iconWrapEl,
    { transform: ['scale(1)', 'scale(0.94)', 'scale(1)'] },
    { duration: 0.12, ease: [0.2, 0, 0, 1] }
  );
}

// 4. Toggle squash: stretch 1.24x X, squash 0.82x Y like a drop, spring back (120ms slide on reduced motion)
export function animateToggleSquash(switchBtn, isOn) {
  const knob = switchBtn?.querySelector('.yv-switch-knob');
  if (!knob) return;
  const targetX = isOn ? 20 : 0;
  const prevX = isOn ? 0 : 20;
  if (isReducedMotion()) {
    motionAnimate(
      knob,
      { transform: [`translateX(${prevX}px)`, `translateX(${targetX}px)`] },
      { duration: 0.12, ease: 'ease-out' }
    );
    return;
  }
  motionAnimate(
    knob,
    {
      transform: [
        `translateX(${prevX}px) scaleX(1) scaleY(1)`,
        `translateX(10px) scaleX(1.24) scaleY(0.82)`,
        `translateX(${targetX}px) scaleX(1) scaleY(1)`,
      ],
    },
    { type: motionSpring, stiffness: 380, damping: 26, duration: 0.28 }
  );
  trackAnim(280);
}

// 5. Origin-aware menu (260ms enter ease-out, 180ms exit ease-in)
function computeMenuOrigin(menuEl, triggerRect) {
  if (!menuEl || !triggerRect) return 'top right';
  const prevTransform = menuEl.style.transform;
  menuEl.style.transform = 'none';
  const menuRect = menuEl.getBoundingClientRect();
  menuEl.style.transform = prevTransform;
  const tx = triggerRect.left + triggerRect.width / 2 - menuRect.left;
  const ty = triggerRect.top + triggerRect.height / 2 - menuRect.top;
  return `${Math.round(tx)}px ${Math.round(ty)}px`;
}

export function openOriginMenu(menuEl, triggerRect) {
  if (!menuEl) return;
  menuEl.style.transformOrigin = computeMenuOrigin(menuEl, triggerRect);
  if (isReducedMotion()) {
    menuEl.style.opacity = '1';
    menuEl.style.transform = 'scale(1)';
    return;
  }
  const ctrl = motionAnimate(
    menuEl,
    { opacity: [0, 1], transform: ['scale(0.6)', 'scale(1)'] },
    { duration: 0.26, ease: [0.16, 1, 0.3, 1] }
  );
  trackAnim(ctrl?.finished);
}

export function closeOriginMenu(menuEl, triggerRect, onDone) {
  if (!menuEl) {
    onDone?.();
    return;
  }
  menuEl.style.transformOrigin = computeMenuOrigin(menuEl, triggerRect);
  if (isReducedMotion()) {
    menuEl.style.opacity = '0';
    onDone?.();
    return;
  }
  const ctrl = motionAnimate(
    menuEl,
    { opacity: [1, 0], transform: ['scale(1)', 'scale(0.6)'] },
    { duration: 0.18, ease: [0.4, 0, 1, 1] }
  );
  trackAnim(ctrl?.finished);
  Promise.resolve(ctrl?.finished).then(() => onDone?.());
}

// 6. Magnetic button (pointer devices only, max 12px)
export function attachMagneticButtons(buttons) {
  const isPointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (!isPointer || isReducedMotion()) return () => {};

  const handlers = [];
  Array.from(buttons || []).forEach((btn) => {
    const pos = Ola({ x: 0, y: 0 }, 160);
    let raf = null;

    const render = () => {
      btn.style.transform = `translate3d(${pos.x.toFixed(2)}px, ${pos.y.toFixed(2)}px, 0)`;
      if (Math.abs(pos.x) > 0.08 || Math.abs(pos.y) > 0.08) {
        raf = requestAnimationFrame(render);
      } else {
        raf = null;
      }
    };

    const onMove = (e) => {
      if (btn.disabled || isReducedMotion()) return;
      const r = btn.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
      const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
      pos.set({
        x: Math.max(-12, Math.min(12, dx * 12)),
        y: Math.max(-12, Math.min(12, dy * 12)),
      });
      if (!raf) raf = requestAnimationFrame(render);
    };

    const onLeave = () => {
      pos.set({ x: 0, y: 0 });
      if (!raf) raf = requestAnimationFrame(render);
    };

    btn.addEventListener('pointermove', onMove);
    btn.addEventListener('pointerleave', onLeave);
    handlers.push(() => {
      btn.removeEventListener('pointermove', onMove);
      btn.removeEventListener('pointerleave', onLeave);
      if (raf) cancelAnimationFrame(raf);
      btn.style.transform = '';
    });
  });

  return () => handlers.forEach((fn) => fn());
}

// 7. Button to progress + 10. Liquid flow success + lazy Lottie-light + lazy Konva confetti
export function runButtonProgress(btnEl, durationMs = 580) {
  return new Promise((resolve) => {
    const fill = btnEl?.querySelector('.btn-progress-fill');
    if (!btnEl || !fill || isReducedMotion()) {
      resolve();
      return;
    }
    const state = { p: 0 };
    new TWEEN.Tween(state, activeTweens)
      .to({ p: 1 }, durationMs)
      .easing(TWEEN.Easing.Cubic.InOut)
      .onUpdate(() => {
        fill.style.transform = `scaleX(${state.p.toFixed(4)})`;
      })
      .onComplete(() => resolve())
      .start();
    ensureTweenLoop();
    trackAnim(durationMs);
  });
}

export async function playConfettiBurst(originX, originY) {
  if (isReducedMotion()) return;
  const KonvaModule = await import('konva');
  const Konva = KonvaModule.default || KonvaModule;

  const layer = document.createElement('div');
  layer.className = 'confetti-layer';
  document.body.appendChild(layer);

  const stage = new Konva.Stage({
    container: layer,
    width: window.innerWidth,
    height: window.innerHeight,
  });
  const konvaLayer = new Konva.Layer();
  stage.add(konvaLayer);

  const colors = ['#C8A96A', '#A88442', '#FFDF9F', '#FFFFFF'];
  const particles = [];
  for (let i = 0; i < 36; i++) {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.4;
    const speed = 160 + Math.random() * 260;
    const shape = new Konva.Rect({
      x: originX,
      y: originY,
      width: 6 + Math.random() * 5,
      height: 4 + Math.random() * 4,
      fill: colors[i % colors.length],
      cornerRadius: 2,
      rotation: Math.random() * 360,
    });
    konvaLayer.add(shape);
    particles.push({
      shape,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 60,
      vr: (Math.random() - 0.5) * 420,
    });
  }

  const start = performance.now();
  const life = 1200;
  let rafId = null;

  const step = (now) => {
    const elapsed = now - start;
    const dt = 1 / 60;
    const t = Math.min(1, elapsed / life);
    for (const p of particles) {
      p.vy += 520 * dt;
      p.shape.x(p.shape.x() + p.vx * dt);
      p.shape.y(p.shape.y() + p.vy * dt);
      p.shape.rotation(p.shape.rotation() + p.vr * dt);
      p.shape.opacity(1 - Math.pow(t, 1.8));
    }
    konvaLayer.batchDraw();
    if (elapsed < life) {
      rafId = requestAnimationFrame(step);
    } else {
      stage.destroy();
      layer.remove();
    }
  };
  rafId = requestAnimationFrame(step);
  trackAnim(life);

  window.setTimeout(() => {
    if (rafId) cancelAnimationFrame(rafId);
    if (layer.isConnected) {
      stage.destroy();
      layer.remove();
    }
  }, life + 120);
}

// Uses lottie_light (no eval / no expressions engine) loaded dynamically
export async function mountLottie(containerEl, path, loop = false) {
  if (!containerEl) return null;
  try {
    const lottieMod = await import('lottie-web/build/player/lottie_light');
    const lottie = lottieMod.default || lottieMod;
    const anim = lottie.loadAnimation({
      container: containerEl,
      renderer: 'svg',
      loop,
      autoplay: !isReducedMotion(),
      path,
    });
    if (isReducedMotion()) {
      anim.goToAndStop(anim.totalFrames - 1, true);
    }
    return anim;
  } catch {
    return null;
  }
}

export async function runLiquidFlowSuccess(btnEl, { title = 'Success', subtitle = '' } = {}) {
  const rect = btnEl
    ? btnEl.getBoundingClientRect()
    : { left: window.innerWidth / 2, top: window.innerHeight / 2, width: 0, height: 0 };
  const originX = rect.left + rect.width / 2;
  const originY = rect.top + rect.height / 2;

  const content = btnEl?.querySelector('.btn-content');
  const wave = btnEl?.querySelector('.btn-liquid-wave');

  await runButtonProgress(btnEl, 520);

  if (wave && !isReducedMotion()) {
    await shiftyTween({
      from: { y: 105 },
      to: { y: 0 },
      duration: 320,
      easing: 'easeOutCubic',
      render: ({ y }) => {
        wave.style.transform = `translateY(${y.toFixed(1)}%)`;
      },
    });
  }
  if (content) {
    content.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg><span>Done</span>`;
  }

  playConfettiBurst(originX, originY);

  await new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.className = 'success-overlay';
    overlay.innerHTML = `
      <div class="yv-card success-card">
        <div class="lottie-box" id="success-lottie-host" aria-hidden="true"></div>
        <h2 class="font-display" style="font-size:22px;font-weight:700;color:var(--text);">${title}</h2>
        ${subtitle ? `<p style="font-size:14px;color:var(--muted);">${subtitle}</p>` : ''}
      </div>
    `;
    document.body.appendChild(overlay);
    const lottieHost = overlay.querySelector('#success-lottie-host');
    let anim = null;
    mountLottie(lottieHost, './assets/lottie/success-check.json', false).then((a) => {
      anim = a;
    });

    if (!isReducedMotion()) {
      motionAnimate(overlay, { opacity: [0, 1] }, { duration: 0.25 });
    }

    window.setTimeout(() => {
      anim?.destroy();
      overlay.remove();
      resolve();
    }, isReducedMotion() ? 650 : 1400);
  });
}

// 8. Velocity tilt: up to 6deg X/Y on scroll velocity
export function attachVelocityTilt(cards) {
  const list = Array.from(cards || []);
  if (!list.length || isReducedMotion()) return () => {};

  const damped = Ola({ rx: 0, ry: 0 }, 180);
  let lastY = window.scrollY;
  let lastTime = performance.now();
  let rafId = null;
  let resetTimer = null;

  const paint = () => {
    const rx = damped.rx.toFixed(2);
    const ry = damped.ry.toFixed(2);
    for (const card of list) {
      card.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg)`;
    }
    if (Math.abs(damped.rx) > 0.04 || Math.abs(damped.ry) > 0.04) {
      rafId = requestAnimationFrame(paint);
    } else {
      rafId = null;
      for (const card of list) card.style.transform = '';
    }
  };

  const onScroll = () => {
    if (isReducedMotion()) return;
    const now = performance.now();
    const dy = window.scrollY - lastY;
    const dt = Math.max(16, now - lastTime);
    lastY = window.scrollY;
    lastTime = now;

    const vel = dy / dt;
    damped.set({
      rx: Math.max(-6, Math.min(6, vel * 5.2)),
      ry: Math.max(-6, Math.min(6, vel * -2.2)),
    });
    if (!rafId) rafId = requestAnimationFrame(paint);

    window.clearTimeout(resetTimer);
    resetTimer = window.setTimeout(() => {
      damped.set({ rx: 0, ry: 0 });
      if (!rafId) rafId = requestAnimationFrame(paint);
    }, 110);
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  return () => {
    window.removeEventListener('scroll', onScroll);
    window.clearTimeout(resetTimer);
    if (rafId) cancelAnimationFrame(rafId);
    for (const card of list) card.style.transform = '';
  };
}

// 8b. Hero 3D perspective (CSS perspective + Ola spring damping, zero Three.js/Draco overhead)
export function attachHeroPerspective(heroCard) {
  if (!heroCard || isReducedMotion()) return () => {};
  const isPointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (!isPointer) return () => {};

  const damped = Ola({ rx: 0, ry: 0 }, 220);
  let raf = null;

  const paint = () => {
    heroCard.style.transform = `rotateX(${damped.rx.toFixed(2)}deg) rotateY(${damped.ry.toFixed(2)}deg)`;
    if (Math.abs(damped.rx) > 0.04 || Math.abs(damped.ry) > 0.04) {
      raf = requestAnimationFrame(paint);
    } else {
      raf = null;
    }
  };

  const onMove = (e) => {
    const r = heroCard.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    damped.set({ rx: -py * 5.5, ry: px * 5.5 });
    if (!raf) raf = requestAnimationFrame(paint);
  };

  const onLeave = () => {
    damped.set({ rx: 0, ry: 0 });
    if (!raf) raf = requestAnimationFrame(paint);
  };

  heroCard.addEventListener('pointermove', onMove);
  heroCard.addEventListener('pointerleave', onLeave);
  return () => {
    heroCard.removeEventListener('pointermove', onMove);
    heroCard.removeEventListener('pointerleave', onLeave);
    if (raf) cancelAnimationFrame(raf);
    heroCard.style.transform = '';
  };
}

// Hero decorative particles (Two.js lazy-loaded, max 40, auto-cleanup)
export async function mountHeroParticles(containerEl) {
  if (!containerEl || isReducedMotion()) return () => {};
  const TwoModule = await import('two.js');
  const Two = TwoModule.default || TwoModule;
  if (!containerEl.isConnected) return () => {};

  const rect = containerEl.getBoundingClientRect();
  const width = Math.max(300, Math.round(rect.width || 600));
  const height = Math.max(180, Math.round(rect.height || 260));

  const two = new Two({ width, height, type: Two.Types.canvas, autostart: false }).appendTo(containerEl);
  const dots = [];

  for (let i = 0; i < 24; i++) {
    const circle = two.makeCircle(Math.random() * width, Math.random() * height, 1 + Math.random() * 2);
    circle.fill = i % 3 === 0 ? '#A88442' : '#C8A96A';
    circle.noStroke();
    circle.opacity = 0.16 + Math.random() * 0.28;
    dots.push({
      circle,
      vx: (Math.random() - 0.5) * 0.22,
      vy: -0.08 - Math.random() * 0.2,
    });
  }

  let running = true;
  let rafId = null;

  const tick = () => {
    if (!running) return;
    for (const d of dots) {
      d.circle.translation.x += d.vx;
      d.circle.translation.y += d.vy;
      if (d.circle.translation.y < -4) {
        d.circle.translation.y = height + 4;
        d.circle.translation.x = Math.random() * width;
      }
      if (d.circle.translation.x < -4) d.circle.translation.x = width + 4;
      if (d.circle.translation.x > width + 4) d.circle.translation.x = -4;
    }
    two.update();
    rafId = requestAnimationFrame(tick);
  };
  rafId = requestAnimationFrame(tick);

  return () => {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    two.pause();
    two.clear();
    containerEl.innerHTML = '';
  };
}

// 9. Hold to confirm: 900ms fill ring, 200ms reset on early release
export function attachHoldToConfirm(btnEl, { ringEl, statusEl, holdMs = 900, resetMs = 200, idleLabel = 'Hold to confirm', onConfirm }) {
  if (!btnEl || !ringEl) return () => {};
  const circumference = 2 * Math.PI * 10;
  ringEl.setAttribute('stroke-dasharray', circumference.toFixed(2));
  ringEl.setAttribute('stroke-dashoffset', circumference.toFixed(2));

  let activeTween = null;
  const state = { progress: 0 };
  let confirmed = false;

  const applyProgress = () => {
    ringEl.setAttribute('stroke-dashoffset', (circumference * (1 - state.progress)).toFixed(2));
  };

  const startHold = (e) => {
    if (e.type === 'pointerdown' && e.button !== 0) return;
    if (confirmed) return;
    activeTween?.stop();
    if (statusEl) statusEl.textContent = 'Keep holding…';
    const remaining = holdMs * (1 - state.progress);
    activeTween = new TWEEN.Tween(state, activeTweens)
      .to({ progress: 1 }, Math.max(80, remaining))
      .easing(TWEEN.Easing.Linear.None)
      .onUpdate(applyProgress)
      .onComplete(() => {
        confirmed = true;
        if (statusEl) statusEl.textContent = 'Confirmed';
        onConfirm?.();
        window.setTimeout(() => {
          confirmed = false;
          state.progress = 0;
          applyProgress();
          if (statusEl) statusEl.textContent = idleLabel;
        }, 500);
      })
      .start();
    ensureTweenLoop();
  };

  const cancelHold = () => {
    if (confirmed) return;
    activeTween?.stop();
    if (state.progress === 0) return;
    if (statusEl) statusEl.textContent = idleLabel;
    activeTween = new TWEEN.Tween(state, activeTweens)
      .to({ progress: 0 }, resetMs)
      .easing(TWEEN.Easing.Quadratic.Out)
      .onUpdate(applyProgress)
      .start();
    ensureTweenLoop();
  };

  const onKeyDown = (e) => {
    if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
      e.preventDefault();
      startHold(e);
    }
  };
  const onKeyUp = (e) => {
    if (e.key === ' ' || e.key === 'Enter') cancelHold();
  };

  btnEl.addEventListener('pointerdown', startHold);
  btnEl.addEventListener('pointerup', cancelHold);
  btnEl.addEventListener('pointerleave', cancelHold);
  btnEl.addEventListener('pointercancel', cancelHold);
  btnEl.addEventListener('keydown', onKeyDown);
  btnEl.addEventListener('keyup', onKeyUp);

  return () => {
    activeTween?.stop();
    btnEl.removeEventListener('pointerdown', startHold);
    btnEl.removeEventListener('pointerup', cancelHold);
    btnEl.removeEventListener('pointerleave', cancelHold);
    btnEl.removeEventListener('pointercancel', cancelHold);
    btnEl.removeEventListener('keydown', onKeyDown);
    btnEl.removeEventListener('keyup', onKeyUp);
  };
}
