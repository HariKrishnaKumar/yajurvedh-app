import { animate as motionAnimate, spring as motionSpring } from 'motion';
import { isReducedMotion } from '../settings.js';

const RUBBER_SPRING = { type: motionSpring, stiffness: 300, damping: 24 };

/**
 * PART 5 — Momentum projection helper:
 *   projected = current + velocity * 0.25s deceleration
 * Snaps smoothly to the card nearest the projected position.
 */
export function projectSnapTarget(current, velocityPxPerSec, itemPositions) {
  if (!itemPositions.length) return current;
  const projected = current + velocityPxPerSec * 0.25;
  let best = itemPositions[0];
  let bestDist = Math.abs(best - projected);
  for (let i = 1; i < itemPositions.length; i++) {
    const d = Math.abs(itemPositions[i] - projected);
    if (d < bestDist) {
      bestDist = d;
      best = itemPositions[i];
    }
  }
  return best;
}

/**
 * PART 6 — Rubber banding on horizontal carousels (e.g. partner carousel):
 * Pulling past the start/end follows the finger at half speed (0.5x) and
 * springs back with stiffness 300, damping 24.
 */
export function attachHorizontalRubberBand(viewportEl) {
  if (!viewportEl) return () => {};
  let active = false;
  let startX = 0;
  let offset = 0;
  let anim = null;

  const onDown = (e) => {
    if (isReducedMotion()) return;
    anim?.stop?.();
    active = true;
    startX = e.clientX ?? e.touches?.[0]?.clientX ?? 0;
  };

  const onMove = (e) => {
    if (!active || isReducedMotion()) return;
    const x = e.clientX ?? e.touches?.[0]?.clientX ?? startX;
    const dx = x - startX;
    // Half-speed resistance past either edge, capped for control
    offset = Math.max(-90, Math.min(90, dx * 0.5));
    viewportEl.style.transform = `translate3d(${offset.toFixed(1)}px, 0, 0)`;
  };

  const onUp = () => {
    if (!active) return;
    active = false;
    if (offset === 0) return;
    const from = offset;
    offset = 0;
    if (isReducedMotion()) {
      viewportEl.style.transform = '';
      return;
    }
    anim = motionAnimate(
      viewportEl,
      { transform: [`translate3d(${from.toFixed(1)}px, 0, 0)`, 'translate3d(0px, 0, 0)'] },
      RUBBER_SPRING
    );
    Promise.resolve(anim?.finished).then(() => {
      viewportEl.style.transform = '';
    });
  };

  viewportEl.addEventListener('pointerdown', onDown, { passive: true });
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerup', onUp, { passive: true });
  window.addEventListener('pointercancel', onUp, { passive: true });

  return () => {
    anim?.stop?.();
    viewportEl.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    viewportEl.style.transform = '';
  };
}

/**
 * PART 6 — Vertical edge rubber banding WITHOUT momentum projection.
 * Used on the Services page card lists so they scroll natively with no flick-snap.
 */
export function attachVerticalRubberBand(sectionEl) {
  if (!sectionEl) return () => {};
  let touching = false;
  let startY = 0;
  let rubberOffset = 0;
  let rubberAnim = null;

  const onDown = (e) => {
    if (isReducedMotion()) return;
    if (e.target.closest('button, a, input, select, textarea')) return;
    rubberAnim?.stop?.();
    touching = true;
    startY = e.clientY ?? e.touches?.[0]?.clientY ?? 0;
  };

  const onMove = (e) => {
    if (!touching || isReducedMotion()) return;
    const y = e.clientY ?? e.touches?.[0]?.clientY ?? startY;
    const dy = y - startY;
    const atTop = window.scrollY <= 1 && dy > 0;
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const atBottom = window.scrollY >= maxScroll - 1 && dy < 0;

    if (atTop || atBottom) {
      rubberOffset = Math.max(-72, Math.min(72, dy * 0.5));
      sectionEl.style.transform = `translate3d(0, ${rubberOffset.toFixed(1)}px, 0)`;
    }
  };

  const onUp = () => {
    if (!touching) return;
    touching = false;
    if (rubberOffset !== 0) {
      const from = rubberOffset;
      rubberOffset = 0;
      rubberAnim = motionAnimate(
        sectionEl,
        { transform: [`translate3d(0, ${from.toFixed(1)}px, 0)`, 'translate3d(0, 0px, 0)'] },
        RUBBER_SPRING
      );
      Promise.resolve(rubberAnim?.finished).then(() => {
        sectionEl.style.transform = '';
      });
    }
  };

  sectionEl.addEventListener('touchstart', onDown, { passive: true });
  sectionEl.addEventListener('touchmove', onMove, { passive: true });
  sectionEl.addEventListener('touchend', onUp, { passive: true });
  sectionEl.addEventListener('touchcancel', onUp, { passive: true });

  return () => {
    rubberAnim?.stop?.();
    sectionEl.removeEventListener('touchstart', onDown);
    sectionEl.removeEventListener('touchmove', onMove);
    sectionEl.removeEventListener('touchend', onUp);
    sectionEl.removeEventListener('touchcancel', onUp);
    sectionEl.style.transform = '';
  };
}

