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

const COMPANY_SECTIONS = [
  {
    id: 'company-edge',
    label: 'Edge',
    title: 'The Yajurvedh Edge',
    image: './images/company/company-problem-solving.webp',
    alt: 'Balanced colorful puzzle cube representing strategic problem solving',
    intro: 'Built on three core pillars that align domain insight, talent readiness, and business execution.',
    groups: COMPANY.edge.map((p) => ({
      heading: p.title,
      bullets: p.items,
    })),
  },
  {
    id: 'company-about',
    label: 'About',
    title: 'About Yajurvedh',
    image: './images/company/company-core-values.webp',
    alt: 'Wooden letters spelling Core Values arranged on a textured surface',
    intro: COMPANY.about,
    highlight: 'Credence · Precision · Delivery',
    copy: COMPANY.coreLine,
    groups: [
      {
        heading: 'Credence',
        bullets: ['Built-to-last, values-driven HR enterprise', 'Trusted IIT IIM alumni leadership'],
      },
      {
        heading: 'Precision',
        bullets: ['Role-aligned talent mapping', 'Structured vetting and readiness benchmarks'],
      },
      {
        heading: 'Delivery',
        bullets: ['Agile execution model', COMPANY.approach],
      },
    ],
  },
  {
    id: 'company-programs',
    label: 'Programs Offered',
    title: 'Programs Offered',
    image: './images/company/company-analytics.webp',
    alt: 'Flat-lay of calculator, charts on phone, magnifying glass, and clock on dark surface',
    intro: 'Eight structured programs engineered to accelerate career readiness and leadership transition.',
    groups: COMPANY.programs.map((p) => ({ heading: p.title, bullets: p.bullets })),
  },
  {
    id: 'company-why',
    label: 'Why Yajurvedh',
    title: 'Why Yajurvedh',
    image: './images/company/company-interview.webp',
    alt: 'Two professionals having a focused interview conversation in a modern office',
    intro: 'Eight high-impact touchpoints connecting learners directly with employers, CEOs, and real projects.',
    groups: COMPANY.services.map((s) => ({ heading: s.title, bullets: s.bullets })),
  },
  {
    id: 'company-ai',
    label: 'AI Enables Enterprise Solutions',
    title: 'AI Enables Enterprise Solutions',
    image: './images/company/company-analytics.webp',
    alt: 'Data analytics and chart workstation illustrating enterprise AI frameworks',
    intro: 'The Yaju series powers enterprise data, Microsoft Fabric migration, edge AI, and compliance.',
    groups: COMPANY.aiSolutions.map((a) => ({
      heading: a.title.replace(/^Yaju-/, 'Yaju \u2013 '),
      bullets: [a.summary],
    })),
  },
  {
    id: 'company-contact',
    label: 'Contact',
    title: 'Contact Yajurvedh',
    image: './images/company/company-interview.webp',
    alt: 'Modern office meeting representing direct partnership with Yajurvedh',
    intro: 'Connect with our Bangalore team for campus programs, recruitment mandates, or AI solutions.',
    groups: [
      {
        heading: 'Reach us directly',
        bullets: [COMPANY.contact.email, COMPANY.contact.phone, COMPANY.contact.address],
      },
    ],
  },
];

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

