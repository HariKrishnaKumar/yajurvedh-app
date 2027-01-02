import { animate as motionAnimate, spring as motionSpring } from 'motion';
import { isReducedMotion } from '../settings.js';
import { getUnreadCount, getNotifications } from '../notifications-store.js';
import { mountLottie } from '../motion/index.js';
import { escapeHtml } from './media.js';

const ISLAND_SPRING = { type: motionSpring, stiffness: 340, damping: 30 };
const AUTO_DISMISS_MS = 5000;
const INITIAL_EXPAND_DELAY_MS = 160;
const SIDE_GAP_PX = 10; // exact equal spacing between camera edge and tick/logo on both sides
const ICON_PX = 16;
const IOS_OUTER_PAD_PX = 10;
const ANDROID_OUTER_PAD_PX = 18; // slightly wider Android pill (112px) for easy tapping
const BORDER_PAIR_PX = 2; // 1px left + 1px right border (border-box)

let islandEl = null;
let autoHideTimer = null;
let lottieCleanup = null;

// Single morphing phone camera island state
let camEl = null;
let camBackdrop = null;
let camLottieCleanup = null;
let camState = 'hidden'; // 'hidden' | 'docked' | 'expanded' | 'dismissing'
let camTimer = null;
let camExpandDelay = null;
let camFadeTimer = null;
let camBooking = null;
let camTriggerBeforeOpen = null;
let camKeyHandler = null;
let camResizeHandler = null;
let camOpToken = 0;

function isPhoneViewport() {
  return typeof window !== 'undefined' && window.innerWidth < 744;
}

function getSafeTopPx() {
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;top:0;left:0;width:0;height:0;visibility:hidden;pointer-events:none;padding-top:var(--safe-top, 0px);';
  document.documentElement.appendChild(probe);
  const val = parseFloat(getComputedStyle(probe).paddingTop) || 0;
  probe.remove();
  return val;
}

function readCssPxVar(name) {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name);
  const val = parseFloat(raw);
  return !Number.isNaN(val) && val >= 0 ? Math.round(val) : null;
}

function hasCameraCutout(safeTop) {
  const params = new URLSearchParams(window.location.search);
  if (params.has('hasCutout')) return params.get('hasCutout') !== '0';
  if (document.documentElement.dataset.hasCutout === 'false') return false;
  if (document.documentElement.dataset.hasCutout === 'true') return true;
  const ua = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
  if (/iPhone|iPod/i.test(ua)) {
    // iPhone SE 3 / SE 2 / non-notch iPhones have safeTop <= 24 (20px status bar, 375×667)
    if (safeTop <= 24) return false;
    const sw = Math.min(window.screen?.width || 999, window.innerWidth || 999);
    const sh = Math.max(window.screen?.height || 999, window.innerHeight || 999);
    if (sw <= 375 && sh <= 667) return false;
  }
  return true;
}

function getCutoutSpec(safeTop) {
  const params = new URLSearchParams(window.location.search);
  const pW = params.has('cutoutW') ? parseFloat(params.get('cutoutW')) : NaN;
  const pTop = params.has('cutoutTop') ? parseFloat(params.get('cutoutTop')) : NaN;
  const pH = params.has('cutoutH') ? parseFloat(params.get('cutoutH')) : NaN;

  const cssW = readCssPxVar('--camera-cutout-width');
  const cssTop = readCssPxVar('--camera-cutout-top');
  const cssH = readCssPxVar('--camera-cutout-height');

  const ua = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
  const isIos = /iPhone|iPod/i.test(ua);

  let defW = 22;
  let defTop = safeTop > 38 ? Math.round((safeTop - 22) / 2) : 8;
  let defH = 22;

  if (isIos) {
    if (safeTop >= 54) {
      // Dynamic Island (iPhone 17 / 17 Pro Max, real hardware top 11px, height 37px, width 126px)
      defW = 126;
      defTop = 11;
      defH = 37;
    } else {
      // Notch (iPhone 17e, real hardware top 0px, height 34px, width 164px)
      defW = 164;
      defTop = 0;
      defH = 34;
    }
  }

  return {
    cutoutW: !Number.isNaN(pW) && pW >= 0 ? Math.round(pW) : (cssW ?? defW),
    cutoutTop: !Number.isNaN(pTop) && pTop >= 0 ? Math.round(pTop) : (cssTop ?? defTop),
    cutoutH: !Number.isNaN(pH) && pH >= 0 ? Math.round(pH) : (cssH ?? defH),
  };
}

