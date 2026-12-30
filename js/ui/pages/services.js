import { COMPANY } from '../../data.js';
import { Icon } from '../icons.js';
import { renderUnifiedCard } from '../cards.js';
import { bindMediaHandlers } from '../media.js';
import { attachVelocityTilt, staggerEntrance } from '../../motion/index.js';

export function renderServicesPage(container) {
  const programCards = COMPANY.programs
    .map((prg, idx) =>
      renderUnifiedCard({
        id: prg.id,
        imageId: prg.imageId,
        title: prg.title,
        tag: prg.tag,
        icon: prg.icon,
        alt: prg.alt,
        bullets: prg.bullets,
        eager: idx < 2,
        kind: 'program',
        actionHtml: `<a href="#/dashboard" class="focus-ring" style="display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:600;color:var(--gold-text);"><span>View in dashboard</span>${Icon.render('arrowRight', { size: 16, active: true })}</a>`,
      })
    )
    .join('');

  const yajuCards = COMPANY.aiSolutions
    .map((sol) =>
      renderUnifiedCard({
        id: sol.id,
        photo: sol.photo,
        alt: sol.alt,
        title: sol.title,
        tag: sol.tag,
        icon: sol.icon,
        summary: sol.summary,
        kind: 'yaju-ai',
        actionHtml: `<a href="#/dashboard" class="focus-ring" style="display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:600;color:var(--gold-text);"><span>Request</span>${Icon.render('arrowRight', { size: 16, active: true })}</a>`,
      })
    )
    .join('');

  container.innerHTML = `
    <section style="display:flex;flex-direction:column;gap:12px;">
      <span class="badge-outline-gold" style="align-self:flex-start;">Programs Offered · AI Enterprise Solutions</span>
      <h1 class="font-display blur-fade-text" style="font-size:clamp(24px,3.6vw,32px);font-weight:700;">Services &amp; Programs</h1>
      <p style="font-size:14px;color:var(--muted);max-width:680px;">
        Explore all 8 Programs Offered and the 8-solution Yaju AI Enterprise Series built by Yajurvedh.
      </p>
      <div class="pill-row" role="group" aria-label="Card state preview">
        <button type="button" class="state-pill is-active focus-ring" data-card-state="default">Default</button>
        <button type="button" class="state-pill focus-ring" data-card-state="loading">Loading</button>
        <button type="button" class="state-pill focus-ring" data-card-state="fallback">Image missing</button>
      </div>
    </section>

    <!-- Programs Offered (8 cards) -->
    <section aria-label="Programs Offered" style="display:flex;flex-direction:column;gap:16px;">
      <div class="section-head">
        <h2 class="section-title">Programs Offered</h2>
        <span class="badge-gold tabular-nums">${COMPANY.programs.length} programs</span>
      </div>
      <div class="cards-grid-2" id="services-programs-grid">
        ${programCards}
      </div>
    </section>

    <!-- AI Enterprise Solutions — Yaju series (8 cards) -->
    <section aria-label="AI Enterprise Solutions" style="display:flex;flex-direction:column;gap:16px;">
      <div class="section-head">
        <div>
          <h2 class="section-title">AI Enterprise Solutions (Yaju series)</h2>
          <p style="font-size:14px;color:var(--muted);margin-top:2px;">Data, knowledge, Microsoft Fabric, and AI compliance platforms.</p>
        </div>
        <span class="badge-gold tabular-nums">${COMPANY.aiSolutions.length} solutions</span>
      </div>
      <div class="cards-grid-auto" id="services-yaju-grid">
        ${yajuCards}
      </div>
    </section>
  `;

  bindMediaHandlers(container);
  staggerEntrance(container.querySelectorAll('.media-card'), 40);
  const detachTilt = attachVelocityTilt(container.querySelectorAll('.tilt-card'));

  const pills = container.querySelectorAll('[data-card-state]');
  const cards = container.querySelectorAll('#services-programs-grid .media-card');
  pills.forEach((pill) => {
    pill.addEventListener('click', () => {
      const mode = pill.getAttribute('data-card-state');
      pills.forEach((p) => p.classList.toggle('is-active', p === pill));
      cards.forEach((card) => {
        const skel = card.querySelector('.card-skeleton');
        const img = card.querySelector('.media-img');
        const fb = card.querySelector('.media-fallback');
        if (skel) skel.hidden = mode !== 'loading';
        if (fb) fb.hidden = mode !== 'fallback';
        if (img) img.hidden = mode !== 'default';
      });
    });
  });

  return () => detachTilt();
}