function attachCompanyScrollSpy(container) {
  const navLinks = Array.from(container.querySelectorAll('[data-spy-target]'));
  const sections = Array.from(container.querySelectorAll('.company-spy-panel'));
  const pillNav = container.querySelector('.company-spy-nav');
  if (!navLinks.length || !sections.length) return () => {};

  const setActiveSpy = (id) => {
    navLinks.forEach((btn) => {
      const active = btn.getAttribute('data-spy-target') === id;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-current', active ? 'true' : 'false');
      if (active && pillNav && window.innerWidth < 1024) {
        const left = btn.offsetLeft - (pillNav.clientWidth - btn.clientWidth) / 2;
        pillNav.scrollTo({ left: Math.max(0, left), behavior: isReducedMotion() ? 'auto' : 'smooth' });
      }
    });
  };

  // Click to smoothly scroll section heading into centered view
  navLinks.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-spy-target');
      const target = container.querySelector(`#${targetId}`);
      if (!target) return;
      setActiveSpy(targetId);
      const heading = target.querySelector('.company-spy-heading') || target;
      heading.scrollIntoView({
        behavior: isReducedMotion() ? 'auto' : 'smooth',
        block: 'center',
      });
    });
  });

  if (typeof IntersectionObserver === 'undefined') {
    setActiveSpy(sections[0].id);
    return () => {};
  }

  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries.filter((e) => e.isIntersecting);
      if (visible.length > 0) {
        // Prefer the topmost intersecting panel
        visible.sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        setActiveSpy(visible[0].target.id);
      }
    },
    { rootMargin: '-40% 0px -55% 0px', threshold: 0 }
  );

  sections.forEach((sec) => observer.observe(sec));
  setActiveSpy(sections[0].id);

  return () => observer.disconnect();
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

  // PART 1 — Sticky Stack for "Why Yajurvedh" (8 cards, position: sticky; top: calc(96px + index * 12px))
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

  // PART 2 — Scroll Spy "Our Company" section directly after "Why Yajurvedh"
  const spyNavHtml = COMPANY_SECTIONS.map(
    (sec, idx) => `
      <button
        type="button"
        class="company-spy-btn focus-ring ${idx === 0 ? 'is-active' : ''}"
        data-spy-target="${sec.id}"
        aria-current="${idx === 0 ? 'true' : 'false'}"
      >
        ${escapeHtml(sec.label)}
      </button>`
  ).join('');

  const spyPanelsHtml = COMPANY_SECTIONS.map(
    (sec) => `
      <article id="${sec.id}" class="yv-card company-spy-panel">
        <div class="company-spy-media">
          <img
            src="${sec.image}"
            alt="${escapeHtml(sec.alt)}"
            width="1600"
            height="1067"
            loading="lazy"
            class="company-spy-img"
          />
          <div class="company-spy-scrim" aria-hidden="true"></div>
          <h3 class="company-spy-heading font-display">${escapeHtml(sec.title)}</h3>
        </div>
        <div class="company-spy-body">
          ${sec.highlight ? `<span class="badge-outline-gold" style="align-self:flex-start;">${escapeHtml(sec.highlight)}</span>` : ''}
          <p class="company-spy-intro">${escapeHtml(sec.intro)}</p>
          ${sec.copy ? `<p class="company-spy-copy">${escapeHtml(sec.copy)}</p>` : ''}
          <div class="company-spy-groups">
            ${sec.groups
              .map(
                (g) => `
              <div class="company-spy-group">
                <h4 class="company-spy-group-title">${escapeHtml(g.heading)}</h4>
                <ul class="bullet-list">
                  ${g.bullets
                    .map(
                      (b) => `<li class="bullet-item"><span class="bullet-dot" aria-hidden="true"></span><span>${escapeHtml(b)}</span></li>`
                    )
                    .join('')}
                </ul>
              </div>`
              )
              .join('')}
          </div>
        </div>
      </article>`
  ).join('');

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

    <!-- PART 1 — Why Yajurvedh Sticky Deck Stack -->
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

    <!-- PART 2 — Scroll Spy "Our Company" Section -->
    <section id="our-company-section" aria-labelledby="our-company-heading" class="company-spy-section">
      <div class="section-head">
        <div>
          <h2 id="our-company-heading" class="company-section-heading">Our Company</h2>
          <p style="font-size:14px;color:var(--muted);margin-top:2px;">Credence, Precision, and Delivery across every engagement.</p>
        </div>
      </div>

      <div class="company-spy-layout">
        <nav class="company-spy-nav" aria-label="Our Company sections">
          ${spyNavHtml}
        </nav>
        <div class="company-spy-content">
          ${spyPanelsHtml}
        </div>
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
  const detachStack = attachStickyStackScale(container.querySelector('#why-yajurvedh-stack'));
  const detachSpy = attachCompanyScrollSpy(container);

  return () => {
    disposed = true;
    window.removeEventListener('resize', syncHeroLogo);
    detachMag();
    detachHero();
    detachParticles();
    detachTilt();
    detachStack();
    detachSpy();
  };
}
