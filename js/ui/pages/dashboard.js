import { COMPANY, ROLES } from '../../data.js';
import { getUser } from '../../auth.js';
import { Icon } from '../icons.js';
import { renderUnifiedCard } from '../cards.js';
import { bindMediaHandlers, escapeHtml } from '../media.js';
import { showToast } from '../toast.js';
import {
  attachMagneticButtons,
  runSkeletonHandoff,
  staggerEntrance,
  runLiquidFlowSuccess,
  attachVelocityTilt,
} from '../../motion/index.js';

const APPLIED_KEY = 'yv:applied';
const REQUESTED_KEY = 'yv:requested';

// Baseline program enrollment counts displayed on Admin dashboard
const BASE_PROGRAM_COUNTS = {
  'boot-camp': 42,
  'cognitive-skill': 36,
  'hr-interviews': 29,
  'elevate-and-excel': 18,
  'business-analytics': 51,
  'ai-and-digital-literacy': 64,
  'finance-workshops': 23,
  'outbound-activities': 31,
};

function loadSet(key) {
  try {
    return new Set(JSON.parse(localStorage.getItem(key) || '[]'));
  } catch {
    return new Set();
  }
}

function saveSet(key, set) {
  try {
    localStorage.setItem(key, JSON.stringify([...set]));
  } catch {
    // ignore
  }
}

