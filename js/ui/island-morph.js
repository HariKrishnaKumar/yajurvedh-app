import { animate as motionAnimate, spring as motionSpring } from 'motion';
import { isReducedMotion } from '../settings.js';
import { getUnreadCount, getNotifications } from '../notifications-store.js';
import { mountLottie } from '../motion/index.js';
import { escapeAttr, escapeHtml } from './media.js';

const ISLAND_SPRING = { type: motionSpring, stiffness: 340, damping: 30 };
const AUTO_DISMISS_MS = 5000;

let islandEl = null;
let autoHideTimer = null;
let lottieCleanup = null;

// Phone camera-flank state
let cameraBtn = null;
let cameraTimer = null;
let cameraLottieCleanup = null;
let cameraDetailsBackdrop = null;
let cameraDetailsOpen = false;
let currentBookingData = null;

function isPhoneViewport() {
  return typeof window !== 'undefined' && window.innerWidth < 744;
}

function getCutoutGapPx() {
  const params = new URLSearchParams(window.location.search);
  const paramVal = params.has('cutoutW') ? parseFloat(params.get('cutoutW')) : NaN;
  if (!Number.isNaN(paramVal) && paramVal >= 0) return Math.round(paramVal);
  const cssVal = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--camera-cutout-width'));
  if (!Number.isNaN(cssVal) && cssVal >= 0) return Math.round(cssVal);
  const ua = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
  if (/iPhone|iPod/i.test(ua)) return 126; // Dynamic Island default
  return 34; // Android punch-hole default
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

function clearCameraTimers() {
  if (cameraTimer) {
    window.clearTimeout(cameraTimer);
    cameraTimer = null;
  }
}

function destroyCameraFlank() {
  clearCameraTimers();
  if (cameraLottieCleanup) {
    try { cameraLottieCleanup(); } catch {}
    cameraLottieCleanup = null;
  }
  cameraBtn?.remove();
  cameraBtn = null;
  cameraDetailsBackdrop?.remove();
  cameraDetailsBackdrop = null;
  cameraDetailsOpen = false;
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

function hideCameraFlank() {
  if (!cameraBtn) return;
  clearCameraTimers();
  const btn = cameraBtn;

  const done = () => {
    if (cameraBtn === btn) destroyCameraFlank();
  };

  if (isReducedMotion()) {
    motionAnimate(btn, { opacity: [1, 0] }, { duration: 0.15, ease: 'ease-out' }).finished.then(done);
    return;
  }
  motionAnimate(
    btn,
    { opacity: [1, 0], transform: ['translateX(-50%) translateY(0px)', 'translateX(-50%) translateY(-28px)'] },
    { duration: 0.24, ease: 'ease-in' }
  ).finished.then(done);
}

function closeCameraDetails({ dismissFlank = true } = {}) {
  if (!cameraDetailsBackdrop) return;
  const bd = cameraDetailsBackdrop;
  cameraDetailsBackdrop = null;
  cameraDetailsOpen = false;
  document.removeEventListener('keydown', bd._onKey);

  const finish = () => {
    bd.remove();
    if (dismissFlank) hideCameraFlank();
  };

  if (isReducedMotion()) {
    motionAnimate(bd, { opacity: [1, 0] }, { duration: 0.15, ease: 'ease-out' }).finished.then(finish);
  } else {
    const card = bd.querySelector('.camera-details-card');
    motionAnimate(bd, { opacity: [1, 0] }, { duration: 0.18, ease: 'ease-in' });
    if (card) {
      motionAnimate(card, { transform: ['translateY(0px)', 'translateY(-16px)'], opacity: [1, 0] }, { duration: 0.18, ease: 'ease-in' }).finished.then(finish);
    } else {
      finish();
    }
  }
}

function openCameraDetails() {
  if (!currentBookingData || cameraDetailsOpen) return;
  // Stop the 5-second auto-dismiss timer while details card is open
  clearCameraTimers();
  cameraDetailsOpen = true;

  const { course, date, time } = currentBookingData;
  const timeLabel = time ? time.charAt(0).toUpperCase() + time.slice(1) : 'Flexible';

  const bd = document.createElement('div');
  bd.className = 'camera-details-backdrop';
  bd.setAttribute('data-camera-details-backdrop', '');
  bd.innerHTML = `
    <div id="yv-camera-details" class="camera-details-card yv-card" role="dialog" aria-modal="true" aria-label="Booking details">
      <div class="camera-details-handle" aria-hidden="true"></div>
      <div class="yv-island-card">
        <div class="camera-details-lottie" aria-hidden="true"></div>
        <div class="yv-island-copy">
          <div class="yv-island-eyebrow">Booking received</div>
          <div class="yv-island-title">${escapeHtml(course || 'Yajurvedh Course')}</div>
          <div class="yv-island-meta">${escapeHtml(date || 'Date TBD')} · ${escapeHtml(timeLabel)}</div>
        </div>
      </div>
      <p class="camera-details-hint">Tap outside or swipe up to close</p>
    </div>
  `;

  const card = bd.querySelector('.camera-details-card');
  const lottieSlot = bd.querySelector('.camera-details-lottie');
  if (lottieSlot) {
    mountLottie(lottieSlot, './assets/lottie/success-check.json', { loop: false }).catch(() => {});
  }

  // Close on tap outside card
  bd.addEventListener('click', (e) => {
    if (e.target === bd) closeCameraDetails({ dismissFlank: true });
  });

  // Close on Escape
  const onKey = (e) => {
    if (e.key === 'Escape') closeCameraDetails({ dismissFlank: true });
  };
  bd._onKey = onKey;
  document.addEventListener('keydown', onKey);

  // Close on swipe up gesture
  let startY = 0;
  let dragging = false;
  card.addEventListener('touchstart', (e) => {
    startY = e.touches?.[0]?.clientY ?? 0;
    dragging = true;
  }, { passive: true });
  card.addEventListener('touchmove', (e) => {
    if (!dragging) return;
    const dy = (e.touches?.[0]?.clientY ?? startY) - startY;
    if (dy < 0) {
      card.style.transform = `translateY(${Math.max(-90, dy).toFixed(1)}px)`;
    }
  }, { passive: true });
  card.addEventListener('touchend', (e) => {
    if (!dragging) return;
    dragging = false;
    const dy = (e.changedTouches?.[0]?.clientY ?? startY) - startY;
    if (dy <= -40) {
      closeCameraDetails({ dismissFlank: true });
    } else {
      card.style.transform = '';
    }
  }, { passive: true });

  document.body.appendChild(bd);
  cameraDetailsBackdrop = bd;

  if (isReducedMotion()) {
    motionAnimate(bd, { opacity: [0, 1] }, { duration: 0.15, ease: 'ease-out' });
  } else {
    motionAnimate(bd, { opacity: [0, 1] }, { duration: 0.2, ease: 'ease-out' });
    motionAnimate(card, { transform: ['translateY(-18px)', 'translateY(0px)'], opacity: [0, 1] }, ISLAND_SPRING);
  }
}

function showPhoneCameraBooking({ course, date, time }) {
  destroyCameraFlank();
  currentBookingData = { course, date, time };

  const cutoutGap = getCutoutGapPx();
  const label = `Booking received for ${course || 'course'}, tap for details`;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'yv-camera-confirm';
  btn.className = 'camera-confirm-wrap focus-ring';
  btn.setAttribute('aria-label', label);
  btn.setAttribute('data-cutout-gap', String(cutoutGap));
  btn.style.setProperty('--cutout-gap', `${cutoutGap}px`);

  btn.innerHTML = `
    <span class="camera-wing camera-wing-left" aria-hidden="true">
      <span class="camera-tick-slot" id="camera-tick-lottie"></span>
    </span>
    <span class="camera-cutout-spacer" aria-hidden="true"></span>
    <span class="camera-wing camera-wing-right" aria-hidden="true">
      <img src="./images/logo.webp" alt="" width="16" height="16" class="camera-brand-logo" />
    </span>
  `;

  btn.addEventListener('click', () => openCameraDetails());
  document.body.appendChild(btn);
  cameraBtn = btn;

  const tickSlot = btn.querySelector('#camera-tick-lottie');
  const logoEl = btn.querySelector('.camera-brand-logo');

  if (isReducedMotion()) {
    btn.style.transform = 'translateX(-50%) translateY(0px)';
    if (logoEl) logoEl.style.opacity = '1';
    motionAnimate(btn, { opacity: [0, 1] }, { duration: 0.15, ease: 'ease-out' });
    if (tickSlot) {
      mountLottie(tickSlot, './assets/lottie/success-check.json', { loop: false }).then((fn) => {
        if (cameraBtn === btn) cameraLottieCleanup = fn;
        else fn?.();
      });
    }
  } else {
    // 1. Logo starts hidden; tick draws first after spring lifts into status bar
    if (logoEl) logoEl.style.opacity = '0';
    motionAnimate(
      btn,
      {
        opacity: [0, 1],
        transform: ['translateX(-50%) translateY(24px)', 'translateX(-50%) translateY(0px)'],
      },
      ISLAND_SPRING
    );

    if (tickSlot) {
      mountLottie(tickSlot, './assets/lottie/success-check.json', { loop: false }).then((fn) => {
        if (cameraBtn === btn) cameraLottieCleanup = fn;
        else fn?.();
      });
    }

    // 2. Fade logo in after tick starts drawing
    window.setTimeout(() => {
      if (cameraBtn === btn && logoEl) {
        motionAnimate(logoEl, { opacity: [0, 1] }, { duration: 0.18, ease: 'ease-out' });
      }
    }, 180);
  }

  // Auto-hide after 5 seconds (unless details card was opened)
  cameraTimer = window.setTimeout(() => {
    if (!cameraDetailsOpen) {
      hideCameraFlank();
    }
  }, AUTO_DISMISS_MS);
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

  autoHideTimer = window.setTimeout(() => collapseIsland(), durationMs);
}

export function showBookingIsland({ course, date, time }) {
  // Phones (<744px): beside camera cutout; Tablet & Desktop (>=744px): centered confirmation card
  if (isPhoneViewport()) {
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
    { mountCheck: true, durationMs: 3000 }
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