function getCameraGeometry() {
  const vw = window.innerWidth || 390;
  const safeTop = getSafeTopPx();
  const { cutoutW, cutoutTop, cutoutH } = getCutoutSpec(safeTop);
  const ua = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
  const isIos = /iPhone|iPod/i.test(ua);
  const outerPad = isIos ? IOS_OUTER_PAD_PX : ANDROID_OUTER_PAD_PX;

  // Pill matches the exact top edge and height of the island/notch/punch-hole on that model
  const pillH = Math.max(22, cutoutH);
  const pillTop = cutoutTop;

  // Exact symmetric layout: outerPad + tick(16) + gapL(10) + cutoutW + gapR(10) + logo(16) + outerPad + border(2)
  const pillW = outerPad + ICON_PX + SIDE_GAP_PX + cutoutW + SIDE_GAP_PX + ICON_PX + outerPad + BORDER_PAIR_PX;

  // Expanded card: about 85% of screen width, positioned under the status bar.
  const cardW = Math.round(vw * 0.85);
  const cardTop = Math.round(Math.max(safeTop, pillTop + pillH, 12) + 8);
  const cardRadius = 24;
  const pillRadius = 999;

  return { vw, safeTop, cutoutW, pillW, pillH, pillTop, pillRadius, sideGap: SIDE_GAP_PX, outerPad, cardW, cardTop, cardRadius };
}

function measureCardHeight(el, cardW) {
  const body = el.querySelector('.camera-island-body');
  if (!body) return 148;
  const prevW = body.style.width;
  const prevPos = body.style.position;
  const prevVis = body.style.visibility;
  const prevOp = body.style.opacity;
  const prevDisp = body.style.display;

  body.style.width = `${Math.max(120, cardW - 36)}px`;
  body.style.position = 'fixed';
  body.style.visibility = 'hidden';
  body.style.opacity = '0';
  body.style.display = 'flex';
  const bodyH = body.scrollHeight || 96;

  body.style.width = prevW;
  body.style.position = prevPos;
  body.style.visibility = prevVis;
  body.style.opacity = prevOp;
  body.style.display = prevDisp;

  // Header row (44px) + border (2px) + body (already includes 6px top / 16px bottom padding)
  return Math.max(128, Math.ceil(bodyH + 48));
}

function ensureIsland() {
  if (islandEl && islandEl.isConnected) return islandEl;
  islandEl = document.createElement('div');
  islandEl.id = 'yv-island-morph';
  islandEl.className = 'yv-island';
  islandEl.setAttribute('data-island-state', 'pill');
  islandEl.setAttribute('role', 'status');
  islandEl.setAttribute('aria-live', 'polite');
  islandEl.setAttribute('aria-hidden', 'true');
  islandEl.innerHTML = `<div class="yv-island-pill-dot" aria-hidden="true"></div><span class="yv-island-pill-label">Yajurvedh</span>`;
  // Reset idle timeout on any interaction inside the centered confirmation card (SE 3, tablets, desktop)
  const resetCenterIdle = () => {
    if (islandEl?.getAttribute('data-island-state') === 'expanded' && islandEl._idleMs) {
      if (autoHideTimer) window.clearTimeout(autoHideTimer);
      autoHideTimer = window.setTimeout(() => collapseIsland(), islandEl._idleMs);
    }
  };
  ['pointerdown', 'touchstart', 'touchmove', 'wheel', 'keydown'].forEach((evt) => {
    islandEl.addEventListener(evt, resetCenterIdle, { passive: true });
  });
  islandEl.addEventListener('scroll', resetCenterIdle, { passive: true, capture: true });
  document.body.appendChild(islandEl);
  return islandEl;
}

