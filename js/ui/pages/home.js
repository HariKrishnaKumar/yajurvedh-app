import { COMPANY, HOME_STATS, assetUrl } from '../../data.js';
import { isReducedMotion } from '../../settings.js';
import { Icon } from '../icons.js';
import { renderUnifiedCard } from '../cards.js';
import { bindMediaHandlers, escapeHtml, escapeAttr } from '../media.js';
import {
  attachMagneticButtons,
  attachHeroPerspective,
  mountHeroParticles,
  attachVelocityTilt,
  staggerEntrance,
} from '../../motion/index.js';

function animateStatCounters(root) {
  const nodes = root.querySelectorAll('[data-counter-target]');
  const reduced = isReducedMotion();
  nodes.forEach((el) => {
    const target = Number(el.getAttribute('data-counter-target') || 0);
    const suffix = el.getAttribute('data-counter-suffix') || '';
    if (reduced) {
      el.textContent = `${target}${suffix}`;
      return;
    }
    const start = performance.now();
    const duration = 1100;
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = `${Math.round(target * eased)}${suffix}`;
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

function renderPartnerTrack(items, reverse = false) {
  const logos = [...items, ...items]
    .map(
      (p) => `
      <div class="partner-card">
        <img
          src="${escapeAttr(assetUrl(p.src))}"
          alt="${escapeAttr(p.alt)}"
          decoding="async"
          class="partner-logo-img"
        />
      </div>`
    )
    .join('');
  return `<div class="partner-track ${reverse ? 'partner-track-reverse' : ''}">${logos}</div>`;
}

export function renderHomePage(container) {
  const statsHtml = HOME_STATS.map(
    (s) => `
      <article class="yv-card stat-tile">
        <span class="stat-val tabular-nums" data-counter-target="${s.target}" data-counter-suffix="${escapeAttr(s.suffix)}">0${escapeHtml(s.suffix)}</span>
        <span class="stat-label">${escapeHtml(s.label)}</span>
      </article>`
  ).join('');

  const edgeHtml = COMPANY.edge
    .map((pillar, idx) =>
      renderUnifiedCard({
        id: pillar.id,
        image: pillar.image,
        title: pillar.title,
        tag: 'Edge',
        icon: pillar.icon,
        alt: pillar.alt,
        bullets: pillar.items,
        eager: idx === 0,
        kind: 'edge',
      })
    )
    .join('');

  const whyHtml = COMPANY.services
    .map((item) =>
      renderUnifiedCard({
        id: item.id,
        image: item.image,
        title: item.title,
        tag: item.tag,
        icon: item.icon,
        alt: item.alt,
        bullets: item.bullets,
        kind: 'why-yajurvedh',
        actionHtml: `<a href="#/services" class="focus-ring" style="display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:600;color:var(--gold-text);"><span>Explore</span>${Icon.render('arrowRight', { size: 16, active: true })}</a>`,
      })
    )
    .join('');

  container.innerHTML = `
    <!-- Hero Card with growth.webp poster background (ready for videos/hero-720.mp4 when provided) -->
    <section aria-label="Introduction" class="hero-stage">
      <article class="yv-card hero-card magic-shimmer-card" id="hero-card">
        <img
          src="${escapeAttr(assetUrl(COMPANY.heroPoster))}"
          alt=""
          class="hero-poster-bg"
          aria-hidden="true"
          fetchpriority="high"
        />
        <div class="hero-poster-scrim" aria-hidden="true"></div>
        <div class="hero-particles-layer" id="hero-particles" aria-hidden="true"></div>

        <div class="hero-content">
          <div class="tablet-hero-logo-wrap" style="display:none;">
            <img src="${escapeAttr(assetUrl(COMPANY.logoLarge))}" alt="Yajurvedh logo" class="yv-logo yv-logo-hero-tablet" width="96" height="96" />
          </div>
          <span class="badge-outline-gold hero-badge" style="align-self:flex-start;">${escapeHtml(COMPANY.tagline)}</span>
          <h1 class="hero-title blur-fade-text">${escapeHtml(COMPANY.heroHeadline)}</h1>
          <p class="hero-sub">${escapeHtml(COMPANY.about)}</p>
          <p class="hero-approach">${escapeHtml(COMPANY.approach)}</p>
          <div class="hero-cta-row">
            <a href="#/services" class="btn-gold magnetic-btn focus-ring">
              <span>Explore services</span>
              ${Icon.render('arrowRight', { size: 18 })}
            </a>
            <a href="#/sign-up" class="btn-ghost hero-secondary-cta focus-ring">Create account</a>
          </div>
        </div>

        <div class="hero-side-panel">
          <span class="yv-wordmark" style="color:var(--gold);">${escapeHtml(COMPANY.name.toUpperCase())}</span>
          <p style="font-size:14px;color:var(--photo-title);line-height:1.5;">${escapeHtml(COMPANY.coreLine)}</p>
          <div style="display:flex;align-items:center;gap:8px;font-size:12px;color:var(--gold);font-weight:600;">
            ${Icon.render('shield', { size: 18, color: '#C8A96A' })}
            <span>${escapeHtml(COMPANY.approach)}</span>
          </div>
        </div>
      </article>
    </section>

    <!-- 4 Animated Counters (15+, 100+, 50+, 98%) -->
    <section aria-label="Key metrics" class="stat-row-4">
      ${statsHtml}
    </section>

    <!-- Three Edge Pillars (with real images) -->
    <section aria-label="Yajurvedh Edge" style="display:flex;flex-direction:column;gap:16px;">
      <div class="section-head">
        <div>
          <h2 class="section-title">Yajurvedh Edge</h2>
          <p style="font-size:14px;color:var(--muted);margin-top:2px;">Three core pillars behind every client mandate.</p>
        </div>
      </div>
      <div class="edge-grid">
        ${edgeHtml}
      </div>
    </section>

    <!-- About Section (with real images/about.webp and images/logo-large.webp) -->
    <section aria-label="About Yajurvedh" class="yv-card about-showcase">
      <div class="about-banner-wrap">
        <img
          src="${escapeAttr(assetUrl(COMPANY.aboutImage))}"
          alt="About Yajurvedh"
          width="1600"
          height="500"
          loading="lazy"
          decoding="async"
          class="about-banner-img"
        />
      </div>
      <div class="about-grid">
        <div class="about-logo-col">
          <img
            src="${escapeAttr(assetUrl(COMPANY.logoLarge))}"
            alt="Yajurvedh logo"
            class="yv-logo"
            width="120"
            height="120"
            style="width:120px;height:120px;"
            loading="lazy"
          />
          <div class="values-row">
            ${COMPANY.values.map((v) => `<span class="badge-gold">${escapeHtml(v)}</span>`).join('')}
          </div>
        </div>
        <div class="about-text-col">
          <h2 class="section-title">About Us</h2>
          <p style="font-size:14px;color:var(--muted);line-height:1.6;">${escapeHtml(COMPANY.about)}</p>
          <p style="font-size:14px;color:var(--text);line-height:1.6;">${escapeHtml(COMPANY.coreLine)}</p>
          <p style="font-size:14px;color:var(--muted);line-height:1.6;">${escapeHtml(COMPANY.aboutAgility)}</p>
          <div class="wwh-grid">
            ${COMPANY.whyWhatHow
              .map(
                (b) => `
              <div class="wwh-item">
                <span style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:var(--gold-text);">${escapeHtml(b.label)}</span>
                <span style="font-size:13px;color:var(--muted);">${escapeHtml(b.text)}</span>
              </div>`
              )
              .join('')}
          </div>
        </div>
      </div>
    </section>

    <!-- Partner Logos Carousel (22 real logos, 2 scrolling tracks) -->
    <section aria-label="Our partners and clients" style="display:flex;flex-direction:column;gap:14px;">
      <div class="section-head">
        <h2 class="section-title">Organizations &amp; Partners</h2>
        <span class="badge-outline-gold tabular-nums">${COMPANY.partnersTrack1.length + COMPANY.partnersTrack2.length} logos</span>
      </div>
      <div class="partner-carousel" aria-label="Organization showcase">
        ${renderPartnerTrack(COMPANY.partnersTrack1, false)}
        ${renderPartnerTrack(COMPANY.partnersTrack2, true)}
      </div>
    </section>

    <!-- Why Yajurvedh (8 cards with real images) -->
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
        <img src="${escapeAttr(assetUrl(COMPANY.logo))}" alt="Yajurvedh logo" class="yv-logo" style="width:36px;height:36px;" width="36" height="36" />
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
  animateStatCounters(container);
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
