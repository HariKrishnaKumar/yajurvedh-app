import { COMPANY } from '../../data.js';
import { buildCallUrl, buildWhatsAppUrl } from '../../booking-store.js';
import { Icon } from '../icons.js';
import { renderUnifiedCard } from '../cards.js';
import { bindMediaHandlers, escapeAttr } from '../media.js';
import { openServiceDetail, closeActiveServiceDetail } from '../service-detail.js';
import { attachMomentumAndRubberBand } from '../scroll-physics.js';
import { attachVelocityTilt, staggerEntrance } from '../../motion/index.js';

function formatYajuTitle(title) {
  return String(title || '').replace(/^Yaju-/, 'Yaju \u2013 ');
}

function renderCardActions(id, title) {
  const callUrl = buildCallUrl();
  const waUrl = buildWhatsAppUrl(title);
  return `
    <div class="service-card-actions">
      <a href="${escapeAttr(callUrl)}" class="service-mini-pill focus-ring" aria-label="Call about ${escapeAttr(title)}">Call</a>
      <a href="${escapeAttr(waUrl)}" target="_blank" rel="noopener noreferrer" class="service-mini-pill focus-ring" aria-label="WhatsApp about ${escapeAttr(title)}">WhatsApp</a>
      <button
        type="button"
        class="service-mini-pill focus-ring"
        data-open-detail="${escapeAttr(id)}"
        aria-label="View details for ${escapeAttr(title)}"
      >Details</button>
      <a
        href="#/book?course=${escapeAttr(id)}"
        class="btn-gold btn-sm service-book-pill focus-ring"
        data-book-course="${escapeAttr(id)}"
        aria-label="Book ${escapeAttr(title)}"
      >
        <span>Book</span>
        ${Icon.render('arrowRight', { size: 14 })}
      </a>
    </div>
  `;
}

