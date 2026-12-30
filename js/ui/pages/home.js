import { COMPANY, HOME_STATS } from '../../data.js';
import { isReducedMotion } from '../../settings.js';
import { Icon } from '../icons.js';
import { renderUnifiedCard } from '../cards.js';
import { bindMediaHandlers, escapeHtml } from '../media.js';
import {
  attachMagneticButtons,
  attachHeroPerspective,
  mountHeroParticles,
  attachVelocityTilt,
  staggerEntrance,
} from '../../motion/index.js';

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

  const whyHtml = COMPANY.services
    .map((item) =>
      renderUnifiedCard({
        id: item.id,
        photo: item.photo,
        alt: item.alt,
        title: item.title,
        tag: item.tag,
        icon: item.icon,
        bullets: item.bullets,
        kind: 'why-yajurvedh',
        actionHtml: `<a href="#/services" class="focus-ring" style="display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:600;color:var(--gold-text);"><span>Explore</span>${Icon.render('arrowRight', { size: 16, active: true })}</a>`,
      })
    )
    .join('');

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

    <!-- Why Yajurvedh Highlights (8 offerings) -->
    <section aria-label="Why Yajurvedh" style="display:flex;flex-direction:column;gap:16px;">
      <div class="section-head">
        <div>
          <h2 class="section-title">Why Yajurvedh</h2>
          <p style="font-size:14px;color:var(--muted);margin-top:2px;">8 high-impact offerings for talent and enterprise readiness.</p>
        </div>
        <a href="#/services" class="focus-ring" style="font-size:13px;font-weight:600;color:var(--gold-text);">View Programs &amp; Yaju AI</a>
      </div>
      <div class="cards-grid-auto">
        ${whyHtml}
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

  const detachMag = attachMagneticButtons(container.querySelectorAll('.magnetic-btn'));
  const detachHero = attachHeroPerspective(container.querySelector('#hero-card'));
  let detachParticles = () => {};
  let disposed = false;
  mountHeroParticles(container.querySelector('#hero-particles')).then((fn) => {
    if (disposed) fn?.();
    else detachParticles = fn || (() => {});
  });
  const detachTilt = attachVelocityTilt(container.querySelectorAll('.tilt-card'));

  return () => {
    disposed = true;
    window.removeEventListener('resize', syncHeroLogo);
    detachMag();
    detachHero();
    detachParticles();
    detachTilt();
  };
}
