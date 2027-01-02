import { COMPANY } from '../../data.js';
import { isValidEmail, getUser } from '../../auth.js';
import { addBookedSlot } from '../../booking-store.js';
import { Icon } from '../icons.js';
import { escapeAttr, escapeHtml } from '../media.js';
import { showBookingIsland } from '../island-morph.js';
import { attachSpecularTracking, needsIosMotionPermission, requestMotionPermission } from '../specular.js';

function getCourseOptions() {
  const programs = COMPANY.programs.map((p) => ({
    id: p.id,
    title: p.title,
    group: 'Programs Offered',
  }));
  const yaju = COMPANY.aiSolutions.map((a) => ({
    id: a.id,
    title: a.title.replace(/^Yaju-/, 'Yaju \u2013 '),
    group: 'Yaju AI Solutions',
  }));
  const why = COMPANY.services.map((s) => ({
    id: s.id,
    title: s.title,
    group: 'Why Yajurvedh',
  }));
  return { programs, yaju, why, all: [...programs, ...yaju, ...why] };
}

function getPreselectedCourseId() {
  const hash = window.location.hash || '';
  const query = hash.includes('?') ? hash.split('?')[1] : '';
  const params = new URLSearchParams(query);
  return params.get('course') || '';
}

export function renderBookCoursePage(container) {
  const catalog = getCourseOptions();
  const initialId = getPreselectedCourseId();
  const initialMatch = catalog.all.find((c) => c.id === initialId) || catalog.programs[0];
  let selectedCourse = initialMatch;
  let selectedTime = '';

  const renderGroup = (title, items) => `
    <div class="book-picker-group">
      <div class="book-picker-label">${escapeHtml(title)}</div>
      <div class="book-picker-row">
        ${items
          .map(
            (c) => `
          <button
            type="button"
            class="book-course-pill focus-ring ${c.id === selectedCourse?.id ? 'is-selected' : ''}"
            data-course-id="${escapeAttr(c.id)}"
            aria-pressed="${c.id === selectedCourse?.id}"
          >
            ${escapeHtml(c.title)}
          </button>`
          )
          .join('')}
      </div>
    </div>
  `;

  container.innerHTML = `
    <section style="display:flex;flex-direction:column;gap:8px;">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
        <a href="#/services" class="btn-ghost btn-sm focus-ring" style="padding-left:0;">
          <span>← Back to Services</span>
        </a>
        ${
          needsIosMotionPermission()
            ? `<button type="button" id="enable-motion-btn" class="btn-outline btn-sm focus-ring">Enable motion</button>`
            : ''
        }
      </div>
      <h1 class="font-display blur-fade-text" style="font-size:clamp(24px,3.6vw,32px);font-weight:700;">Book a Course</h1>
      <p style="font-size:14px;color:var(--muted);max-width:640px;">
        Choose your program or Yaju AI solution and pick a preferred time. Booked slots appear in My Booking Slots for Candidate and Customer accounts.
      </p>
    </section>

    <article class="yv-card yv-card-pad book-course-card specular-surface" id="book-course-card">
      <div class="book-picker-section">
        <div class="section-head">
          <h2 class="section-title" style="font-size:18px;">Selected course</h2>
          <span id="book-selected-badge" class="badge-gold">${escapeHtml(selectedCourse?.title || 'Choose one')}</span>
        </div>
        ${renderGroup('Programs Offered', catalog.programs)}
        ${renderGroup('Yaju AI Solutions', catalog.yaju)}
        ${catalog.why.some((w) => w.id === initialId) ? renderGroup('Why Yajurvedh', catalog.why) : ''}
      </div>

      <form id="book-course-form" class="book-form" novalidate>
        <div class="book-form-grid">
          <label class="field">
            <span class="field-label">Full name</span>
            <span class="field-input-wrap">
              <span class="field-input-icon">${Icon.render('user', { size: 20 })}</span>
              <input id="bc-name" type="text" class="yv-input with-icon" placeholder="Aarav Mehta" autocomplete="name" required />
            </span>
          </label>

          <label class="field">
            <span class="field-label">Email</span>
            <span class="field-input-wrap">
              <span class="field-input-icon">${Icon.render('mail', { size: 20 })}</span>
              <input id="bc-email" type="email" class="yv-input with-icon" placeholder="you@company.com" autocomplete="email" required />
            </span>
          </label>

          <label class="field">
            <span class="field-label">Phone</span>
            <input id="bc-phone" type="tel" class="yv-input" placeholder="+91 98765 43210" autocomplete="tel" required />
          </label>

          <label class="field">
            <span class="field-label">Preferred date</span>
            <input id="bc-date" type="date" class="yv-input" required />
          </label>
        </div>

        <fieldset class="field" style="border:0;">
          <legend class="field-label" style="margin-bottom:6px;">Preferred time</legend>
          <div class="book-time-row" role="radiogroup" aria-label="Preferred time">
            ${['morning', 'afternoon', 'evening']
              .map(
                (slot) => `
              <button
                type="button"
                role="radio"
                aria-checked="false"
                class="book-time-pill focus-ring"
                data-time-slot="${slot}"
              >
                ${slot.charAt(0).toUpperCase() + slot.slice(1)}
              </button>`
              )
              .join('')}
          </div>
        </fieldset>

        <label class="field">
          <span class="field-label">Message <span style="color:var(--muted);font-weight:400;">(optional)</span></span>
          <textarea id="bc-message" class="yv-input book-textarea" rows="3" placeholder="Tell us your team size, goals, or questions…"></textarea>
        </label>

        <div class="book-submit-row">
          <button type="submit" id="bc-submit-btn" class="btn-gold btn-gold-lg focus-ring" disabled>
            <span>Confirm booking</span>
            ${Icon.render('arrowRight', { size: 18 })}
          </button>
          <p style="font-size:12px;color:var(--muted);text-align:center;">
            Saved locally on this device under My Booking Slots.
          </p>
        </div>
      </form>
    </article>
  `;

  const nameIn = container.querySelector('#bc-name');
  const emailIn = container.querySelector('#bc-email');
  const phoneIn = container.querySelector('#bc-phone');
  const dateIn = container.querySelector('#bc-date');
  const submitBtn = container.querySelector('#bc-submit-btn');
  const badge = container.querySelector('#book-selected-badge');

  const syncValid = () => {
    const valid =
      Boolean(selectedCourse) &&
      nameIn.value.trim().length > 0 &&
      isValidEmail(emailIn.value) &&
      phoneIn.value.trim().length >= 7 &&
      Boolean(dateIn.value) &&
      Boolean(selectedTime);
    submitBtn.disabled = !valid;
  };

  container.querySelectorAll('[data-course-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-course-id');
      selectedCourse = catalog.all.find((c) => c.id === id) || selectedCourse;
      container.querySelectorAll('[data-course-id]').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-selected', active);
        b.setAttribute('aria-pressed', String(active));
      });
      if (badge && selectedCourse) badge.textContent = selectedCourse.title;
      syncValid();
    });
  });

  container.querySelectorAll('[data-time-slot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedTime = btn.getAttribute('data-time-slot');
      container.querySelectorAll('[data-time-slot]').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-selected', active);
        b.setAttribute('aria-checked', String(active));
      });
      syncValid();
    });
  });

  [nameIn, emailIn, phoneIn, dateIn].forEach((el) => el.addEventListener('input', syncValid));

  container.querySelector('#book-course-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (submitBtn.disabled) return;
    const user = getUser();
    const courseTitle = selectedCourse?.title || 'Yajurvedh Course';
    addBookedSlot({
      courseId: selectedCourse?.id || '',
      course: courseTitle,
      category: selectedCourse?.group || 'Programs Offered',
      date: dateIn.value,
      time: selectedTime,
      status: 'Confirmed',
      userEmail: user.email || '',
    });
    showBookingIsland({
      course: courseTitle,
      date: dateIn.value,
      time: selectedTime,
    });
  });

  const motionBtn = container.querySelector('#enable-motion-btn');
  motionBtn?.addEventListener('click', async () => {
    const res = await requestMotionPermission();
    motionBtn.textContent = res === 'granted' ? 'Motion enabled' : 'Motion unavailable';
    motionBtn.disabled = true;
  });

  const detachSpecular = attachSpecularTracking(container.querySelector('#book-course-card'));

  return () => {
    detachSpecular();
  };
}
