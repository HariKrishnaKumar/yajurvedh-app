import { COMPANY, HOME_STATS } from '../../data.js';
import { isReducedMotion } from '../../settings.js';
import { Icon } from '../icons.js';
import { renderUnifiedCard } from '../cards.js';
import { bindMediaHandlers, escapeHtml } from '../media.js';
import { openServiceDetail, closeActiveServiceDetail } from '../service-detail.js';
import { attachHorizontalRubberBand, attachMomentumAndRubberBand } from '../scroll-physics.js';
import {
  attachMagneticButtons,
  attachHeroPerspective,
  mountHeroParticles,
  attachVelocityTilt,
  staggerEntrance,
} from '../../motion/index.js';

// Partner carousel rows (exact requested order).
// 21 logos use losslessly trimmed alpha-transparent copies in `images/partners-transparent/`
// (originals in `images/` left unchanged). Aditya Birla Group keeps its official solid sunburst mark.
const PARTNERS_ROW_1 = [
  { name: 'BGS', file: 'partners-transparent/bgs-logo.webp' },
  { name: 'Arkance', file: 'partners-transparent/arkance.webp' },
  { name: 'Fund a Child India', file: 'partners-transparent/fund_a_child_india.webp' },
  { name: 'Zyoin', file: 'partners-transparent/zyoin.webp' },
  { name: 'VTU', file: 'partners-transparent/VTU-logo.webp' },
  { name: 'PhonePe', file: 'partners-transparent/phonepay.svg.webp' },
  { name: 'ANZ', file: 'partners-transparent/anz.webp' },
  { name: 'Maruti Suzuki', file: 'partners-transparent/Maruti-suzuki_logo_v1.svg.webp' },
  { name: 'Capricot', file: 'partners-transparent/capricot.webp' },
  { name: 'Kotak Life', file: 'partners-transparent/kotak_life.webp' },
  { name: 'SPAN', file: 'partners-transparent/span.webp' },
  { name: 'RP Tech NVIDIA', file: 'partners-transparent/RP-tech-Nvidia_Logo.webp' },
];

const PARTNERS_ROW_2 = [
  { name: 'CHRIST', file: 'partners-transparent/christ.webp' },
  { name: 'Aditya Birla Group', file: 'Aditya_Birla_Group_logo.webp' },
  { name: 'Red Hat', file: 'partners-transparent/redhat.webp' },
  { name: 'Toyota', file: 'partners-transparent/Toyota.webp' },
  { name: 'Airtel', file: 'partners-transparent/airtel.webp' },
  { name: 'AMD', file: 'partners-transparent/amd.webp' },
  { name: 'ICICI Bank', file: 'partners-transparent/icici bank.webp' },
  { name: 'Nayara', file: 'partners-transparent/nayara.webp' },
  { name: 'SAIL', file: 'partners-transparent/sail.webp' },
  { name: 'Samsung', file: 'partners-transparent/samsung.webp' },
];

function renderPartnerCard(partner, isDuplicate = false) {
  const src = encodeURI(`./images/${partner.file}`);
  return `
    <div class="partner-card" ${isDuplicate ? 'aria-hidden="true"' : ''} title="${escapeHtml(partner.name)}">
      <img
        src="${src}"
        alt="${isDuplicate ? '' : escapeHtml(partner.name)}"
        loading="lazy"
        class="partner-logo-img"
      />
    </div>
  `;
}

