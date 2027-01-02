import { animate as motionAnimate, spring as motionSpring } from 'motion';
import { getUser } from '../../auth.js';
import { getBookedSlots } from '../../booking-store.js';
import { isReducedMotion } from '../../settings.js';
import { Icon } from '../icons.js';
import { escapeHtml, escapeAttr } from '../media.js';

const RECEDE_SPRING = { type: motionSpring, stiffness: 380, damping: 32 };

// Fixed nature photo assigned one per card in order: forest -> mountain -> river -> repeat
// Local WebP assets fetched from Unsplash API into images/nature/ (credits in credits.json)
const NATURE_PHOTOS = [
  { key: 'forest', src: './images/nature/forest.webp', alt: 'Forest trees in morning sun rays' },
  { key: 'mountain', src: './images/nature/mountain.webp', alt: 'Snow-capped mountain peaks and valley' },
  { key: 'river', src: './images/nature/river.webp', alt: 'Calm river winding between trees' },
];

function formatTimeLabel(timeVal) {
  const map = {
    morning: 'Morning',
    afternoon: 'Afternoon',
    evening: 'Evening',
  };
  const key = String(timeVal || '').trim().toLowerCase();
  return map[key] || (timeVal ? String(timeVal) : 'Flexible');
}

function formatDateLabel(dateStr) {
  if (!dateStr) return 'Date TBD';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Stacked recede effect matching the detail view:
 *   - As the user scrolls past a sticky card, it scales down toward 0.94,
 *     shifts upward toward -16px, and dims by up to 40% (opacity 0.60).
 *   - Uses stiffness 380 / damping 32 spring on mount so cards settle like a pile.
 *   - Under prefers-reduced-motion: plain vertical list with no stickiness or recede.
 */
function attachStackedRecede(listEl) {
  if (!listEl || isReducedMotion()) return () => {};
  const items = Array.from(listEl.querySelectorAll('.booking-stack-item'));
  if (!items.length) return () => {};

  // Subtle spring entrance matching detail-view stacked recede (stiffness 380, damping 32)
  items.forEach((item, idx) => {
    const card = item.querySelector('.booking-slot-card');
    if (!card) return;
    if (idx > 0 && idx < 4) {
      const initScale = Math.max(0.92, 1 - idx * 0.025);
      const initY = idx * 8;
      motionAnimate(
        card,
        {
          transform: [`translateY(${initY}px) scale(${initScale.toFixed(3)})`, 'translateY(0px) scale(1)'],
          opacity: [Math.max(0.7, 1 - idx * 0.1), 1],
        },
        RECEDE_SPRING
      );
    }
  });

  if (items.length < 2) return () => {};

  let rafId = null;

  const update = () => {
    rafId = null;
    if (isReducedMotion()) {
      items.forEach((item) => {
        const card = item.querySelector('.booking-slot-card');
        if (card) {
          card.style.transform = '';
          card.style.opacity = '';
        }
      });
      return;
    }

    for (let i = 0; i < items.length; i++) {
      const cur = items[i];
      const next = items[i + 1];
      const card = cur.querySelector('.booking-slot-card');
      if (!card) continue;

      if (!next) {
        card.style.transform = 'translateY(0px) scale(1)';
        card.style.opacity = '1';
        continue;
      }

      const curRect = cur.getBoundingClientRect();
      const nextRect = next.getBoundingClientRect();
      const height = Math.max(1, curRect.height);

      // As the next card moves up over this card, recede scale 1 -> 0.94, y 0 -> -16px, opacity 1 -> 0.60
      const overlap = Math.max(0, Math.min(height, curRect.bottom - nextRect.top));
      const progress = overlap / height;
      const scale = 1 - progress * 0.06;
      const y = -progress * 16;
      const opacity = 1 - progress * 0.4;

      card.style.transform = `translateY(${y.toFixed(1)}px) scale(${scale.toFixed(4)})`;
      card.style.opacity = opacity.toFixed(3);
    }
  };

  const onScroll = () => {
    if (rafId !== null) return;
    rafId = requestAnimationFrame(update);
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  requestAnimationFrame(update);

  return () => {
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onScroll);
    if (rafId !== null) cancelAnimationFrame(rafId);
    items.forEach((item) => {
      const card = item.querySelector('.booking-slot-card');
      if (card) {
        card.style.transform = '';
        card.style.opacity = '';
      }
    });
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

  // Real saved bookings only (newest first), no sample or unbooked slots
  const bookings = getBookedSlots(user.email || '');

  if (bookings.length === 0) {
    container.innerHTML = `
      <section class="booking-slots-header booking-slots-constrained">
        <h1 class="booking-slots-title">My Booking Slots</h1>
        <p class="booking-slots-sub">
          Your confirmed and pending bookings from the Book a Course flow appear here.
        </p>
      </section>

      <section class="yv-card booking-slots-empty booking-slots-constrained" id="booking-slots-empty">
        <div class="admin-restricted-icon">${Icon.render('clipboard', { size: 26, active: true })}</div>
        <h2 class="font-display" style="font-size:20px;font-weight:600;">No booked slots yet</h2>
        <p style="font-size:14px;color:var(--muted);max-width:360px;">
          Book a program or Yaju AI solution and it will appear at the top of your stack.
        </p>
        <a href="#/book" class="btn-gold focus-ring" id="empty-book-cta" style="min-height:44px;">
          <span>Book a course</span>
          ${Icon.render('arrowRight', { size: 16 })}
        </a>
      </section>
    `;
    return () => {};
  }

  const cardsHtml = bookings
    .map((slot, idx) => {
      const photo = NATURE_PHOTOS[idx % NATURE_PHOTOS.length];
      const isConfirmed = slot.status !== 'Pending';
      return `
        <li class="booking-stack-item" style="--stack-index:${idx};" data-slot-id="${escapeAttr(slot.id)}">
          <article class="yv-card booking-slot-card" data-photo-key="${escapeAttr(photo.key)}">
            <div class="booking-slot-media">
              <img
                src="${escapeAttr(photo.src)}"
                alt="${escapeAttr(photo.alt)}"
                width="1200"
                height="800"
                loading="${idx < 2 ? 'eager' : 'lazy'}"
                class="booking-slot-fixed-img"
              />
              <div class="booking-slot-scrim" aria-hidden="true"></div>
            </div>
            <div class="booking-slot-info">
              <div class="booking-slot-top">
                <span class="booking-slot-status ${isConfirmed ? 'is-confirmed' : 'is-pending'}">${escapeHtml(isConfirmed ? 'Confirmed' : 'Pending')}</span>
                <span class="booking-slot-cat">${escapeHtml(slot.category || 'Programs Offered')}</span>
              </div>
              <h2 class="booking-slot-course">${escapeHtml(slot.course)}</h2>
              <div class="booking-slot-schedule">
                <span class="booking-slot-date tabular-nums">${escapeHtml(formatDateLabel(slot.date))}</span>
                <span class="booking-slot-time">${escapeHtml(formatTimeLabel(slot.time))}</span>
              </div>
              <a href="#/book" class="booking-slot-action focus-ring" aria-label="Book another course slot">
                <span>Book another course</span>
                ${Icon.render('arrowRight', { size: 16, active: true })}
              </a>
            </div>
          </article>
        </li>
      `;
    })
    .join('');

  container.innerHTML = `
    <section class="booking-slots-header booking-slots-constrained">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
        <h1 class="booking-slots-title">My Booking Slots</h1>
        <span class="badge-gold tabular-nums">${bookings.length} booked</span>
      </div>
      <p class="booking-slots-sub">
        Your saved bookings appear newest first. Scroll to move through the stack.
      </p>
    </section>

    <ul class="booking-slots-list booking-recede-stack booking-slots-constrained" id="booking-slots-list" aria-label="My Booking Slots">
      ${cardsHtml}
    </ul>
  `;

  return attachStackedRecede(container.querySelector('#booking-slots-list'));
}
