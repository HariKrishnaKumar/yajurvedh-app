/**
 * Tab Pill — Dual-edge elastic spring component adapted from:
 *   https://designbookmark.com/motion/tab-pill
 *   https://designbookmark.com/motion-src/tab-pill/tabs.js
 *   https://designbookmark.com/motion-src/shared/tokens.css
 *
 * Uses the `motion` package (`animate`, `spring`) with the reference tokens:
 *   - Leading edge  (in direction of travel): stiffness 620, damping 40
 *   - Trailing edge (lags behind to stretch): stiffness 170, damping 19
 *   - Icon select pop: 1.0 -> 1.08 -> 1.0
 *   - Re-tap active press: 0.94 (120ms)
 *   - Reduced motion: 120ms opacity fade jump (no slide/stretch)
 */
import { animate as motionAnimate, spring as motionSpring } from 'motion';
import { isReducedMotion } from '../settings.js';

export const TAB_PILL_TOKENS = {
  lead: { stiffness: 620, damping: 40 },
  trail: { stiffness: 170, damping: 19 },
  fadeMs: 120,
  pressScale: 0.94,
  popScale: 1.08,
  padXMobile: 12,
};

/**
 * Creates a shared-layout elastic Tab Pill controller bound to one `<nav>` element.
 *
 * @param {object} opts
 * @param {HTMLElement} opts.navEl       Container holding the tab links and the pill element
 * @param {HTMLElement} opts.pillEl      Single shared pill element (`aria-hidden="true"`)
 * @param {string}      opts.itemSelector Selector for tab `<a>` elements
 * @param {(el: HTMLElement) => HTMLElement|null} [opts.measureTarget] Optional inner node to wrap (e.g. icon+label)
 * @param {number}      [opts.padX=0]    Extra horizontal padding added on each side of `measureTarget`
 * @param {(el: HTMLElement) => HTMLElement|null} [opts.getIconEl] Element to pop/press animate
 */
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

  let edgeA = 0; // left edge (px)
  let edgeB = 0; // right edge (px)
  let curIdx = -1;
  let ctrlA = null;
  let ctrlB = null;
  let fadeCtrl = null;
  let hasPlaced = false;

  const getItems = () => Array.from(navEl.querySelectorAll(itemSelector));

  const stopSprings = () => {
    try { ctrlA?.stop?.(); } catch {}
    try { ctrlB?.stop?.(); } catch {}
    try { fadeCtrl?.stop?.(); } catch {}
    ctrlA = null;
    ctrlB = null;
    fadeCtrl = null;
  };

  const paint = () => {
    const w = Math.max(0, edgeB - edgeA);
    pillEl.style.transform = `translate3d(${edgeA.toFixed(2)}px, 0, 0)`;
    pillEl.style.width = `${w.toFixed(2)}px`;
  };

  const measureItem = (item) => {
    const target = measureTarget(item) || item;
    const navRect = navEl.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    if (navRect.width === 0 || targetRect.width === 0) return null;
    const left = targetRect.left - navRect.left - padX;
    const right = targetRect.right - navRect.left + padX;
    return { left, right };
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

    const dir = idx >= curIdx ? 1 : -1;
    const snap = immediate || !hasPlaced || curIdx === -1;
    curIdx = idx;
    hasPlaced = true;

    stopSprings();

    // First load or resize/rotation: place immediately with NO animation
    if (snap) {
      edgeA = bounds.left;
      edgeB = bounds.right;
      pillEl.style.opacity = '1';
      paint();
      return;
    }

    // Reduced motion: jump cleanly with a 120ms opacity fade
    if (isReducedMotion()) {
      edgeA = bounds.left;
      edgeB = bounds.right;
      paint();
      fadeCtrl = motionAnimate(
        pillEl,
        { opacity: [0.3, 1] },
        { duration: TAB_PILL_TOKENS.fadeMs / 1000, ease: 'ease-out' }
      );
      return;
    }

    // Dual-edge elastic stretch: leading edge leads (620, 40), trailing edge lags (170, 19)
    const leadSpring = dir > 0 ? TAB_PILL_TOKENS.lead : TAB_PILL_TOKENS.trail;
    const trailSpring = dir > 0 ? TAB_PILL_TOKENS.trail : TAB_PILL_TOKENS.lead;

    const startA = edgeA;
    const startB = edgeB;

    ctrlA = motionAnimate(startA, bounds.left, {
      type: motionSpring,
      stiffness: dir > 0 ? trailSpring.stiffness : leadSpring.stiffness,
      damping: dir > 0 ? trailSpring.damping : leadSpring.damping,
      onUpdate: (v) => {
        edgeA = v;
        paint();
      },
    });

    ctrlB = motionAnimate(startB, bounds.right, {
      type: motionSpring,
      stiffness: dir > 0 ? leadSpring.stiffness : trailSpring.stiffness,
      damping: dir > 0 ? leadSpring.damping : trailSpring.damping,
      onUpdate: (v) => {
        edgeB = v;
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
