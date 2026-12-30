/**
 * Tab Pill — Shared-layout sliding gold pill component.
 * Position (`translateX`) and size (`width`) animate independently with symmetric
 * springs (stiffness 380, damping 32) so left-to-right and right-to-left motion
 * are mathematically identical and the pill never collapses mid-flight.
 *
 * No scaleX stretching; uses `transform-origin: center` and real pixel `width`.
 */
import { animate as motionAnimate, spring as motionSpring } from 'motion';
import { isReducedMotion } from '../settings.js';

export const TAB_PILL_TOKENS = {
  move: { stiffness: 380, damping: 32 },
  fadeMs: 120,
  pressScale: 0.94,
  popScale: 1.08,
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

  let curX = 0;     // current left translateX (px)
  let curW = 0;     // current pill width (px)
  let curIdx = -1;
  let ctrlX = null;
  let ctrlW = null;
  let fadeCtrl = null;
  let hasPlaced = false;

  const getItems = () => Array.from(navEl.querySelectorAll(itemSelector));

  const stopSprings = () => {
    try { ctrlX?.stop?.(); } catch {}
    try { ctrlW?.stop?.(); } catch {}
    try { fadeCtrl?.stop?.(); } catch {}
    ctrlX = null;
    ctrlW = null;
    fadeCtrl = null;
  };

  const paint = () => {
    pillEl.style.transform = `translate3d(${curX.toFixed(2)}px, 0, 0)`;
    pillEl.style.width = `${Math.max(0, curW).toFixed(2)}px`;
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

    // Reduced motion: jump cleanly with a 120ms opacity fade
    if (isReducedMotion()) {
      curX = bounds.x;
      curW = bounds.width;
      paint();
      fadeCtrl = motionAnimate(
        pillEl,
        { opacity: [0.3, 1] },
        { duration: TAB_PILL_TOKENS.fadeMs / 1000, ease: 'ease-out' }
      );
      return;
    }

    // Independent symmetric springs for position (translateX) and size (width)
    const { stiffness, damping } = TAB_PILL_TOKENS.move;

    ctrlX = motionAnimate(curX, bounds.x, {
      type: motionSpring,
      stiffness,
      damping,
      onUpdate: (v) => {
        curX = v;
        paint();
      },
    });

    ctrlW = motionAnimate(curW, bounds.width, {
      type: motionSpring,
      stiffness,
      damping,
      onUpdate: (v) => {
        curW = v;
        paint();
      },
    });

    // Active icon pop: 1.0 -> 1.08 -> 1.0
    const iconEl = getIconEl(item);
    if (iconEl) {
      motionAnimate(
        iconEl,
        { transform: ['scale(1)', `scale(${TAB_PILL_TOKENS.popScale})`, 'scale(1)'] },
        { duration: 0.34, ease: [0.2, 0, 0, 1] }
      );
    }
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