function clearTimers() {
  if (autoHideTimer) {
    window.clearTimeout(autoHideTimer);
    autoHideTimer = null;
  }
  if (lottieCleanup) {
    try { lottieCleanup(); } catch {}
    lottieCleanup = null;
  }
}

function clearCamTimers() {
  if (camTimer) {
    window.clearTimeout(camTimer);
    camTimer = null;
  }
  if (camExpandDelay) {
    window.clearTimeout(camExpandDelay);
    camExpandDelay = null;
  }
  if (camFadeTimer) {
    window.clearTimeout(camFadeTimer);
    camFadeTimer = null;
  }
}

function destroyCameraIsland({ restoreFocus = false } = {}) {
  camOpToken += 1;
  clearCamTimers();
  if (camLottieCleanup) {
    try { camLottieCleanup(); } catch {}
    camLottieCleanup = null;
  }
  if (camKeyHandler) {
    document.removeEventListener('keydown', camKeyHandler);
    camKeyHandler = null;
  }
  if (camResizeHandler) {
    window.removeEventListener('resize', camResizeHandler);
    window.removeEventListener('orientationchange', camResizeHandler);
    camResizeHandler = null;
  }
  camBackdrop?.remove();
  camBackdrop = null;
  camEl?.remove();
  camEl = null;
  camState = 'hidden';

  if (restoreFocus && camTriggerBeforeOpen && camTriggerBeforeOpen.isConnected) {
    try { camTriggerBeforeOpen.focus({ preventScroll: true }); } catch {}
  }
  camTriggerBeforeOpen = null;
}

function setDockedA11y(el, course) {
  el.setAttribute('role', 'button');
  el.setAttribute('tabindex', '0');
  el.setAttribute('aria-expanded', 'false');
  el.setAttribute('aria-label', `Booking received for ${course || 'course'}, tap for details`);
  el.removeAttribute('aria-modal');
  el.setAttribute('data-state', 'docked');
}

function setExpandedA11y(el) {
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', 'Booking details');
  el.setAttribute('aria-expanded', 'true');
  el.setAttribute('tabindex', '-1');
  el.setAttribute('data-state', 'expanded');
}

function ensureBackdrop() {
  if (camBackdrop && camBackdrop.isConnected) return camBackdrop;
  const bd = document.createElement('div');
  bd.className = 'camera-island-backdrop';
  bd.setAttribute('data-camera-backdrop', '');
  bd.style.opacity = '0';
  bd.addEventListener('click', () => {
    if (camState === 'expanded') collapseCameraCard({ autoDismiss: false });
  });
  document.body.appendChild(bd);
  camBackdrop = bd;
  return bd;
}

function removeBackdrop(durationMs = 180) {
  if (!camBackdrop) return;
  const bd = camBackdrop;
  camBackdrop = null;
  motionAnimate(bd, { opacity: [parseFloat(getComputedStyle(bd).opacity) || 1, 0] }, { duration: durationMs / 1000, ease: 'ease-out' })
    .finished.then(() => bd.remove())
    .catch(() => bd.remove());
}

function applyDockedStyle(el, geom) {
  el.style.width = `${geom.pillW}px`;
  el.style.height = `${geom.pillH}px`;
  el.style.top = `${geom.pillTop}px`;
  el.style.borderRadius = `${geom.pillRadius}px`;
  el.style.setProperty('--cutout-gap', `${geom.cutoutW}px`);
  el.style.setProperty('--camera-side-gap', `${geom.sideGap}px`);
  el.style.setProperty('--camera-outer-pad', `${geom.outerPad}px`);
  el.setAttribute('data-pill-width', String(geom.pillW));
  el.setAttribute('data-pill-top', String(geom.pillTop));
  el.setAttribute('data-pill-height', String(geom.pillH));
  el.setAttribute('data-side-gap', String(geom.sideGap));
  el.setAttribute('data-outer-pad', String(geom.outerPad));
  el.setAttribute('data-safe-top', String(Math.round(geom.safeTop)));
  el.setAttribute('data-cutout-gap', String(geom.cutoutW));
}

