import { animate as motionAnimate, spring as motionSpring } from 'motion';
import { isReducedMotion } from '../settings.js';
import { getUnreadCount, getNotifications } from '../notifications-store.js';
import { mountLottie } from '../motion/index.js';
import { escapeHtml } from './media.js';

const ISLAND_SPRING = { type: motionSpring, stiffness: 340, damping: 30 };

let islandEl = null;
let autoHideTimer = null;
let lottieCleanup = null;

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

  autoHideTimer = window.setTimeout(() => collapseIsland(), durationMs);
}

export function showBookingIsland({ course, date, time }) {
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
