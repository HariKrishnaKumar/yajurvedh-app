import { getSettings, updateSettings, getColorMode, isFilmGrainEnabled, setFilmGrain } from '../../settings.js';
import { getUser, getInitials, clearUser } from '../../auth.js';
import {
  getNotifications,
  getUnreadCount,
  markNotificationRead,
  markAllNotificationsRead,
} from '../../notifications-store.js';
import { Icon, ICON_PACKS, refreshAllIcons } from '../icons.js';
import { FONT_FAMILIES, applyFontFamily, getFontStack } from '../fonts.js';
import { renderThemeToggle, bindThemeToggle } from '../theme-toggle.js';
import { canShowInstallButton, triggerInstallPrompt } from '../install-prompt.js';
import { escapeHtml } from '../media.js';
import { showToast } from '../toast.js';
import { navigate } from '../../router.js';
import { animateToggleSquash, animateNavPill, attachHoldToConfirm } from '../../motion/index.js';

const THEMES = [
  { id: 'classic', label: 'Classic', desc: '12px radius · 1px border' },
  { id: 'modern', label: 'Modern', desc: '20px radius · soft shadow' },
  { id: 'minimal', label: 'Minimal', desc: '8px radius · borderless' },
];

const PREVIEW_ROW_ICONS = ['home', 'services', 'dashboard', 'profile', 'search'];