/**
 * PART 5 & 6 — Momentum projection + edge rubber banding for the Home page
 * "Why Yajurvedh" sticky stack only.
 */
export function attachMomentumAndRubberBand(sectionEl, cardSelector) {
  if (!sectionEl) return () => {};
  let touching = false;
  let startY = 0;
  let lastY = 0;
  let lastTime = 0;
  let velocityPxPerSec = 0;
  let rubberOffset = 0;
  let rubberAnim = null;

  const getPositions = () => {
    const cards = Array.from(sectionEl.querySelectorAll(cardSelector));
    return cards.map((c) => Math.max(0, Math.round(c.getBoundingClientRect().top + window.scrollY - 96)));
  };

  const onDown = (e) => {
    if (isReducedMotion()) return;
    if (e.target.closest('button, a, input, select, textarea')) return;
    rubberAnim?.stop?.();
    touching = true;
    startY = e.clientY ?? e.touches?.[0]?.clientY ?? 0;
    lastY = startY;
    lastTime = performance.now();
    velocityPxPerSec = 0;
  };

  const onMove = (e) => {
    if (!touching || isReducedMotion()) return;
    const y = e.clientY ?? e.touches?.[0]?.clientY ?? lastY;
    const now = performance.now();
    const dt = Math.max(12, now - lastTime) / 1000;
    velocityPxPerSec = (lastY - y) / dt; // positive = scrolling down
    lastY = y;
    lastTime = now;

    // Detect pulling past top or bottom edge of the document
    const dy = y - startY;
    const atTop = window.scrollY <= 1 && dy > 0;
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const atBottom = window.scrollY >= maxScroll - 1 && dy < 0;

    if (atTop || atBottom) {
      // Half-speed resistance past edges
      rubberOffset = Math.max(-72, Math.min(72, dy * 0.5));
      sectionEl.style.transform = `translate3d(0, ${rubberOffset.toFixed(1)}px, 0)`;
    }
  };

  const onUp = () => {
    if (!touching) return;
    touching = false;

    if (rubberOffset !== 0) {
      const from = rubberOffset;
      rubberOffset = 0;
      rubberAnim = motionAnimate(
        sectionEl,
        { transform: [`translate3d(0, ${from.toFixed(1)}px, 0)`, 'translate3d(0, 0px, 0)'] },
        RUBBER_SPRING
      );
      Promise.resolve(rubberAnim?.finished).then(() => {
        sectionEl.style.transform = '';
      });
      return;
    }

    // Momentum projection when flick velocity is meaningful
    if (!isReducedMotion() && Math.abs(velocityPxPerSec) > 320) {
      const positions = getPositions();
      const targetY = projectSnapTarget(window.scrollY, velocityPxPerSec, positions);
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    }
  };

  sectionEl.addEventListener('touchstart', onDown, { passive: true });
  sectionEl.addEventListener('touchmove', onMove, { passive: true });
  sectionEl.addEventListener('touchend', onUp, { passive: true });
  sectionEl.addEventListener('touchcancel', onUp, { passive: true });

  return () => {
    rubberAnim?.stop?.();
    sectionEl.removeEventListener('touchstart', onDown);
    sectionEl.removeEventListener('touchmove', onMove);
    sectionEl.removeEventListener('touchend', onUp);
    sectionEl.removeEventListener('touchcancel', onUp);
    sectionEl.style.transform = '';
  };
}
