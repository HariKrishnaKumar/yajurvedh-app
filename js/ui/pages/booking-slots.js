import { getUser } from '../../auth.js';
import { isReducedMotion } from '../../settings.js';
import { Icon } from '../icons.js';
import { escapeHtml, escapeAttr } from '../media.js';

// Nature morph cycle: forest -> mountain -> river -> forest
// Local WebP assets fetched via Unsplash API into images/nature/ (credits in credits.json)
const NATURE_CYCLE = [
  { key: 'forest', src: './images/nature/forest.webp', scene: 'Forest trees in morning sun rays' },
  { key: 'mountain', src: './images/nature/mountain.webp', scene: 'Snow-capped mountain peaks and valley' },
  { key: 'river', src: './images/nature/river.webp', scene: 'Calm river winding between trees' },
];

const HOLD_MS = 2000;
const FADE_MS = 1200;
const STEP_MS = HOLD_MS + FADE_MS;

// Sample data only (no saving)
const SAMPLE_BOOKING_SLOTS = [
  {
    id: 'slot-1',
    course: 'Boot Camp',
    category: 'Programs Offered',
    date: 'Thu, 14 Jan 2027',
    time: '09:30 AM – 11:30 AM · Morning',
    status: 'Confirmed',
    startIndex: 0, // forest
  },
  {
    id: 'slot-2',
    course: 'AI and Digital Literacy',
    category: 'Programs Offered',
    date: 'Tue, 19 Jan 2027',
    time: '02:00 PM – 04:00 PM · Afternoon',
    status: 'Confirmed',
    startIndex: 1, // mountain
  },
  {
    id: 'slot-3',
    course: 'Business Analytics',
    category: 'Programs Offered',
    date: 'Sat, 23 Jan 2027',
    time: '06:00 PM – 07:30 PM · Evening',
    status: 'Pending',
    startIndex: 2, // river
  },
  {
    id: 'slot-4',
    course: 'Elevate & Excel',
    category: 'Programs Offered',
    date: 'Wed, 27 Jan 2027',
    time: '10:00 AM – 12:00 PM · Morning',
    status: 'Pending',
    startIndex: 0, // forest (offset phase vs slot-1)
  },
];

function startCardCycle(cardEl, startIndex, phaseDelayMs) {
  const layers = Array.from(cardEl.querySelectorAll('.slot-nature-layer'));
  if (layers.length < 2) return () => {};

  let activeIdx = startIndex % layers.length;
  let timer = null;
  let startTimeout = null;
  let visible = false;
  let disposed = false;

  const showLayer = (idx) => {
    layers.forEach((img, i) => {
      const isActive = i === idx;
      img.classList.toggle('is-active', isActive);
      img.setAttribute('data-active', String(isActive));
      if (isActive) img.removeAttribute('aria-hidden');
      else img.setAttribute('aria-hidden', 'true');
    });
    cardEl.setAttribute('data-current-theme', layers[idx].getAttribute('data-theme-key') || '');
  };

  // Initialize starting slide cleanly
  showLayer(activeIdx);

  if (isReducedMotion()) {
    return () => {};
  }

  const advance = () => {
    if (disposed || !visible || isReducedMotion()) return;
    activeIdx = (activeIdx + 1) % layers.length;
    showLayer(activeIdx);
  };

  const startTimer = () => {
    if (timer || startTimeout || disposed || isReducedMotion()) return;
    startTimeout = window.setTimeout(() => {
      startTimeout = null;
      if (disposed || !visible) return;
      advance();
      timer = window.setInterval(advance, STEP_MS);
    }, HOLD_MS + phaseDelayMs);
  };

  const stopTimer = () => {
    if (startTimeout) {
      window.clearTimeout(startTimeout);
      startTimeout = null;
    }
    if (timer) {
      window.clearInterval(timer);
      timer = null;
    }
  };

  // Pause cycle whenever card scrolls off screen
  let observer = null;
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target !== cardEl) continue;
          visible = entry.isIntersecting;
          if (visible) startTimer();
          else stopTimer();
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(cardEl);
  } else {
    visible = true;
    startTimer();
  }

  return () => {
    disposed = true;
    stopTimer();
    observer?.disconnect();
  };
}