function attachStickyStackScale(stackEl) {
  if (!stackEl || isReducedMotion()) return () => {};
  const wrappers = Array.from(stackEl.querySelectorAll('.why-stack-item'));
  if (wrappers.length < 2) return () => {};

  let rafId = null;

  const update = () => {
    rafId = null;
    if (isReducedMotion()) {
      wrappers.forEach((w) => {
        const card = w.querySelector('.media-card');
        if (card) card.style.transform = '';
      });
      return;
    }

    for (let i = 0; i < wrappers.length - 1; i++) {
      const cur = wrappers[i];
      const next = wrappers[i + 1];
      const card = cur.querySelector('.media-card');
      if (!card) continue;

      const curRect = cur.getBoundingClientRect();
      const nextRect = next.getBoundingClientRect();
      const height = Math.max(1, curRect.height);

      // As `next` moves up over `cur`, scale `cur` smoothly from 1 -> 0.96 over cur's height
      const overlap = Math.max(0, Math.min(height, curRect.bottom - nextRect.top));
      const progress = overlap / height;
      const scale = 1 - progress * 0.04;
      card.style.transform = `scale(${scale.toFixed(4)})`;
    }
  };

  const onScroll = () => {
    if (rafId !== null) return;
    rafId = requestAnimationFrame(update);
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();

  return () => {
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onScroll);
    if (rafId !== null) cancelAnimationFrame(rafId);
    wrappers.forEach((w) => {
      const card = w.querySelector('.media-card');
      if (card) card.style.transform = '';
    });
  };
}

function attachPartnerTouchPause(sectionEl) {
  if (!sectionEl) return () => {};
  const tracks = Array.from(sectionEl.querySelectorAll('.partners-track'));
  if (!tracks.length) return () => {};

  const pause = () => tracks.forEach((t) => t.classList.add('is-paused'));
  const resume = () => tracks.forEach((t) => t.classList.remove('is-paused'));

  sectionEl.addEventListener('touchstart', pause, { passive: true });
  sectionEl.addEventListener('touchend', resume, { passive: true });
  sectionEl.addEventListener('touchcancel', resume, { passive: true });

  return () => {
    sectionEl.removeEventListener('touchstart', pause);
    sectionEl.removeEventListener('touchend', resume);
    sectionEl.removeEventListener('touchcancel', resume);
  };
}