function resetIdleTimer() {
  if (camTimer) {
    window.clearTimeout(camTimer);
    camTimer = null;
  }
  const token = camOpToken;
  camTimer = window.setTimeout(() => {
    if (token !== camOpToken || !camEl) return;
    if (camState === 'expanded') {
      collapseCameraCard({ autoDismiss: true });
    } else if (camState === 'docked') {
      fadeOutAndRemovePill(token);
    }
  }, AUTO_DISMISS_MS);
}

function fadeOutAndRemovePill(token) {
  if (!camEl || token !== camOpToken) return;
  const el = camEl;
  const tickSlot = el.querySelector('.camera-tick-slot');
  const logoEl = el.querySelector('.camera-brand-logo');
  camState = 'dismissing';

  if (isReducedMotion()) {
    motionAnimate(el, { opacity: [parseFloat(getComputedStyle(el).opacity) || 1, 0] }, { duration: 0.15, ease: 'ease-out' })
      .finished.then(() => {
        if (token === camOpToken) destroyCameraIsland({ restoreFocus: true });
      })
      .catch(() => {
        if (token === camOpToken) destroyCameraIsland({ restoreFocus: true });
      });
    return;
  }

  // First fade out tick and logo inside the docked pill
  const fades = [];
  if (tickSlot) fades.push(motionAnimate(tickSlot, { opacity: [1, 0] }, { duration: 0.18, ease: 'ease-out' }).finished);
  if (logoEl) fades.push(motionAnimate(logoEl, { opacity: [1, 0] }, { duration: 0.18, ease: 'ease-out' }).finished);

  Promise.allSettled(fades).then(() => {
    if (token !== camOpToken || !camEl) return;
    // Then fade out the pill itself, leaving only the camera
    motionAnimate(el, { opacity: [1, 0] }, { duration: 0.18, ease: 'ease-out' })
      .finished.then(() => {
        if (token === camOpToken) destroyCameraIsland({ restoreFocus: true });
      })
      .catch(() => {
        if (token === camOpToken) destroyCameraIsland({ restoreFocus: true });
      });
  });
}

