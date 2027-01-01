/**
 * Tab Pill — ColorOS-style liquid glide shared-layout pill component.
 * - Spring: stiffness 320, damping 28 (motion package)
 * - Stretch along travel direction: width grows up to 18% at peak speed as the
 *   leading edge arrives first and the trailing edge follows, symmetrically in
 *   both left-to-right and right-to-left directions.
 * - Active icon bounces up 2px when the pill lands and returns over 180ms.
 * - Reduced motion: jumps cleanly with a 120ms opacity fade, no stretch/bounce.
 */
import { animate as motionAnimate, spring as motionSpring } from 'motion';
import { isReducedMotion } from '../settings.js';

export const TAB_PILL_TOKENS = {
  move: { stiffness: 320, damping: 28 },
  stretchRatio: 0.18,
  fadeMs: 120,
  pressScale: 0.94,
  bounceMs: 180,
  bounceY: -2,
  padXMobile: 12,
};

export function createTabPill({
  navEl,
  pillEl,
  itemSelector = 'a[data-nav-route]',
  measureTarget = (el) => el,
  padX = 0,
  getIconEl = () => null,
}) {
  if (!navEl || !pillEl) {
    return { setActive() {}, resize() {}, destroy() {} };
  }

  pillEl.setAttribute('aria-hidden', 'true');
  pillEl.style.transformOrigin = 'center';

  let curX = 0;
  let curW = 0;
  let curIdx = -1;
  let ctrlMove = null;
  let fadeCtrl = null;
  let hasPlaced = false;

  const getItems = () => Array.from(navEl.querySelectorAll(itemSelector));

  const stopSprings = () => {
    try { ctrlMove?.stop?.(); } catch {}
    try { fadeCtrl?.stop?.(); } catch {}
    ctrlMove = null;
    fadeCtrl = null;
  };

  const paint = (x = curX, w = curW) => {
    pillEl.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`;
    pillEl.style.width = `${Math.max(0, w).toFixed(2)}px`;
  };

  const measureItem = (item) => {
    const target = measureTarget(item) || item;
    const navRect = navEl.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    if (navRect.width === 0 || targetRect.width === 0) return null;
    const x = targetRect.left - navRect.left - padX;
    const width = targetRect.width + padX * 2;
    return { x, width };
  };

  const applyAria = (activeIdx) => {
    const items = getItems();
    items.forEach((el, k) => {
      const isMatch = k === activeIdx;
      el.classList.toggle('is-active', isMatch);
      if (isMatch) el.setAttribute('aria-current', 'page');
      else el.removeAttribute('aria-current');
      const svg = el.querySelector('svg[data-icon-name]');
      if (svg) svg.classList.toggle('yv-icon-active', isMatch);
    });
  };

  const bounceActiveIcon = (item) => {
    const iconEl = getIconEl(item);
    if (!iconEl || isReducedMotion()) return;
    motionAnimate(
      iconEl,
      { transform: ['translateY(0px)', `translateY(${TAB_PILL_TOKENS.bounceY}px)`, 'translateY(0px)'] },
      { duration: TAB_PILL_TOKENS.bounceMs / 1000, ease: [0.22, 1, 0.36, 1] }
    );
  };

  const setActive = (route, { immediate = false } = {}) => {
    const items = getItems();
    const idx = items.findIndex((el) => el.getAttribute('data-nav-route') === route);
    if (idx === -1) return;

    const item = items[idx];
    const bounds = measureItem(item);
    applyAria(idx);
    if (!bounds) {
      curIdx = idx;
      return;
    }

    const snap = immediate || !hasPlaced || curIdx === -1;
    const movingRight = idx >= curIdx;
    curIdx = idx;
    hasPlaced = true;

    stopSprings();

    // First load or resize/rotation: place immediately with NO animation
    if (snap) {
      curX = bounds.x;
      curW = bounds.width;
      pillEl.style.opacity = '1';
      paint();
      return;
    }

    // Reduced motion: jump cleanly with a 120ms opacity fade (no stretch, no bounce)
    if (isReducedMotion()) {
      curX = bounds.x;
      curW = bounds.width;
      paint();
      fadeCtrl = motionAnimate(
        pillEl,
        { opacity: [0.25, 1] },
        { duration: TAB_PILL_TOKENS.fadeMs / 1000, ease: 'ease-out' }
      );
      return;
    }

    // Symmetric ColorOS liquid glide: spring (320/28) + up to 18% directional stretch
    const startX = curX;
    const startW = curW;
    const endX = bounds.x;
    const endW = bounds.width;
    const maxStretch = Math.min(startW, endW) * TAB_PILL_TOKENS.stretchRatio;
    const { stiffness, damping } = TAB_PILL_TOKENS.move;

    ctrlMove = motionAnimate(0, 1, {
      type: motionSpring,
      stiffness,
      damping,
      onUpdate: (rawP) => {
        const clampedP = Math.max(0, Math.min(1, rawP));
        // Smooth bell curve peaking at 1.0 mid-flight -> exact 18% max stretch
        const stretch = Math.sin(clampedP * Math.PI) * maxStretch;
        const baseX = startX + (endX - startX) * rawP;
        const baseW = startW + (endW - startW) * rawP;
        // Bias stretch along direction of travel so leading edge arrives first
        const x = movingRight
          ? baseX - stretch * 0.25
          : baseX - stretch * 0.75;
        const w = baseW + stretch;
        curX = x;
        curW = w;
        paint(x, w);
      },
    });

    Promise.resolve(ctrlMove?.finished).then(() => {
      curX = endX;
      curW = endW;
      paint(endX, endW);
      bounceActiveIcon(item);
    });
  };

  // Keyboard navigation: ArrowLeft / ArrowRight move focus; Enter activates naturally on <a>
  const onKeyDown = (e) => {
    const items = getItems();
    const idx = items.indexOf(document.activeElement);
    if (idx === -1) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      items[(idx + 1) % items.length].focus();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      items[(idx - 1 + items.length) % items.length].focus();
    }
  };

  // Tapping already-active tab: subtle 120ms press scale (0.94) on icon
  const onClick = (e) => {
    const link = e.target.closest(itemSelector);
    if (!link || !navEl.contains(link)) return;
    const current = window.location.hash.replace(/^#/, '').split('?')[0] || '/';
    const target = link.getAttribute('data-nav-route');
    if (target === current && !isReducedMotion()) {
      const iconEl = getIconEl(link);
      if (iconEl) {
        motionAnimate(
          iconEl,
          { transform: ['scale(1)', `scale(${TAB_PILL_TOKENS.pressScale})`, 'scale(1)'] },
          { duration: TAB_PILL_TOKENS.fadeMs / 1000, ease: [0.2, 0, 0, 1] }
        );
      }
    }
  };

  const resize = () => {
    const cur = window.location.hash.replace(/^#/, '').split('?')[0] || '/';
    setActive(cur, { immediate: true });
  };

  navEl.addEventListener('keydown', onKeyDown);
  navEl.addEventListener('click', onClick);
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', resize);

  return {
    setActive,
    resize,
    destroy() {
      stopSprings();
      navEl.removeEventListener('keydown', onKeyDown);
      navEl.removeEventListener('click', onClick);
      window.removeEventListener('resize', resize);
      window.removeEventListener('orientationchange', resize);
    },
  };
}