export function renderBookingSlotsPage(container) {
  const user = getUser();
  const canAccess = ['Candidate', 'Customer'].includes(user.role || '');

  // Strict Candidate & Customer role gate: Admin, Worker, and public users must never see booking slots
  if (!canAccess) {
    container.innerHTML = `
      <section class="yv-card admin-restricted" aria-label="Candidate or Customer access required">
        <div class="admin-restricted-icon">${Icon.render('shield', { size: 28, active: true })}</div>
        <h1 class="font-display" style="font-size:22px;font-weight:700;">Restricted access</h1>
        <p style="font-size:14px;color:var(--muted);max-width:420px;">
          My Booking Slots is available only to Candidate and Customer accounts. Your current role is <strong>${escapeHtml(user.role || 'Guest')}</strong>.
        </p>
        <a href="#/" class="btn-gold focus-ring">Return home</a>
      </section>
    `;
    return () => {};
  }

  const cardsHtml = SAMPLE_BOOKING_SLOTS.map((slot, idx) => {
    const startIdx = slot.startIndex % NATURE_CYCLE.length;
    const isConfirmed = slot.status === 'Confirmed';
    const imagesHtml = NATURE_CYCLE.map(
      (img, imgIdx) => `
        <img
          src="${escapeAttr(img.src)}"
          alt="${escapeAttr(img.scene)}"
          width="1200"
          height="800"
          loading="${idx < 2 && imgIdx === startIdx ? 'eager' : 'lazy'}"
          data-theme-key="${escapeAttr(img.key)}"
          data-active="${imgIdx === startIdx}"
          ${imgIdx === startIdx ? '' : 'aria-hidden="true"'}
          class="slot-nature-layer ${imgIdx === startIdx ? 'is-active' : ''}"
        />
      `
    ).join('');

    return `
      <li class="yv-card booking-slot-card" data-slot-id="${escapeAttr(slot.id)}" data-current-theme="${escapeAttr(NATURE_CYCLE[startIdx].key)}">
        <div class="booking-slot-media">
          ${imagesHtml}
          <div class="booking-slot-scrim" aria-hidden="true"></div>
        </div>
        <div class="booking-slot-info">
          <div class="booking-slot-top">
            <span class="booking-slot-status ${isConfirmed ? 'is-confirmed' : 'is-pending'}">${escapeHtml(slot.status)}</span>
            <span class="booking-slot-cat">${escapeHtml(slot.category)}</span>
          </div>
          <h2 class="booking-slot-course">${escapeHtml(slot.course)}</h2>
          <div class="booking-slot-schedule">
            <span class="booking-slot-date tabular-nums">${escapeHtml(slot.date)}</span>
            <span class="booking-slot-time">${escapeHtml(slot.time)}</span>
          </div>
          <a href="#/book" class="booking-slot-action focus-ring" aria-label="View or request another slot for ${escapeAttr(slot.course)}">
            <span>Book another slot</span>
            ${Icon.render('arrowRight', { size: 16, active: true })}
          </a>
        </div>
      </li>
    `;
  }).join('');

  container.innerHTML = `
    <section class="booking-slots-header">
      <h1 class="booking-slots-title">My Booking Slots</h1>
      <p class="booking-slots-sub">
        Your upcoming sample training and mentoring sessions. Dates and statuses are preview data only.
      </p>
    </section>

    <ul class="booking-slots-list" id="booking-slots-list" aria-label="My Booking Slots">
      ${cardsHtml}
    </ul>
  `;

  const cleanups = Array.from(container.querySelectorAll('.booking-slot-card')).map((cardEl, idx) =>
    startCardCycle(cardEl, SAMPLE_BOOKING_SLOTS[idx].startIndex, idx * 650)
  );

  return () => {
    cleanups.forEach((fn) => fn());
  };
}