function collapseCameraCard({ autoDismiss = false } = {}) {
  if (!camEl || camState !== 'expanded') return;
  const token = ++camOpToken;
  clearCamTimers();

  const el = camEl;
  const body = el.querySelector('.camera-island-body');
  const tickSlot = el.querySelector('.camera-tick-slot');
  const logoEl = el.querySelector('.camera-brand-logo');
  const geom = getCameraGeometry();
  const reduced = isReducedMotion();

  if (reduced) {
    removeBackdrop(150);
    motionAnimate(el, { opacity: [1, 0] }, { duration: 0.15, ease: 'ease-out' })
      .finished.then(() => {
        if (token !== camOpToken || !camEl) return;
        if (autoDismiss) {
          destroyCameraIsland({ restoreFocus: true });
          return;
        }
        el.classList.remove('is-expanded');
        if (body) body.style.opacity = '0';
        applyDockedStyle(el, geom);
        el.style.opacity = '1';
        camState = 'docked';
        setDockedA11y(el, camBooking?.course);
        resetIdleTimer(); // docked pill also disappears after 5s idle
        try { el.focus({ preventScroll: true }); } catch {}
      })
      .catch(() => {});
    return;
  }

  // Reverse morph: fade inner text quickly, shrink card smoothly back upward into docked pill
  camState = autoDismiss ? 'dismissing' : 'docked';
  removeBackdrop(220);

  if (body) {
    motionAnimate(body, { opacity: [parseFloat(getComputedStyle(body).opacity) || 1, 0], transform: ['translateY(0px)', 'translateY(-6px)'] }, { duration: 0.14, ease: 'ease-in' });
  }
  if (tickSlot) {
    motionAnimate(tickSlot, { transform: ['scale(1.2)', 'scale(1)'] }, ISLAND_SPRING);
  }
  if (logoEl) {
    motionAnimate(logoEl, { transform: ['scale(1.2)', 'scale(1)'] }, ISLAND_SPRING);
  }

  const fromW = parseFloat(el.style.width) || el.getBoundingClientRect().width || geom.cardW;
  const fromH = parseFloat(el.style.height) || el.getBoundingClientRect().height || 148;
  const fromTop = parseFloat(el.style.top) || el.getBoundingClientRect().top || geom.cardTop;
  const fromRad = parseFloat(el.style.borderRadius) || geom.cardRadius;

  motionAnimate(
    el,
    {
      width: [`${fromW}px`, `${geom.pillW}px`],
      height: [`${fromH}px`, `${geom.pillH}px`],
      top: [`${fromTop}px`, `${geom.pillTop}px`],
      borderRadius: [`${fromRad}px`, `${geom.pillRadius}px`],
    },
    ISLAND_SPRING
  )
    .finished.then(() => {
      if (token !== camOpToken || !camEl) return;
      el.classList.remove('is-expanded');
      applyDockedStyle(el, geom);
      if (body) {
        body.style.opacity = '0';
        body.style.transform = '';
      }
      if (autoDismiss) {
        fadeOutAndRemovePill(token);
      } else {
        camState = 'docked';
        setDockedA11y(el, camBooking?.course);
        resetIdleTimer(); // docked pill also disappears after 5s idle
        try { el.focus({ preventScroll: true }); } catch {}
      }
    })
    .catch(() => {
      if (token !== camOpToken || !camEl) return;
      if (autoDismiss) fadeOutAndRemovePill(token);
      else {
        el.classList.remove('is-expanded');
        applyDockedStyle(el, geom);
        camState = 'docked';
        setDockedA11y(el, camBooking?.course);
      }
    });
}

function expandCameraCard({ startAutoTimer = true } = {}) {
  if (!camEl || !camBooking) return;
  const token = ++camOpToken;
  clearCamTimers();

  const el = camEl;
  const body = el.querySelector('.camera-island-body');
  const tickSlot = el.querySelector('.camera-tick-slot');
  const logoEl = el.querySelector('.camera-brand-logo');
  const geom = getCameraGeometry();
  const cardH = measureCardHeight(el, geom.cardW);
  const reduced = isReducedMotion();

  const bd = ensureBackdrop();
  camState = 'expanded';
  el.classList.add('is-expanded');
  setExpandedA11y(el);

  // Keep tick & logo clearly visible when re-opening
  if (tickSlot) tickSlot.style.opacity = '1';
  if (logoEl) logoEl.style.opacity = '1';

  const scheduleAutoDismiss = () => {
    if (!startAutoTimer) return;
    resetIdleTimer();
  };

  if (reduced) {
    el.style.width = `${geom.cardW}px`;
    el.style.height = `${cardH}px`;
    el.style.top = `${geom.cardTop}px`;
    el.style.borderRadius = `${geom.cardRadius}px`;
    el.style.opacity = '0';
    if (body) body.style.opacity = '1';
    if (tickSlot) tickSlot.style.transform = 'scale(1.2)';
    if (logoEl) logoEl.style.transform = 'scale(1.2)';
    motionAnimate(bd, { opacity: [0, 1] }, { duration: 0.15, ease: 'ease-out' });
    motionAnimate(el, { opacity: [0, 1] }, { duration: 0.15, ease: 'ease-out' })
      .finished.then(() => {
        if (token === camOpToken) {
          try { el.focus({ preventScroll: true }); } catch {}
        }
      })
      .catch(() => {});
    scheduleAutoDismiss();
    return;
  }

  motionAnimate(bd, { opacity: [parseFloat(getComputedStyle(bd).opacity) || 0, 1] }, { duration: 0.22, ease: 'ease-out' });

  const fromW = parseFloat(el.style.width) || geom.pillW;
  const fromH = parseFloat(el.style.height) || geom.pillH;
  const fromTop = parseFloat(el.style.top) || geom.pillTop;
  const fromRad = parseFloat(el.style.borderRadius) || geom.pillRadius;

  el.style.opacity = '1';
  if (body) body.style.opacity = '0';

  // Grow downward and widen into the 85% width card with spring (stiffness 340, damping 30)
  motionAnimate(
    el,
    {
      width: [`${fromW}px`, `${geom.cardW}px`],
      height: [`${fromH}px`, `${cardH}px`],
      top: [`${fromTop}px`, `${geom.cardTop}px`],
      borderRadius: [`${fromRad}px`, `${geom.cardRadius}px`],
    },
    ISLAND_SPRING
  );

  // Move/scale tick and logo smoothly into card proportions
  if (tickSlot) {
    motionAnimate(tickSlot, { transform: ['scale(1)', 'scale(1.2)'] }, ISLAND_SPRING);
  }
  if (logoEl) {
    motionAnimate(logoEl, { transform: ['scale(1)', 'scale(1.2)'] }, ISLAND_SPRING);
  }

  // Fade in card copy as the pill widens
  if (body) {
    camFadeTimer = window.setTimeout(() => {
      if (token !== camOpToken || camState !== 'expanded') return;
      motionAnimate(body, { opacity: [0, 1], transform: ['translateY(8px)', 'translateY(0px)'] }, { duration: 0.18, ease: 'ease-out' });
    }, 90);
  }

  try { el.focus({ preventScroll: true }); } catch {}
  scheduleAutoDismiss();
}