export function renderHomePage(container) {
  const showVideo = !isReducedMotion();

  const statsHtml = HOME_STATS.map(
    (s) => `
      <article class="yv-card stat-tile">
        <span class="stat-val tabular-nums">${escapeHtml(s.value)}</span>
        <span class="stat-label">${escapeHtml(s.label)}</span>
      </article>`
  ).join('');

  const edgeHtml = COMPANY.edge
    .map(
      (pillar) => `
      <article class="yv-card yv-card-pad tilt-card" style="display:flex;flex-direction:column;gap:14px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
          <h3 class="font-display" style="font-size:18px;font-weight:700;">${escapeHtml(pillar.title)}</h3>
          <span class="card-icon-badge">${Icon.render(pillar.icon, { size: 22, active: true })}</span>
        </div>
        <ul class="bullet-list">
          ${pillar.items
            .map(
              (item) => `<li class="bullet-item"><span class="bullet-dot" aria-hidden="true"></span><span>${escapeHtml(item)}</span></li>`
            )
            .join('')}
        </ul>
      </article>`
    )
    .join('');

  // Sticky Stack for "Why Yajurvedh" (8 cards, position: sticky; top: calc(96px + index * 12px))
  const whyStackHtml = COMPANY.services
    .map(
      (item, index) => `
      <div class="why-stack-item" style="--stack-index:${index};">
        ${renderUnifiedCard({
          id: item.id,
          photo: item.photo,
          alt: item.alt,
          title: item.title,
          tag: item.tag,
          icon: item.icon,
          bullets: item.bullets,
          kind: 'why-yajurvedh',
          tilt: false,
          actionHtml: `<a href="#/services" class="focus-ring" style="display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:600;color:var(--gold-text);"><span>Explore</span>${Icon.render('arrowRight', { size: 16, active: true })}</a>`,
        })}
      </div>`
    )
    .join('');

  const row1Html =
    PARTNERS_ROW_1.map((p) => renderPartnerCard(p, false)).join('') +
    PARTNERS_ROW_1.map((p) => renderPartnerCard(p, true)).join('');

  const row2Html =
    PARTNERS_ROW_2.map((p) => renderPartnerCard(p, false)).join('') +
    PARTNERS_ROW_2.map((p) => renderPartnerCard(p, true)).join('');

  container.innerHTML = `
    <!-- Hero Card (3D perspective + Two.js particles + optional Manim video) -->
    <section aria-label="Introduction" class="hero-stage">
      <article class="yv-card hero-card magic-shimmer-card" id="hero-card">
        ${
          showVideo
            ? `<video class="hero-video-bg" src="./assets/video/intro.mp4" autoplay muted loop playsinline aria-hidden="true" onerror="this.remove()"></video>`
            : ''
        }
        <div class="hero-particles-layer" id="hero-particles" aria-hidden="true"></div>

        <div class="hero-content">
          <div class="tablet-hero-logo-wrap" style="display:none;">
            <img src="./images/logo-large.png" alt="Yajurvedh logo" class="yv-logo yv-logo-hero-tablet" width="96" height="96" />
          </div>
          <span class="badge-outline-gold" style="align-self:flex-start;">${escapeHtml(COMPANY.tagline)}</span>
          <h1 class="hero-title blur-fade-text">${escapeHtml(COMPANY.heroHeadline)}</h1>
          <p class="hero-sub">${escapeHtml(COMPANY.about)}</p>
          <p style="font-size:13px;color:var(--gold-text);font-weight:600;letter-spacing:0.04em;">${escapeHtml(COMPANY.approach)}</p>
          <div class="hero-cta-row">
            <a href="#/services" class="btn-gold magnetic-btn focus-ring">
              <span>Explore services</span>
              ${Icon.render('arrowRight', { size: 18 })}
            </a>
            <a href="#/sign-up" class="btn-ghost focus-ring">Create account</a>
          </div>
        </div>

        <div class="hero-side-panel">
          <div class="hero-glow" style="top:50%;left:50%;transform:translate(-50%,-50%);" aria-hidden="true"></div>
          <span class="yv-wordmark" style="position:relative;z-index:1;">${escapeHtml(COMPANY.name.toUpperCase())}</span>
          <p style="font-size:14px;color:var(--text);line-height:1.5;position:relative;z-index:1;">${escapeHtml(COMPANY.coreLine)}</p>
          <div style="display:flex;align-items:center;gap:8px;font-size:12px;color:var(--gold-text);font-weight:600;position:relative;z-index:1;">
            ${Icon.render('shield', { size: 18, active: true })}
            <span>${escapeHtml(COMPANY.approach)}</span>
          </div>
        </div>
      </article>
    </section>

    <!-- Key Counts -->
    <section aria-label="Platform highlights" class="stat-row-4">
      ${statsHtml}
    </section>

    <!-- Our Partners Carousel (two rows scrolling in opposite directions) -->
    <section id="our-partners-section" aria-labelledby="our-partners-heading" class="partners-section">
      <div class="section-head">
        <div>
          <h2 id="our-partners-heading" class="partners-heading">Our Partners</h2>
          <p style="font-size:14px;color:var(--muted);margin-top:2px;">Trusted by organisations across India</p>
        </div>
      </div>
      <div class="partners-marquee" aria-label="Partner organisations">
        <div class="partners-viewport">
          <div class="partners-track partners-track-ltr">
            ${row1Html}
          </div>
        </div>
        <div class="partners-viewport">
          <div class="partners-track partners-track-rtl">
            ${row2Html}
          </div>
        </div>
      </div>
    </section>

    <!-- Three Edge Pillars -->
    <section aria-label="Yajurvedh Edge" style="display:flex;flex-direction:column;gap:16px;">
      <div class="section-head">
        <div>
          <h2 class="section-title">The Yajurvedh Edge</h2>
          <p style="font-size:14px;color:var(--muted);margin-top:2px;">Three core pillars behind every client mandate.</p>
        </div>
      </div>
      <div class="edge-grid">
        ${edgeHtml}
      </div>
    </section>

    <!-- Why Yajurvedh Sticky Deck Stack -->
    <section id="why-yajurvedh-section" aria-label="Why Yajurvedh" style="display:flex;flex-direction:column;gap:16px;">
      <div class="section-head">
        <div>
          <h2 class="section-title">Why Yajurvedh</h2>
          <p style="font-size:14px;color:var(--muted);margin-top:2px;">Scroll through all 8 high-impact offerings for talent and enterprise readiness.</p>
        </div>
        <a href="#/services" class="focus-ring" style="font-size:13px;font-weight:600;color:var(--gold-text);">View Programs &amp; Yaju AI</a>
      </div>
      <div class="why-stack" id="why-yajurvedh-stack">
        ${whyStackHtml}
      </div>
    </section>

    <!-- Contact Footer -->
    <footer class="yv-card yv-card-pad contact-footer">
      <div style="display:flex;align-items:center;gap:10px;">
        <img src="./images/logo.webp" alt="Yajurvedh logo" class="yv-logo" style="width:36px;height:36px;" width="36" height="36" />
        <span class="yv-wordmark">${escapeHtml(COMPANY.name.toUpperCase())}</span>
      </div>
      <div class="contact-meta">
        <a href="mailto:${escapeHtml(COMPANY.contact.email)}" class="contact-item focus-ring">
          ${Icon.render('mail', { size: 16, active: true })}
          <span>${escapeHtml(COMPANY.contact.email)}</span>
        </a>
        <a href="tel:${escapeHtml(COMPANY.contact.phone.replace(/\s+/g, ''))}" class="contact-item focus-ring">
          ${Icon.render('users', { size: 16, active: true })}
          <span>${escapeHtml(COMPANY.contact.phone)}</span>
        </a>
        <span class="contact-item">
          ${Icon.render('building', { size: 16, active: true })}
          <span>${escapeHtml(COMPANY.contact.address)}</span>
        </span>
      </div>
    </footer>
  `;

  const syncHeroLogo = () => {
    const tabletLogo = container.querySelector('.tablet-hero-logo-wrap');
    if (tabletLogo) tabletLogo.style.display = window.innerWidth >= 744 ? 'block' : 'none';
  };
  syncHeroLogo();
  window.addEventListener('resize', syncHeroLogo);

  bindMediaHandlers(container);
  staggerEntrance(container.querySelectorAll('.stat-tile'), 40);

  // Tapping any "Why Yajurvedh" card on Home (or pressing Enter/Space when focused) opens the shared detail view.
  const whyCatalog = new Map(
    COMPANY.services.map((svc) => [
      svc.id,
      {
        id: svc.id,
        title: svc.title,
        category: 'Why Yajurvedh',
        photo: svc.photo,
        alt: svc.alt,
        bullets: svc.bullets,
        icon: svc.icon,
      },
    ])
  );
  container.querySelectorAll('#why-yajurvedh-stack .media-card[data-card-id]').forEach((cardEl) => {
    const id = cardEl.getAttribute('data-card-id');
    const item = whyCatalog.get(id);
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

  const detachMag = attachMagneticButtons(container.querySelectorAll('.magnetic-btn'));
  const detachHero = attachHeroPerspective(container.querySelector('#hero-card'));
  let detachParticles = () => {};
  let disposed = false;
  mountHeroParticles(container.querySelector('#hero-particles')).then((fn) => {
    if (disposed) fn?.();
    else detachParticles = fn || (() => {});
  });
  const detachTilt = attachVelocityTilt(container.querySelectorAll('.tilt-card'));
  const detachStack = attachStickyStackScale(container.querySelector('#why-yajurvedh-stack'));
  const detachStackPhysics = attachMomentumAndRubberBand(container.querySelector('#why-yajurvedh-stack'), '.why-stack-item');
  const detachPartners = attachPartnerTouchPause(container.querySelector('#our-partners-section'));
  const detachRubberList = Array.from(container.querySelectorAll('.partners-viewport')).map((vp) => attachHorizontalRubberBand(vp));

  return () => {
    disposed = true;
    window.removeEventListener('resize', syncHeroLogo);
    detachMag();
    detachHero();
    detachParticles();
    detachTilt();
    detachStack();
    detachStackPhysics();
    detachPartners();
    detachRubberList.forEach((fn) => fn());
    closeActiveServiceDetail();
  };
}