export function renderProfilePage(container) {
  const user = getUser();
  const s = getSettings();
  const mode = getColorMode();
  const initials = getInitials(user.name);
  const themeIndex = Math.max(0, THEMES.findIndex((t) => t.id === s.theme));
  const activePackMeta = ICON_PACKS.find((p) => p.id === s.iconPack) || ICON_PACKS[0];

  const renderIconPackCards = () =>
    ICON_PACKS.map((pack) => {
      const selected = pack.id === getSettings().iconPack;
      const iconsRow = PREVIEW_ROW_ICONS.map((iconName, idx) =>
        Icon.renderPack(pack.id, iconName, {
          size: 22,
          active: idx === 0,
          color: idx === 0 ? 'var(--gold-icon)' : 'var(--muted)',
        })
      ).join('');
      return `
        <button type="button" class="picker-card focus-ring" data-pack-id="${pack.id}" aria-pressed="${selected}">
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;width:100%;">
            <div style="display:flex;flex-direction:column;gap:2px;min-width:0;">
              <span style="font-size:15px;font-weight:600;color:var(--text);">${escapeHtml(pack.label)}</span>
              <span style="font-size:12px;color:var(--muted);">${escapeHtml(pack.desc)}</span>
            </div>
            <span class="picker-check" ${selected ? '' : 'hidden'} aria-hidden="true">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" data-icon-locked="true"><path d="M20 6 9 17l-5-5"/></svg>
            </span>
          </div>
          <div class="picker-icons-row" style="width:100%;">
            ${iconsRow}
          </div>
        </button>`;
    }).join('');

  const renderFontCards = () =>
    FONT_FAMILIES.map((font) => {
      const selected = font.id === getSettings().fontFamily;
      return `
        <button type="button" class="picker-card focus-ring" data-font-id="${escapeHtml(font.id)}" aria-pressed="${selected}">
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;width:100%;">
            <span class="font-aa" style="font-family:${font.stack};">Aa</span>
            <span class="picker-check" ${selected ? '' : 'hidden'} aria-hidden="true">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" data-icon-locked="true"><path d="M20 6 9 17l-5-5"/></svg>
            </span>
          </div>
          <div style="display:flex;flex-direction:column;gap:2px;">
            <span style="font-size:15px;font-weight:600;color:var(--text);">${escapeHtml(font.label)}</span>
            <span style="font-size:12px;color:var(--muted);">${escapeHtml(font.desc)}</span>
          </div>
          <div class="font-sample-box" style="width:100%;font-family:${font.stack};">
            <span style="font-size:18px;font-weight:600;line-height:1.25;color:var(--text);">Connecting great ambition</span>
            <span style="font-size:12px;color:var(--muted);">Next gen, Built-to-last, Values-driven HR Enterprise.</span>
          </div>
        </button>`;
    }).join('');

  container.innerHTML = `
    <!-- 1. User Identity -->
    <section aria-label="User identity">
      <article class="yv-card yv-card-pad" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:16px;">
        <div style="display:flex;align-items:center;gap:16px;min-width:0;">
          <div class="avatar-gold" aria-hidden="true">${escapeHtml(initials)}</div>
          <div style="display:flex;flex-direction:column;gap:4px;min-width:0;">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <h1 class="font-display" style="font-size:20px;font-weight:600;">${escapeHtml(user.name)}</h1>
              <span class="badge-outline-gold">${escapeHtml(user.role)}</span>
            </div>
            <span style="font-size:13px;color:var(--muted);word-break:break-all;">${escapeHtml(user.email)}</span>
          </div>
        </div>
        <a href="#/sign-up" class="btn-outline focus-ring">Switch account</a>
      </article>
    </section>

    <!-- 2. Account Links -->
    <section aria-label="Account" style="display:flex;flex-direction:column;gap:10px;">
      <h2 class="section-title" style="font-size:18px;">Account</h2>
      <div class="yv-card list-group">
        ${[
          { label: 'Personal details', icon: 'user', href: '#/profile' },
          { label: 'Organisation', icon: 'building', href: '#/dashboard' },
          { label: 'Security & access', icon: 'shield', href: '#/profile' },
          { label: 'About & photo credits', icon: 'compass', href: '#/about' },
        ]
          .map(
            (row) => `
          <a href="${row.href}" class="list-row focus-ring">
            <div class="list-row-left">
              <span style="color:var(--muted);display:inline-flex;">${Icon.render(row.icon, { size: 20 })}</span>
              <span style="font-size:15px;">${row.label}</span>
            </div>
            <span style="color:var(--muted);display:inline-flex;">${Icon.render('caretRight', { size: 18 })}</span>
          </a>`
          )
          .join('')}
        <button type="button" id="profile-install-btn" class="list-row focus-ring" data-install-app ${canShowInstallButton() ? '' : 'hidden'}>
          <div class="list-row-left">
            <span style="color:var(--gold-icon);display:inline-flex;">${Icon.render('download', { size: 20, active: true })}</span>
            <span style="font-size:15px;font-weight:600;color:var(--text);">Install app</span>
          </div>
          <span class="badge-outline-gold">Add to device</span>
        </button>
      </div>
    </section>

    <!-- 2b. Notifications (moved from top bar into Profile) -->
    <section id="profile-notifications-section" aria-label="Notifications" style="display:flex;flex-direction:column;gap:10px;">
      <div class="section-head">
        <div style="display:flex;align-items:center;gap:8px;">
          <h2 class="section-title" style="font-size:18px;">Notifications</h2>
          <span id="profile-notif-unread-pill" class="badge-gold tabular-nums" ${getUnreadCount() > 0 ? '' : 'hidden'}>${getUnreadCount()} unread</span>
        </div>
        <button type="button" id="notif-mark-all-btn" class="btn-ghost btn-sm focus-ring" ${getUnreadCount() > 0 ? '' : 'hidden'}>Mark all read</button>
      </div>
      <div class="yv-card list-group" id="profile-notif-list">
        ${getNotifications()
          .map(
            (n) => `
          <button
            type="button"
            class="list-row notif-row focus-ring ${n.read ? '' : 'is-unread'}"
            data-notif-id="${escapeHtml(n.id)}"
            aria-label="${escapeHtml(n.title)}${n.read ? '' : ' (unread)'}"
          >
            <div class="notif-row-main">
              <span class="notif-unread-dot" ${n.read ? 'hidden' : ''} aria-hidden="true"></span>
              <div style="display:flex;flex-direction:column;gap:2px;min-width:0;">
                <span class="notif-title">${escapeHtml(n.title)}</span>
                <span class="notif-body">${escapeHtml(n.body)}</span>
              </div>
            </div>
            <span class="notif-time">${escapeHtml(n.time)}</span>
          </button>`
          )
          .join('')}
      </div>
    </section>

    <!-- 3. Appearance Section -->
    <section aria-label="Appearance" style="display:flex;flex-direction:column;gap:22px;">
      <div class="section-head">
        <h2 class="section-title">Appearance</h2>
        <span style="font-size:12px;color:var(--muted);">Saved automatically</span>
      </div>

      <!-- Light / Dark Theme Polarity Toggle -->
      <div class="yv-card list-group">
        <div class="list-row">
          <div style="display:flex;flex-direction:column;gap:2px;">
            <span style="font-size:15px;font-weight:600;">Color theme</span>
            <span id="color-mode-desc" style="font-size:12px;color:var(--muted);">${mode === 'light' ? 'Light inverse palette (#F7F8FA / #FFFFFF)' : 'Dark obsidian palette (#0B0F14 / #121821)'}</span>
          </div>
          ${renderThemeToggle('profile-theme-toggle', false)}
        </div>
      </div>

      <!-- Theme Style Segmented Control -->
      <div class="yv-card yv-card-pad" style="display:flex;flex-direction:column;gap:12px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <h3 style="font-size:15px;font-weight:600;">Theme style</h3>
          <span id="theme-active-label" style="font-size:12px;color:var(--gold-text);text-transform:capitalize;">${s.theme}</span>
        </div>
        <div class="segmented" role="radiogroup" aria-label="Theme style" id="theme-segmented">
          <span class="segmented-pill" id="theme-seg-pill" aria-hidden="true"></span>
          ${THEMES.map(
            (t) => `
            <button type="button" role="radio" aria-checked="${t.id === s.theme}" class="segmented-btn focus-ring ${t.id === s.theme ? 'is-active' : ''}" data-theme-id="${t.id}">
              ${t.label}
            </button>`
          ).join('')}
        </div>
        <p style="font-size:12px;color:var(--muted);">Adjusts corner radius, border weight, shadows, and card spacing.</p>
      </div>

      <!-- Icon Pack Picker (5 cards) -->
      <div style="display:flex;flex-direction:column;gap:12px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <h3 style="font-size:15px;font-weight:600;">Icon pack</h3>
          <span id="icon-pack-active-label" style="font-size:12px;color:var(--gold-text);">${escapeHtml(activePackMeta.subtitle)}</span>
        </div>
        <div class="picker-grid" id="icon-pack-grid">
          ${renderIconPackCards()}
        </div>
      </div>

      <!-- Font Family Picker (5 cards) -->
      <div style="display:flex;flex-direction:column;gap:12px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <h3 style="font-size:15px;font-weight:600;">Font family</h3>
          <span id="font-active-label" style="font-size:12px;color:var(--gold-text);">${escapeHtml(s.fontFamily)}</span>
        </div>
        <div class="picker-grid" id="font-family-grid">
          ${renderFontCards()}
        </div>
      </div>

      <!-- Live Preview Card -->
      <div style="display:flex;flex-direction:column;gap:10px;">
        <div style="display:flex;align-items:center;justify-content:space-between;">
          <h3 style="font-size:15px;font-weight:600;">Live preview</h3>
          <span id="preview-meta-label" style="font-size:12px;color:var(--muted);">${escapeHtml(activePackMeta.label)} · ${escapeHtml(s.fontFamily)} · ${s.theme}</span>
        </div>
        <article class="yv-card yv-card-pad" id="appearance-live-preview" style="display:flex;flex-direction:column;gap:14px;font-family:${getFontStack(s.fontFamily)};">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <div style="display:flex;align-items:center;gap:10px;">
              <img src="./images/logo.webp" alt="Yajurvedh logo" class="yv-logo" style="width:32px;height:32px;" />
              <span class="yv-wordmark">YAJURVEDH</span>
            </div>
            <span style="color:var(--gold-icon);display:inline-flex;">${Icon.render('search', { size: 20, active: true })}</span>
          </div>
          <div>
            <h4 class="font-display" style="font-size:20px;font-weight:600;">Connecting great ambition</h4>
            <p style="font-size:13px;color:var(--muted);margin-top:4px;">Next gen, Built-to-last, Values-driven HR Enterprise.</p>
          </div>
          <div>
            <span class="btn-gold" style="pointer-events:none;">Explore services</span>
          </div>
          <div style="border-top:1px solid var(--border-color);padding-top:12px;display:grid;grid-template-columns:repeat(4,1fr);text-align:center;">
            <div style="display:flex;flex-direction:column;align-items:center;gap:4px;color:var(--gold-text);">
              ${Icon.render('home', { size: 22, active: true })}
              <span style="font-size:11px;">Home</span>
            </div>
            <div style="display:flex;flex-direction:column;align-items:center;gap:4px;color:var(--muted);">
              ${Icon.render('services', { size: 22 })}
              <span style="font-size:11px;">Services</span>
            </div>
            <div style="display:flex;flex-direction:column;align-items:center;gap:4px;color:var(--muted);">
              ${Icon.render('dashboard', { size: 22 })}
              <span style="font-size:11px;">Dashboard</span>
            </div>
            <div style="display:flex;flex-direction:column;align-items:center;gap:4px;color:var(--muted);">
              ${Icon.render('profile', { size: 22 })}
              <span style="font-size:11px;">Profile</span>
            </div>
          </div>
        </article>
      </div>

      <!-- Reduce motion & Compact layout switches -->
      <div class="yv-card list-group">
        <div class="list-row">
          <div style="display:flex;flex-direction:column;gap:2px;">
            <span style="font-size:15px;font-weight:500;">Film grain</span>
            <span style="font-size:12px;color:var(--muted);">Subtle animated analog texture across the interface</span>
          </div>
          <button id="toggle-film-grain" type="button" role="switch" aria-checked="${isFilmGrainEnabled()}" aria-label="Film grain" class="yv-switch focus-ring">
            <span class="yv-switch-knob"></span>
          </button>
        </div>

        <div class="list-row">
          <div style="display:flex;flex-direction:column;gap:2px;">
            <span style="font-size:15px;font-weight:500;">Reduce motion</span>
            <span style="font-size:12px;color:var(--muted);">Disables tilt, magnetic pull, confetti, and intro video</span>
          </div>
          <button id="toggle-reduce-motion" type="button" role="switch" aria-checked="${s.reduceMotion}" aria-label="Reduce motion" class="yv-switch focus-ring">
            <span class="yv-switch-knob"></span>
          </button>
        </div>

        <div class="list-row">
          <div style="display:flex;flex-direction:column;gap:2px;">
            <span style="font-size:15px;font-weight:500;">Compact layout</span>
            <span style="font-size:12px;color:var(--muted);">Tighter card padding and section rhythm</span>
          </div>
          <button id="toggle-compact-layout" type="button" role="switch" aria-checked="${s.compact}" aria-label="Compact layout" class="yv-switch focus-ring">
            <span class="yv-switch-knob"></span>
          </button>
        </div>
      </div>
    </section>

    <!-- 4. Destructive Actions (Hold-to-confirm 900ms, 200ms reset) -->
    <section aria-label="Session actions" style="display:flex;flex-direction:column;gap:12px;">
      <div class="yv-card list-group">
        <button id="hold-signout-btn" type="button" class="hold-btn focus-ring">
          <div class="list-row-left">
            <span style="color:var(--danger-text);display:inline-flex;">${Icon.render('signOut', { size: 20, color: 'var(--danger-text)' })}</span>
            <span style="font-size:15px;font-weight:600;color:var(--danger-text);">Sign out</span>
          </div>
          <div style="display:flex;align-items:center;gap:10px;">
            <span id="hold-signout-status" style="font-size:12px;color:var(--muted);">Hold to confirm</span>
            <svg class="hold-ring-svg" viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="10" fill="none" stroke="var(--ring-track)" stroke-width="2.5"></circle>
              <circle id="hold-signout-ring" cx="12" cy="12" r="10" fill="none" stroke="var(--gold)" stroke-width="2.5" stroke-linecap="round"></circle>
            </svg>
          </div>
        </button>

        <button id="hold-delete-btn" type="button" class="hold-btn focus-ring">
          <div class="list-row-left">
            <span style="color:var(--danger);display:inline-flex;">${Icon.render('close', { size: 20, color: 'var(--danger)' })}</span>
            <span style="font-size:15px;font-weight:600;color:var(--danger);">Delete local workspace data</span>
          </div>
          <div style="display:flex;align-items:center;gap:10px;">
            <span id="hold-delete-status" style="font-size:12px;color:var(--muted);">Hold to confirm</span>
            <svg class="hold-ring-svg" viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="10" fill="none" stroke="var(--ring-track)" stroke-width="2.5"></circle>
              <circle id="hold-delete-ring" cx="12" cy="12" r="10" fill="none" stroke="var(--gold)" stroke-width="2.5" stroke-linecap="round"></circle>
            </svg>
          </div>
        </button>
      </div>

      <p style="font-size:12px;color:var(--muted);text-align:center;">Yajurvedh PWA · v2.4.0</p>
    </section>
  `;

  // Bind Install app button inside Profile
  const profileInstallBtn = container.querySelector('#profile-install-btn');
  profileInstallBtn?.addEventListener('click', () => triggerInstallPrompt(profileInstallBtn));

  // Bind Notifications list (marks unread items read & updates nav count badge live)
  const syncNotifHeader = () => {
    const unread = getUnreadCount();
    const pill = container.querySelector('#profile-notif-unread-pill');
    const markAllBtn = container.querySelector('#notif-mark-all-btn');
    if (pill) {
      pill.textContent = `${unread} unread`;
      pill.hidden = unread <= 0;
    }
    if (markAllBtn) {
      markAllBtn.hidden = unread <= 0;
    }
  };

  container.querySelectorAll('[data-notif-id]').forEach((row) => {
    row.addEventListener('click', () => {
      const id = row.getAttribute('data-notif-id');
      markNotificationRead(id);
      row.classList.remove('is-unread');
      const dot = row.querySelector('.notif-unread-dot');
      if (dot) dot.hidden = true;
      syncNotifHeader();
    });
  });

  container.querySelector('#notif-mark-all-btn')?.addEventListener('click', () => {
    markAllNotificationsRead();
    container.querySelectorAll('[data-notif-id]').forEach((row) => {
      row.classList.remove('is-unread');
      const dot = row.querySelector('.notif-unread-dot');
      if (dot) dot.hidden = true;
    });
    syncNotifHeader();
    showToast('All notifications marked read');
  });

  // Bind Light/Dark toggle in Profile Appearance
  const profileThemeBtn = container.querySelector('#profile-theme-toggle');
  bindThemeToggle(profileThemeBtn);
  profileThemeBtn?.addEventListener('click', () => {
    const desc = container.querySelector('#color-mode-desc');
    const cur = getColorMode();
    if (desc) {
      desc.textContent = cur === 'light'
        ? 'Light inverse palette (#F7F8FA / #FFFFFF)'
        : 'Dark obsidian palette (#0B0F14 / #121821)';
    }
    showToast(`Switched to ${cur} theme`);
  });

  const syncPreviewMeta = () => {
    const cur = getSettings();
    const pack = ICON_PACKS.find((p) => p.id === cur.iconPack) || ICON_PACKS[0];
    const meta = container.querySelector('#preview-meta-label');
    if (meta) meta.textContent = `${pack.label} · ${cur.fontFamily} · ${cur.theme}`;
    const preview = container.querySelector('#appearance-live-preview');
    if (preview) preview.style.fontFamily = getFontStack(cur.fontFamily);
  };

  const seg = container.querySelector('#theme-segmented');
  const segPill = container.querySelector('#theme-seg-pill');
  const positionThemePill = (idx) => {
    if (!seg || !segPill) return;
    const w = (seg.clientWidth - 8) / 3;
    segPill.style.width = `${Math.max(40, w)}px`;
    animateNavPill(segPill, idx * w, null);
  };
  requestAnimationFrame(() => positionThemePill(themeIndex));

  container.querySelectorAll('[data-theme-id]').forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      const themeId = btn.getAttribute('data-theme-id');
      updateSettings({ theme: themeId });
      container.querySelectorAll('[data-theme-id]').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-checked', String(active));
      });
      const lbl = container.querySelector('#theme-active-label');
      if (lbl) lbl.textContent = themeId;
      positionThemePill(idx);
      syncPreviewMeta();
      showToast(`Theme style: ${themeId}`);
    });
  });

  container.querySelectorAll('[data-pack-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const packId = btn.getAttribute('data-pack-id');
      updateSettings({ iconPack: packId });
      container.querySelectorAll('[data-pack-id]').forEach((b) => {
        const active = b === btn;
        b.setAttribute('aria-pressed', String(active));
        const chk = b.querySelector('.picker-check');
        if (chk) chk.hidden = !active;
      });
      const pack = ICON_PACKS.find((p) => p.id === packId) || ICON_PACKS[0];
      const lbl = container.querySelector('#icon-pack-active-label');
      if (lbl) lbl.textContent = pack.subtitle;
      refreshAllIcons(document);
      syncPreviewMeta();
      showToast(`Icon pack: ${pack.label}`);
    });
  });

  container.querySelectorAll('[data-font-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const fontId = btn.getAttribute('data-font-id');
      updateSettings({ fontFamily: fontId });
      applyFontFamily(fontId);
      container.querySelectorAll('[data-font-id]').forEach((b) => {
        const active = b === btn;
        b.setAttribute('aria-pressed', String(active));
        const chk = b.querySelector('.picker-check');
        if (chk) chk.hidden = !active;
      });
      const lbl = container.querySelector('#font-active-label');
      if (lbl) lbl.textContent = fontId;
      syncPreviewMeta();
      showToast(`Font: ${fontId}`);
    });
  });

  const grainBtn = container.querySelector('#toggle-film-grain');
  grainBtn?.addEventListener('click', () => {
    const next = !isFilmGrainEnabled();
    grainBtn.setAttribute('aria-checked', String(next));
    animateToggleSquash(grainBtn, next);
    setFilmGrain(next);
    showToast(next ? 'Film grain enabled' : 'Film grain disabled');
  });

  const reduceBtn = container.querySelector('#toggle-reduce-motion');
  reduceBtn?.addEventListener('click', () => {
    const next = !getSettings().reduceMotion;
    reduceBtn.setAttribute('aria-checked', String(next));
    animateToggleSquash(reduceBtn, next);
    updateSettings({ reduceMotion: next });
    showToast(next ? 'Reduced motion enabled' : 'Full motion enabled');
  });

  const compactBtn = container.querySelector('#toggle-compact-layout');
  compactBtn?.addEventListener('click', () => {
    const next = !getSettings().compact;
    compactBtn.setAttribute('aria-checked', String(next));
    animateToggleSquash(compactBtn, next);
    updateSettings({ compact: next });
    showToast(next ? 'Compact layout enabled' : 'Comfortable layout enabled');
  });

  const detachSignOut = attachHoldToConfirm(container.querySelector('#hold-signout-btn'), {
    ringEl: container.querySelector('#hold-signout-ring'),
    statusEl: container.querySelector('#hold-signout-status'),
    holdMs: 900,
    resetMs: 200,
    onConfirm: () => {
      clearUser();
      showToast('Signed out of workspace');
      navigate('/sign-in');
    },
  });

  const detachDelete = attachHoldToConfirm(container.querySelector('#hold-delete-btn'), {
    ringEl: container.querySelector('#hold-delete-ring'),
    statusEl: container.querySelector('#hold-delete-status'),
    holdMs: 900,
    resetMs: 200,
    onConfirm: () => {
      localStorage.removeItem('yv:user');
      localStorage.removeItem('yv:appearance');
      localStorage.removeItem('yv:theme');
      localStorage.removeItem('yv:applied');
      localStorage.removeItem('yv:requested');
      showToast('Local workspace data deleted');
      window.setTimeout(() => window.location.reload(), 350);
    },
  });

  const onResize = () => {
    const idx = Math.max(0, THEMES.findIndex((t) => t.id === getSettings().theme));
    positionThemePill(idx);
  };
  window.addEventListener('resize', onResize);

  return () => {
    window.removeEventListener('resize', onResize);
    detachSignOut();
    detachDelete();
  };
}