function showPhoneCameraBooking({ course, date, time }) {
  const prevFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  destroyCameraIsland({ restoreFocus: false });
  camTriggerBeforeOpen = prevFocus;
  camBooking = { course, date, time };

  const token = ++camOpToken;
  const geom = getCameraGeometry();
  const timeLabel = time ? time.charAt(0).toUpperCase() + time.slice(1) : 'Flexible';

  const el = document.createElement('div');
  el.id = 'yv-camera-confirm';
  el.className = 'camera-island focus-ring';
  applyDockedStyle(el, geom);
  setDockedA11y(el, course);

  el.innerHTML = `
    <div class="camera-island-head">
      <span class="camera-tick-wrap">
        <span class="camera-hit-area" data-hit-target="tick" aria-hidden="true"></span>
        <span class="camera-tick-slot" id="camera-tick-lottie" aria-hidden="true"></span>
      </span>
      <span class="camera-cutout-spacer" aria-hidden="true"></span>
      <span class="camera-logo-wrap">
        <span class="camera-hit-area" data-hit-target="logo" aria-hidden="true"></span>
        <img src="./images/logo.webp" alt="" width="16" height="16" class="camera-brand-logo" aria-hidden="true" />
      </span>
    </div>
    <div class="camera-island-body" aria-hidden="false">
      <div class="camera-island-eyebrow">BOOKING RECEIVED</div>
      <div class="camera-island-title">${escapeHtml(course || 'Yajurvedh Course')}</div>
      <div class="camera-island-meta">${escapeHtml(date || 'Date TBD')} · ${escapeHtml(timeLabel)}</div>
      <div class="camera-island-hint">Tap outside or swipe up to close</div>
    </div>
  `;

  // Click / tap handler: toggle expand <-> collapse back into docked pill
  el.addEventListener('click', (e) => {
    e.stopPropagation();
    if (camState === 'docked') {
      expandCameraCard({ startAutoTimer: true });
    } else if (camState === 'expanded') {
      collapseCameraCard({ autoDismiss: false });
    }
  });

  // Any tap, swipe, scroll, wheel, or non-Escape key inside pill or card resets the 5s idle timer
  const onInteract = () => {
    if (camState === 'expanded' || camState === 'docked') {
      resetIdleTimer();
    }
  };
  ['pointerdown', 'touchstart', 'touchmove', 'wheel'].forEach((evt) => {
    el.addEventListener(evt, onInteract, { passive: true });
  });
  el.addEventListener('scroll', onInteract, { passive: true, capture: true });

  // Keyboard toggle when docked; reset idle on any other key inside
  el.addEventListener('keydown', (e) => {
    if (camState === 'docked' && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      expandCameraCard({ startAutoTimer: true });
    } else if (e.key !== 'Escape') {
      onInteract();
    }
  });

  // Swipe up gesture to close expanded card back into the pill
  let startY = 0;
  let dragging = false;
  el.addEventListener('touchstart', (e) => {
    if (camState !== 'expanded') return;
    startY = e.touches?.[0]?.clientY ?? 0;
    dragging = true;
  }, { passive: true });
  el.addEventListener('touchmove', (e) => {
    if (!dragging || camState !== 'expanded') return;
    const dy = (e.touches?.[0]?.clientY ?? startY) - startY;
    if (dy < 0) {
      el.style.transform = `translateX(-50%) translateY(${Math.max(-90, dy).toFixed(1)}px)`;
    }
  }, { passive: true });
  el.addEventListener('touchend', (e) => {
    if (!dragging) return;
    dragging = false;
    el.style.transform = '';
    if (camState !== 'expanded') return;
    const dy = (e.changedTouches?.[0]?.clientY ?? startY) - startY;
    if (dy <= -36) {
      collapseCameraCard({ autoDismiss: false });
    }
  }, { passive: true });

  // Escape key collapses card back into pill
  camKeyHandler = (e) => {
    if (e.key === 'Escape' && camState === 'expanded') {
      collapseCameraCard({ autoDismiss: false });
    }
  };
  document.addEventListener('keydown', camKeyHandler);

  // Keep docked pill / expanded card aligned on rotation or resize; dismiss if leaving phone width
  camResizeHandler = () => {
    if (!camEl) return;
    if (!isPhoneViewport()) {
      destroyCameraIsland({ restoreFocus: false });
      return;
    }
    const g = getCameraGeometry();
    camEl.style.setProperty('--cutout-gap', `${g.cutoutW}px`);
    if (camState === 'docked') {
      applyDockedStyle(camEl, g);
    } else if (camState === 'expanded') {
      camEl.style.width = `${g.cardW}px`;
      camEl.style.height = `${measureCardHeight(camEl, g.cardW)}px`;
      camEl.style.top = `${g.cardTop}px`;
    }
  };
  window.addEventListener('resize', camResizeHandler);
  window.addEventListener('orientationchange', camResizeHandler);

  document.body.appendChild(el);
  camEl = el;
  camState = 'docked';

  const tickSlot = el.querySelector('#camera-tick-lottie');
  if (tickSlot) {
    mountLottie(tickSlot, './assets/lottie/success-check.json', { loop: false }).then((fn) => {
      if (camEl === el) camLottieCleanup = fn;
      else fn?.();
    });
  }

  if (isReducedMotion()) {
    expandCameraCard({ startAutoTimer: true });
    return;
  }

  // Briefly reveal the docked pill on the camera, then spring-expand into the card
  el.style.opacity = '1';
  camExpandDelay = window.setTimeout(() => {
    if (token === camOpToken && camEl === el && camState === 'docked') {
      expandCameraCard({ startAutoTimer: true });
    }
  }, INITIAL_EXPAND_DELAY_MS);
}