export function renderDashboardPage(container) {
  const user = getUser();
  let activeRole = user.role || 'Admin';
  const applied = loadSet(APPLIED_KEY);
  const requested = loadSet(REQUESTED_KEY);
  const firstName = (user.name || 'Kavya').split(/\s+/)[0];

  let detachMag = () => {};
  let detachTilt = () => {};

  const renderActionBtn = (id, title, mode) => {
    if (mode === 'readonly') {
      return `<span class="badge-outline-gold">Read-only</span>`;
    }
    const isApplied = mode === 'apply' && applied.has(id);
    const isRequested = mode === 'request' && requested.has(id);
    if (isApplied) {
      return `<span class="badge-success">${Icon.render('check', { size: 14 })} Applied</span>`;
    }
    if (isRequested) {
      return `<span class="badge-success">${Icon.render('check', { size: 14 })} Requested</span>`;
    }
    const label = mode === 'apply' ? 'Apply' : 'Request this service';
    return `
      <button
        type="button"
        class="btn-gold btn-sm magnetic-btn focus-ring"
        data-card-action="${mode}"
        data-target-id="${escapeHtml(id)}"
        data-target-title="${escapeHtml(title)}"
      >
        <span class="btn-progress-fill" aria-hidden="true"></span>
        <span class="btn-liquid-wave" aria-hidden="true"></span>
        <span class="btn-content">${label}</span>
      </button>
    `;
  };

  const renderRoleContent = (role) => {
    const showPrograms = role === 'Candidate' || role === 'Admin' || role === 'Worker';
    const showServices = role === 'Customer' || role === 'Admin' || role === 'Worker';
    const showYaju = role === 'Customer' || role === 'Admin';

    const progAction = role === 'Candidate' ? 'apply' : role === 'Admin' ? 'request' : 'readonly';
    const svcAction = role === 'Customer' || role === 'Admin' ? 'request' : 'readonly';

    const totalApplications = COMPANY.programs.reduce(
      (sum, p) => sum + (BASE_PROGRAM_COUNTS[p.id] || 0) + (applied.has(p.id) ? 1 : 0),
      0
    );

    const kpis =
      role === 'Candidate'
        ? [
            { label: 'Programs Offered', value: String(COMPANY.programs.length), accent: true },
            { label: 'Applied', value: String(applied.size), accent: false },
            { label: 'Edge Pillars', value: String(COMPANY.edge.length), accent: true },
          ]
        : role === 'Customer'
          ? [
              { label: 'Why Yajurvedh', value: String(COMPANY.services.length), accent: true },
              { label: 'Yaju AI Series', value: String(COMPANY.aiSolutions.length), accent: false },
              { label: 'Requested', value: String(requested.size), accent: true },
            ]
          : role === 'Worker'
            ? [
                { label: 'Programs', value: String(COMPANY.programs.length), accent: true },
                { label: 'Why Yajurvedh', value: String(COMPANY.services.length), accent: false },
                { label: 'Access', value: 'Read-only', accent: true },
              ]
            : [
                { label: 'Programs Offered', value: String(COMPANY.programs.length), accent: true },
                { label: 'Total Enrolled', value: String(totalApplications), accent: false },
                { label: 'Services + Yaju AI', value: String(COMPANY.services.length + COMPANY.aiSolutions.length), accent: true },
              ];

    const kpiHtml = kpis
      .map(
        (m) => `
        <article class="yv-card kpi-card">
          <span style="font-size:12px;color:var(--muted);">${escapeHtml(m.label)}</span>
          <span class="font-display tabular-nums" style="font-size:clamp(20px,3vw,26px);font-weight:700;color:${m.accent ? 'var(--gold-text)' : 'var(--text)'};">${escapeHtml(m.value)}</span>
        </article>`
      )
      .join('');

    const programsSection = showPrograms
      ? `
        <section aria-label="Programs Offered" style="display:flex;flex-direction:column;gap:14px;">
          <div class="section-head">
            <h2 class="section-title">Programs Offered</h2>
            <span class="badge-gold tabular-nums">${COMPANY.programs.length} programs</span>
          </div>
          <div class="cards-grid-2">
            ${COMPANY.programs
              .map((p, idx) => {
                const count = (BASE_PROGRAM_COUNTS[p.id] || 0) + (applied.has(p.id) ? 1 : 0);
                return renderUnifiedCard({
                  id: p.id,
                  imageId: p.imageId,
                  title: p.title,
                  tag: p.tag,
                  icon: p.icon,
                  alt: p.alt,
                  bullets: p.bullets,
                  meta: role === 'Admin' ? `${count} enrolled` : '',
                  eager: idx < 2,
                  kind: 'program',
                  actionHtml: renderActionBtn(p.id, p.title, progAction),
                });
              })
              .join('')}
          </div>
        </section>`
      : '';

    const servicesSection = showServices
      ? `
        <section aria-label="Why Yajurvedh Services" style="display:flex;flex-direction:column;gap:14px;">
          <div class="section-head">
            <h2 class="section-title">Why Yajurvedh</h2>
            <span class="badge-gold tabular-nums">${COMPANY.services.length} offerings</span>
          </div>
          <div class="cards-grid-auto">
            ${COMPANY.services
              .map((s) =>
                renderUnifiedCard({
                  id: s.id,
                  photo: s.photo,
                  alt: s.alt,
                  title: s.title,
                  tag: s.tag,
                  icon: s.icon,
                  bullets: s.bullets,
                  kind: 'service',
                  actionHtml: renderActionBtn(s.id, s.title, svcAction),
                })
              )
              .join('')}
          </div>
        </section>`
      : '';

    const yajuSection = showYaju
      ? `
        <section aria-label="AI Enterprise Solutions" style="display:flex;flex-direction:column;gap:14px;">
          <div class="section-head">
            <h2 class="section-title">AI Enterprise Solutions (Yaju series)</h2>
            <span class="badge-gold tabular-nums">${COMPANY.aiSolutions.length} solutions</span>
          </div>
          <div class="cards-grid-auto">
            ${COMPANY.aiSolutions
              .map((a) =>
                renderUnifiedCard({
                  id: a.id,
                  photo: a.photo,
                  alt: a.alt,
                  title: a.title,
                  tag: a.tag,
                  icon: a.icon,
                  summary: a.summary,
                  kind: 'yaju-ai',
                  actionHtml: renderActionBtn(a.id, a.title, 'request'),
                })
              )
              .join('')}
          </div>
        </section>`
      : '';

    const roleSubtitle =
      role === 'Candidate'
        ? 'Browse Programs Offered and apply directly.'
        : role === 'Customer'
          ? 'Explore Why Yajurvedh offerings and the Yaju AI series.'
          : role === 'Worker'
            ? 'Read-only access to Programs Offered and Why Yajurvedh.'
            : 'Full overview of Programs Offered (with counts), Why Yajurvedh, and Yaju AI series.';

    const bodyEl = container.querySelector('#dash-role-body');
    if (!bodyEl) return;

    detachMag();
    detachTilt();

    bodyEl.innerHTML = `
      <p style="font-size:14px;color:var(--muted);">${roleSubtitle}</p>

      <section aria-label="Dashboard metrics" class="skeleton-handoff-wrap">
        <div class="stat-row-3" id="dash-kpi-live" style="opacity:0;">
          ${kpiHtml}
        </div>
        <div class="stat-row-3 skeleton-overlay" id="dash-kpi-skel" aria-hidden="true">
          ${[1, 2, 3]
            .map(
              () => `
            <div class="yv-card kpi-card">
              <div class="skeleton" style="height:14px;width:64px;"></div>
              <div class="skeleton" style="height:26px;width:44px;margin-top:4px;"></div>
            </div>`
            )
            .join('')}
        </div>
      </section>

      ${programsSection}
      ${servicesSection}
      ${yajuSection}
    `;

    bindMediaHandlers(bodyEl);
    runSkeletonHandoff(bodyEl.querySelector('#dash-kpi-skel'), bodyEl.querySelector('#dash-kpi-live'), 260);
    staggerEntrance(bodyEl.querySelectorAll('.media-card'), 30);
    detachMag = attachMagneticButtons(bodyEl.querySelectorAll('.magnetic-btn'));
    detachTilt = attachVelocityTilt(bodyEl.querySelectorAll('.tilt-card'));

    bodyEl.querySelectorAll('[data-card-action]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const mode = btn.getAttribute('data-card-action');
        const targetId = btn.getAttribute('data-target-id');
        const targetTitle = btn.getAttribute('data-target-title');
        btn.disabled = true;

        if (mode === 'apply') {
          applied.add(targetId);
          saveSet(APPLIED_KEY, applied);
          await runLiquidFlowSuccess(btn, {
            title: 'Application submitted',
            subtitle: `You applied to ${targetTitle}.`,
          });
        } else {
          requested.add(targetId);
          saveSet(REQUESTED_KEY, requested);
          await runLiquidFlowSuccess(btn, {
            title: 'Request sent',
            subtitle: `Our team received your request for ${targetTitle}.`,
          });
        }
        renderRoleContent(activeRole);
      });
    });
  };

  container.innerHTML = `
    <section style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;">
      <div style="display:flex;flex-direction:column;gap:4px;">
        <h1 class="font-display blur-fade-text" style="font-size:clamp(24px,3.6vw,32px);font-weight:700;">Hello, ${escapeHtml(firstName)}</h1>
        <p style="font-size:14px;color:var(--muted);">${escapeHtml(COMPANY.name)} · ${escapeHtml(user.organisation || 'Workspace')}</p>
      </div>
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
        <span class="badge-gold" id="dash-active-role-badge">${escapeHtml(activeRole)}</span>
        <button id="share-success-btn" type="button" class="btn-outline magnetic-btn focus-ring">
          ${Icon.render('check', { size: 18, active: true })}
          <span>Share success</span>
        </button>
      </div>
    </section>

    <div class="pill-row" role="tablist" aria-label="Dashboard role view">
      ${ROLES.map(
        (r) => `
        <button type="button" role="tab" aria-selected="${r.id === activeRole}" class="state-pill focus-ring ${r.id === activeRole ? 'is-active' : ''}" data-dash-role="${r.id}">
          ${escapeHtml(r.label)}
        </button>`
      ).join('')}
    </div>

    <div id="dash-role-body" style="display:flex;flex-direction:column;gap:28px;"></div>
  `;

  container.querySelectorAll('[data-dash-role]').forEach((tab) => {
    tab.addEventListener('click', () => {
      activeRole = tab.getAttribute('data-dash-role');
      container.querySelectorAll('[data-dash-role]').forEach((t) => {
        const isSelected = t === tab;
        t.classList.toggle('is-active', isSelected);
        t.setAttribute('aria-selected', String(isSelected));
      });
      const badge = container.querySelector('#dash-active-role-badge');
      if (badge) badge.textContent = activeRole;
      renderRoleContent(activeRole);
    });
  });

  container.querySelector('#share-success-btn')?.addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = './assets/gif/success.gif';
    a.download = 'yajurvedh-success.gif';
    document.body.appendChild(a);
    a.click();
    a.remove();
    showToast('Downloading success celebration GIF');
  });

  renderRoleContent(activeRole);

  return () => {
    detachMag();
    detachTilt();
  };
}
