import { COMPANY } from '../../data.js';
import { Icon } from '../icons.js';
import { renderUnifiedCard } from '../cards.js';
import { bindMediaHandlers, escapeAttr } from '../media.js';
import { openServiceDetail, closeActiveServiceDetail } from '../service-detail.js';
import { attachVelocityTilt, staggerEntrance } from '../../motion/index.js';

function formatYajuTitle(title) {
  return String(title || '').replace(/^Yaju-/, 'Yaju \u2013 ');
}

function renderViewDetailsBtn(id, title) {
  return `
    <button
      type="button"
      class="btn-view-details focus-ring"
      data-open-detail="${escapeAttr(id)}"
      aria-label="View details for ${escapeAttr(title)}"
    >
      <span>View details</span>
      ${Icon.render('arrowRight', { size: 16 })}
    </button>
  `;
}

export function renderServicesPage(container) {
  const catalogById = new Map();

  const programCards = COMPANY.programs
    .map((prg, idx) => {
      const detailItem = {
        id: prg.id,
        title: prg.title,
        category: 'Programs Offered',
        imageId: prg.imageId,
        alt: prg.alt,
        bullets: prg.bullets,
        icon: prg.icon,
      };
      catalogById.set(prg.id, detailItem);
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
        actionHtml: renderViewDetailsBtn(prg.id, prg.title),
      });
    })
    .join('');

  const whyCards = COMPANY.services
    .map((svc) => {
      const detailItem = {
        id: svc.id,
        title: svc.title,
        category: 'Why Yajurvedh',
        photo: svc.photo,
        alt: svc.alt,
        bullets: svc.bullets,
        icon: svc.icon,
      };
      catalogById.set(svc.id, detailItem);
      return renderUnifiedCard({
        id: svc.id,
        photo: svc.photo,
        alt: svc.alt,
        title: svc.title,
        tag: svc.tag,
        icon: svc.icon,
        bullets: svc.bullets,
        kind: 'service',
        actionHtml: renderViewDetailsBtn(svc.id, svc.title),
      });
    })
    .join('');

  const yajuCards = COMPANY.aiSolutions
    .map((sol) => {
      const displayTitle = formatYajuTitle(sol.title);
      const detailItem = {
        id: sol.id,
        title: displayTitle,
        category: 'AI Enables Enterprise Solutions',
        photo: sol.photo,
        alt: sol.alt,
        summary: sol.summary,
        icon: sol.icon,
      };
      catalogById.set(sol.id, detailItem);
      return renderUnifiedCard({
        id: sol.id,
        photo: sol.photo,
        alt: sol.alt,
        title: displayTitle,
        tag: sol.tag,
        icon: sol.icon,
        summary: sol.summary,
        kind: 'yaju-ai',
        actionHtml: renderViewDetailsBtn(sol.id, displayTitle),
      });
    })
    .join('');

  container.innerHTML = `
    <section style="display:flex;flex-direction:column;gap:12px;">
      <span class="badge-outline-gold" style="align-self:flex-start;">Programs · Why Yajurvedh · AI Solutions</span>
      <h1 class="font-display blur-fade-text" style="font-size:clamp(24px,3.6vw,32px);font-weight:700;">Services &amp; Programs</h1>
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

  container.querySelectorAll('[data-open-detail]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-open-detail');
      const item = catalogById.get(id);
      if (!item) return;
      const cardEl = btn.closest('.media-card');
      openServiceDetail(item, btn, { cardEl });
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
    closeActiveServiceDetail();
  };
}