export function collapseIsland() {
  if (!islandEl) return;
  clearTimers();
  islandEl.setAttribute('data-island-state', 'pill');
  islandEl.setAttribute('aria-hidden', 'true');

  if (isReducedMotion()) {
    motionAnimate(islandEl, { opacity: [1, 0] }, { duration: 0.15, ease: 'ease-out' }).finished.then(() => {
      if (islandEl.getAttribute('data-island-state') === 'pill') {
        islandEl.classList.remove('is-expanded', 'is-visible');
      }
    });
    return;
  }

  motionAnimate(
    islandEl,
    { transform: ['translateX(-50%) scale(1, 1)', 'translateX(-50%) scale(0.42, 0.36)'], opacity: [1, 0] },
    ISLAND_SPRING
  ).finished.then(() => {
    if (islandEl.getAttribute('data-island-state') === 'pill') {
      islandEl.classList.remove('is-expanded', 'is-visible');
    }
  });
}

function expandIsland(html, { mountCheck = false, durationMs = 3000 } = {}) {
  const el = ensureIsland();
  clearTimers();

  el.innerHTML = html;
  el.classList.add('is-visible', 'is-expanded');
  el.setAttribute('data-island-state', 'expanded');
  el.setAttribute('aria-hidden', 'false');

  if (isReducedMotion()) {
    el.style.transform = 'translateX(-50%)';
    motionAnimate(el, { opacity: [0, 1] }, { duration: 0.15, ease: 'ease-out' });
  } else {
    motionAnimate(
      el,
      { transform: ['translateX(-50%) scale(0.42, 0.36)', 'translateX(-50%) scale(1, 1)'], opacity: [0, 1] },
      ISLAND_SPRING
    );
  }

  if (mountCheck) {
    const slot = el.querySelector('.yv-island-lottie');
    if (slot) {
      mountLottie(slot, './assets/lottie/success-check.json', { loop: false }).then((fn) => {
        if (el.getAttribute('data-island-state') === 'expanded') {
          lottieCleanup = fn;
        } else {
          fn?.();
        }
      });
    }
  }

  el._idleMs = durationMs;
  autoHideTimer = window.setTimeout(() => collapseIsland(), durationMs);
}