export function renderServicesPage(container) {
  const catalogById = new Map();

  const programCards = COMPANY.programs
    .map((prg, idx) => {
      catalogById.set(prg.id, {
        id: prg.id,
        title: prg.title,
        category: 'Programs Offered',
        imageId: prg.imageId,
        alt: prg.alt,
        bullets: prg.bullets,
        icon: prg.icon,
      });
      return renderUnifiedCard({
        id: prg.id,
        imageId: prg.imageId,
        title: prg.title,
        tag: prg.tag,
        icon: prg.icon,
        alt: prg.alt,
        bullets: prg.bullets,
        eager: idx < 3,
        kind: 'program',
        actionHtml: renderCardActions(prg.id, prg.title),
      });
    })
    .join('');

  const whyCards = COMPANY.services
    .map((svc) => {
      catalogById.set(svc.id, {
        id: svc.id,
        title: svc.title,
        category: 'Why Yajurvedh',
        photo: svc.photo,
        alt: svc.alt,
        bullets: svc.bullets,
        icon: svc.icon,
      });
      return renderUnifiedCard({
        id: svc.id,
        photo: svc.photo,
        alt: svc.alt,
        title: svc.title,
        tag: svc.tag,
        icon: svc.icon,
        bullets: svc.bullets,
        kind: 'service',
        actionHtml: renderCardActions(svc.id, svc.title),
      });
    })
    .join('');

  const yajuCards = COMPANY.aiSolutions
    .map((sol) => {
      const displayTitle = formatYajuTitle(sol.title);
      catalogById.set(sol.id, {
        id: sol.id,
        title: displayTitle,
        category: 'AI Enables Enterprise Solutions',
        photo: sol.photo,
        alt: sol.alt,
        summary: sol.summary,
        icon: sol.icon,
      });
      return renderUnifiedCard({
        id: sol.id,
        photo: sol.photo,
        alt: sol.alt,
        title: displayTitle,
        tag: sol.tag,
        icon: sol.icon,
        summary: sol.summary,
        kind: 'yaju-ai',
        actionHtml: renderCardActions(sol.id, displayTitle),
      });
    })
    .join('');

  container.innerHTML = `
    <section style="display:flex;flex-direction:column;gap:12px;">
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;">
        <div style="display:flex;flex-direction:column;gap:10px;">
          <span class="badge-outline-gold" style="align-self:flex-start;">Programs · Why Yajurvedh · AI Solutions</span>
          <h1 class="font-display blur-fade-text" style="font-size:clamp(24px,3.6vw,32px);font-weight:700;">Services &amp; Programs</h1>
        </div>
        <a href="#/book" class="btn-gold focus-ring" id="services-book-cta">
          <span>Book a Course</span>
          ${Icon.render('arrowRight', { size: 16 })}
        </a>
      </div>
      <p style="font-size:14px;color:var(--muted);max-width:720px;">
        Explore every program, talent offering, and enterprise AI solution from Yajurvedh in one place.
      </p>
      <div class="pill-row" role="group" aria-label="Card state preview">
        <button type="button" class="state-pill is-active focus-ring" data-card-state="default">Default</button>
        <button type="button" class="state-pill focus-ring" data-card-state="loading">Loading</button>
        <button type="button" class="state-pill focus-ring" data-card-state="fallback">Image missing</button>
      </div>
    </section>

    <!-- 1. Programs Offered (8 cards) -->
    <section id="services-programs-section" aria-labelledby="heading-programs" style="display:flex;flex-direction:column;gap:16px;">
      <div class="section-head">
        <div>
          <h2 id="heading-programs" class="section-title">Programs Offered</h2>
          <p class="section-intro">Structured upskilling, assessment, and leadership readiness cohorts built for real-world careers.</p>
        </div>
        <span class="badge-gold tabular-nums">${COMPANY.programs.length} programs</span>
      </div>
      <div class="services-grid-3" id="services-programs-grid">
        ${programCards}
      </div>
    </section>

    <!-- 2. Why Yajurvedh (8 cards) -->
    <section id="services-why-section" aria-labelledby="heading-why" style="display:flex;flex-direction:column;gap:16px;">
      <div class="section-head">
        <div>
          <h2 id="heading-why" class="section-title">Why Yajurvedh</h2>
          <p class="section-intro">Direct industry access, practical exposure, and campus-to-corporate ecosystems that build confident talent.</p>
        </div>
        <span class="badge-gold tabular-nums">${COMPANY.services.length} offerings</span>
      </div>
      <div class="services-grid-3" id="services-why-grid">
        ${whyCards}
      </div>
    </section>

    <!-- 3. AI Enables Enterprise Solutions (8 cards) -->
    <section id="services-yaju-section" aria-labelledby="heading-yaju" style="display:flex;flex-direction:column;gap:16px;">
      <div class="section-head">
        <div>
          <h2 id="heading-yaju" class="section-title">AI Enables Enterprise Solutions</h2>
          <p class="section-intro">Our Yaju suite accelerates data transformation, Microsoft Fabric migrations, edge intelligence, and AI governance.</p>
        </div>
        <span class="badge-gold tabular-nums">${COMPANY.aiSolutions.length} solutions</span>
      </div>
      <div class="services-grid-3" id="services-yaju-grid">
        ${yajuCards}
      </div>
    </section>
  `;

  bindMediaHandlers(container);
  staggerEntrance(container.querySelectorAll('.media-card'), 25);
  const detachTilt = attachVelocityTilt(container.querySelectorAll('.tilt-card'));
  const detachPhysics = attachMomentumAndRubberBand(container, '.media-card');

  container.querySelectorAll('[data-open-detail]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.getAttribute('data-open-detail');
      const item = catalogById.get(id);
      if (!item) return;
      const cardEl = btn.closest('.media-card');
      openServiceDetail(item, btn, { cardEl });
    });
  });

  // Make every card on Services (Programs Offered, Why Yajurvedh, Yaju AI) open the same detail view on tap or Enter/Space.
  // Interactive buttons/links (Call, WhatsApp, Book, Details) keep their own actions.
  container.querySelectorAll('.media-card[data-card-id]').forEach((cardEl) => {
    const id = cardEl.getAttribute('data-card-id');
    const item = catalogById.get(id);
    if (!item) return;

    cardEl.classList.add('is-clickable-card', 'focus-ring');
    cardEl.setAttribute('tabindex', '0');
    cardEl.setAttribute('role', 'button');
    cardEl.setAttribute('aria-label', `View details for ${item.title}`);

    cardEl.addEventListener('click', (e) => {
      if (e.target.closest('a, button, input, select, textarea, [data-no-card-open]')) return;
      openServiceDetail(item, cardEl, { cardEl });
    });

    cardEl.addEventListener('keydown', (e) => {
      if (e.target !== cardEl) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openServiceDetail(item, cardEl, { cardEl });
      }
    });
  });

  const pills = container.querySelectorAll('[data-card-state]');
  const allCards = container.querySelectorAll('.media-card');
  pills.forEach((pill) => {
    pill.addEventListener('click', () => {
      const mode = pill.getAttribute('data-card-state');
      pills.forEach((p) => p.classList.toggle('is-active', p === pill));
      allCards.forEach((card) => {
        const skel = card.querySelector('.card-skeleton');
        const img = card.querySelector('.media-img');
        const fb = card.querySelector('.media-fallback');
        if (skel) skel.hidden = mode !== 'loading';
        if (fb) fb.hidden = mode !== 'fallback';
        if (img) img.hidden = mode !== 'default';
      });
    });
  });

  return () => {
    detachTilt();
    detachPhysics();
    closeActiveServiceDetail();
  };
}