export function showBookingIsland({ course, date, time }) {
  // Phones WITH a notch, Dynamic Island, or punch-hole (<744px): morphing camera pill.
  // iPhone SE 3 (no notch/island), tablets, and desktop: keep centered confirmation card (5s idle timeout).
  if (isPhoneViewport() && hasCameraCutout(getSafeTopPx())) {
    showPhoneCameraBooking({ course, date, time });
    return;
  }

  const timeLabel = time ? time.charAt(0).toUpperCase() + time.slice(1) : 'Flexible';
  expandIsland(
    `
      <div class="yv-island-card">
        <div class="yv-island-lottie" aria-hidden="true"></div>
        <div class="yv-island-copy">
          <div class="yv-island-eyebrow">Booking received</div>
          <div class="yv-island-title">${escapeHtml(course || 'Yajurvedh Course')}</div>
          <div class="yv-island-meta">${escapeHtml(date || 'Date TBD')} · ${escapeHtml(timeLabel)}</div>
        </div>
      </div>
    `,
    { mountCheck: true, durationMs: AUTO_DISMISS_MS }
  );
}

export function showNotificationsIsland() {
  const unread = getUnreadCount();
  const latest = getNotifications().find((n) => !n.read) || getNotifications()[0];
  const headline = unread > 0
    ? `${unread} unread notification${unread === 1 ? '' : 's'}`
    : 'You are all caught up';
  const sub = latest ? latest.title : 'Open Profile to view notifications';

  expandIsland(
    `
      <div class="yv-island-card yv-island-notif">
        <div class="yv-island-badge-dot" aria-hidden="true">${unread > 9 ? '9+' : unread}</div>
        <div class="yv-island-copy">
          <div class="yv-island-eyebrow">${escapeHtml(headline)}</div>
          <div class="yv-island-title">${escapeHtml(sub)}</div>
          <div class="yv-island-meta"><a href="#/profile" class="yv-island-link">Open Profile →</a></div>
        </div>
      </div>
    `,
    { mountCheck: false, durationMs: 3000 }
  );
}

export function initIsland() {
  ensureIsland();
}
