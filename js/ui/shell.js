import { Icon } from './icons.js';
import { getUser } from '../auth.js';
import { searchCatalog } from '../data.js';
import { escapeHtml } from './media.js';
import { renderThemeToggle, bindThemeToggle } from './theme-toggle.js';
import { canShowInstallButton, syncInstallButtons, triggerInstallPrompt } from './install-prompt.js';
import { createTabPill, TAB_PILL_TOKENS } from './tab-pill.js';
import {
  animateSearchOpen,
  animateSearchClose,
  staggerSearchResults,
  openOriginMenu,
  closeOriginMenu,
} from '../motion/index.js';

const ALL_NAV_ITEMS = [
  { route: '/', label: 'Home', icon: 'home' },
  { route: '/services', label: 'Services', icon: 'services' },
  { route: '/dashboard', label: 'Dashboard', icon: 'dashboard', adminOnly: true },
  { route: '/profile', label: 'Profile', icon: 'profile' },
];

function getVisibleNavItems() {
  const isAdmin = (getUser().role || '') === 'Admin';
  return ALL_NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);
}

let menuState = { open: false, el: null, backdrop: null, trigger: null };
let bottomTabPill = null;
let topTabPill = null;

export function renderAppShell(appRoot, activeRoute) {
  bottomTabPill?.destroy();
  topTabPill?.destroy();
  bottomTabPill = null;
  topTabPill = null;

  const navItems = getVisibleNavItems();

  const topPillItems = navItems.map((item) => {
    const active = item.route === activeRoute;
    return `
      <a
        href="#${item.route}"
        class="top-pill-item focus-ring ${active ? 'is-active' : ''}"
        data-nav-route="${item.route}"
        aria-label="${item.label}"
        ${active ? 'aria-current="page"' : ''}
      >
        <span class="top-pill-label">${item.label}</span>
      </a>
    `;
  }).join('');

  const bottomItems = navItems.map((item) => {
    const active = item.route === activeRoute;
    return `
      <a
        href="#${item.route}"
        class="bottom-nav-item focus-ring ${active ? 'is-active' : ''}"
        data-nav-route="${item.route}"
        aria-label="${item.label}"
        ${active ? 'aria-current="page"' : ''}
      >
        <span class="bottom-nav-content">
          <span class="nav-icon-wrap">
            ${Icon.render(item.icon, { size: 22, active })}
          </span>
          <span class="bottom-nav-label">${item.label}</span>
        </span>
      </a>
    `;
  }).join('');

  appRoot.innerHTML = `
    <div class="app-shell">
      <!-- Top App Bar (holds the horizontal Tab Pill group at >= 768px) -->
      <header class="topbar">
        <div class="topbar-inner">
          <a href="#/" class="topbar-brand focus-ring">
            <img src="./images/logo.webp" alt="Yajurvedh logo" class="yv-logo yv-logo-topbar" width="40" height="40" />
            <span class="yv-wordmark">YAJURVEDH</span>
          </a>

          <nav class="top-pill-nav" id="top-pill-nav" aria-label="Primary navigation">
            <span class="top-pill-indicator" id="top-pill-indicator" aria-hidden="true"></span>
            ${topPillItems}
          </nav>

          <div class="topbar-actions">
            <button
              id="topbar-install-btn"
              type="button"
              class="btn-install-topbar focus-ring"
              data-install-app
              aria-label="Install app"
              ${canShowInstallButton() ? '' : 'hidden'}
            >
              ${Icon.render('download', { size: 17 })}
              <span class="install-btn-label">Install</span>
            </button>
            ${renderThemeToggle('topbar-theme-toggle', true)}
            <button id="search-open-btn" type="button" class="icon-btn focus-ring" aria-label="Open search">
              ${Icon.render('search', { size: 20 })}
            </button>
            <button id="notif-btn" type="button" class="icon-btn focus-ring" aria-label="Notifications">
              ${Icon.render('bell', { size: 20 })}
            </button>
            <button id="menu-open-btn" type="button" class="icon-btn focus-ring" aria-label="Open menu" aria-haspopup="menu" aria-expanded="false">
              ${Icon.render('menu', { size: 20 })}
            </button>
          </div>

          <div id="topbar-search" class="topbar-search" aria-hidden="true">
            <div class="topbar-search-input-wrap">
              <span class="field-input-icon" style="color:var(--gold-icon);">${Icon.render('search', { size: 20, active: true })}</span>
              <input
                id="global-search-input"
                type="search"
                class="topbar-search-input"
                placeholder="Search programs, Why Yajurvedh, or Yaju AI…"
                autocomplete="off"
                aria-label="Search Yajurvedh"
              />
            </div>
            <button id="search-close-btn" type="button" class="icon-btn focus-ring" aria-label="Close search">
              ${Icon.render('close', { size: 20 })}
            </button>
            <div id="search-results" class="search-results" hidden role="listbox" aria-label="Search results"></div>
          </div>
        </div>
      </header>

      <main id="main-content" class="page-main" tabindex="-1"></main>

      <!-- Mobile Bottom Navigation (< 768px) with dual-edge elastic Tab Pill -->
      <nav class="bottom-nav" aria-label="Primary navigation">
        <div class="bottom-nav-inner" id="bottom-nav" style="grid-template-columns:repeat(${navItems.length},1fr);">
          <span class="nav-pill-indicator" id="bottom-nav-indicator" aria-hidden="true"></span>
          ${bottomItems}
        </div>
      </nav>
    </div>
  `;

  bindShellInteractions(appRoot, activeRoute);
  return appRoot.querySelector('#main-content');
}

export function updateShellActiveNav(activeRoute, { immediate = false } = {}) {
  bottomTabPill?.setActive(activeRoute, { immediate });
  topTabPill?.setActive(activeRoute, { immediate });
}

function bindShellInteractions(appRoot, initialRoute) {
  bindThemeToggle(appRoot.querySelector('#topbar-theme-toggle'));
  const topInstallBtn = appRoot.querySelector('#topbar-install-btn');
  topInstallBtn?.addEventListener('click', () => triggerInstallPrompt(topInstallBtn));
  syncInstallButtons(appRoot);

  // Instantiate shared-layout Tab Pill controllers (mobile bottom + tablet/desktop top)
  bottomTabPill = createTabPill({
    navEl: appRoot.querySelector('#bottom-nav'),
    pillEl: appRoot.querySelector('#bottom-nav-indicator'),
    measureTarget: (el) => el.querySelector('.bottom-nav-content'),
    padX: TAB_PILL_TOKENS.padXMobile,
    getIconEl: (el) => el.querySelector('.nav-icon-wrap'),
  });

  topTabPill = createTabPill({
    navEl: appRoot.querySelector('#top-pill-nav'),
    pillEl: appRoot.querySelector('#top-pill-indicator'),
    measureTarget: (el) => el,
    padX: 0,
    getIconEl: (el) => el.querySelector('.top-pill-label'),
  });

  // Position immediately on first page load (no slide animation)
  requestAnimationFrame(() => updateShellActiveNav(initialRoute, { immediate: true }));

  const searchOpenBtn = appRoot.querySelector('#search-open-btn');
  const searchCloseBtn = appRoot.querySelector('#search-close-btn');
  const searchBar = appRoot.querySelector('#topbar-search');
  const searchInput = appRoot.querySelector('#global-search-input');
  const searchResults = appRoot.querySelector('#search-results');

  const renderResults = (query) => {
    const items = searchCatalog(query);
    if (!items.length) {
      searchResults.innerHTML = `<div style="padding:14px;font-size:13px;color:var(--muted);text-align:center;">No matches for “${escapeHtml(query)}”</div>`;
      return;
    }
    searchResults.innerHTML = items
      .map(
        (item) => `
      <button type="button" class="search-result-item focus-ring" data-go-route="${item.route}" role="option">
        <div style="display:flex;align-items:center;gap:12px;min-width:0;">
          <span style="color:var(--gold-icon);display:inline-flex;">${Icon.render(item.icon, { size: 18, active: true })}</span>
          <div style="min-width:0;">
            <div style="font-size:14px;font-weight:500;color:var(--text);">${escapeHtml(item.title)}</div>
            <div style="font-size:12px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(item.sub)}</div>
          </div>
        </div>
        <span class="badge-outline-gold" style="flex-shrink:0;">${escapeHtml(item.type)}</span>
      </button>`
      )
      .join('');

    searchResults.querySelectorAll('[data-go-route]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const dest = btn.getAttribute('data-go-route');
        closeSearch();
        window.location.hash = dest;
      });
    });

    staggerSearchResults(searchResults.querySelectorAll('.search-result-item'));
  };

  const openSearch = () => {
    searchBar.classList.add('is-open');
    searchBar.setAttribute('aria-hidden', 'false');
    animateSearchOpen(searchBar);
    searchResults.hidden = false;
    renderResults(searchInput.value);
    window.setTimeout(() => searchInput.focus(), 60);
  };

  const closeSearch = () => {
    searchResults.hidden = true;
    searchBar.setAttribute('aria-hidden', 'true');
    animateSearchClose(searchBar, () => {
      searchBar.classList.remove('is-open');
    });
  };

  searchOpenBtn?.addEventListener('click', openSearch);
  searchCloseBtn?.addEventListener('click', closeSearch);
  searchInput?.addEventListener('input', () => renderResults(searchInput.value));
  searchInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeSearch();
  });

  appRoot.querySelector('#notif-btn')?.addEventListener('click', (e) => {
    toggleMenu(e.currentTarget, 'notifications');
  });

  appRoot.querySelector('#menu-open-btn')?.addEventListener('click', (e) => {
    toggleMenu(e.currentTarget, 'menu');
  });
}

function toggleMenu(trigger, kind) {
  if (menuState.open && menuState.trigger === trigger) {
    dismissMenu();
    return;
  }
  dismissMenu(true);

  const backdrop = document.createElement('div');
  backdrop.className = 'origin-menu-backdrop';

  const menu = document.createElement('div');
  menu.className = 'origin-menu is-open';
  menu.setAttribute('role', 'menu');

  if (kind === 'notifications') {
    menu.innerHTML = `
      <div style="padding:10px 14px 6px;font-size:12px;font-weight:600;color:var(--gold-text);text-transform:uppercase;letter-spacing:0.08em;">Highlights</div>
      <button type="button" class="menu-item focus-ring" data-nav="#/services">
        ${Icon.render('graduation', { size: 18, active: true })}
        <div>
          <div style="font-size:13px;font-weight:500;">8 Programs Offered live</div>
          <div style="font-size:11px;color:var(--muted);">Boot Camp · AI &amp; Digital Literacy</div>
        </div>
      </button>
      <button type="button" class="menu-item focus-ring" data-nav="#/services">
        ${Icon.render('cpu', { size: 18 })}
        <div>
          <div style="font-size:13px;font-weight:500;">Yaju AI Enterprise Series</div>
          <div style="font-size:11px;color:var(--muted);">Yaju-San to Yaju-Kiev</div>
        </div>
      </button>
    `;
  } else {
    const isAdmin = (getUser().role || '') === 'Admin';
    menu.innerHTML = `
      <button type="button" class="menu-item focus-ring" data-nav="#/">${Icon.render('home', { size: 18 })}<span>Home</span></button>
      <button type="button" class="menu-item focus-ring" data-nav="#/services">${Icon.render('services', { size: 18 })}<span>Services &amp; Programs</span></button>
      ${isAdmin ? `<button type="button" class="menu-item focus-ring" data-nav="#/dashboard">${Icon.render('dashboard', { size: 18 })}<span>Dashboard</span></button>` : ''}
      <button type="button" class="menu-item focus-ring" data-nav="#/profile">${Icon.render('profile', { size: 18 })}<span>Profile &amp; Appearance</span></button>
      <div class="menu-divider"></div>
      <button type="button" class="menu-item focus-ring" data-nav="#/sign-up">${Icon.render('user', { size: 18 })}<span>Create account</span></button>
      <button type="button" class="menu-item focus-ring" data-nav="#/sign-in">${Icon.render('lock', { size: 18 })}<span>Sign in</span></button>
      <button type="button" class="menu-item focus-ring" data-nav="#/about">${Icon.render('compass', { size: 18 })}<span>About &amp; credits</span></button>
      ${canShowInstallButton() ? `<div class="menu-divider"></div><button type="button" class="menu-item focus-ring" id="menu-install-btn" data-install-app>${Icon.render('download', { size: 18, active: true })}<span>Install app</span></button>` : ''}
    `;
  }

  const rect = trigger.getBoundingClientRect();
  menu.style.top = `${Math.round(rect.bottom + 8)}px`;
  menu.style.right = `${Math.max(12, Math.round(window.innerWidth - rect.right))}px`;

  document.body.appendChild(backdrop);
  document.body.appendChild(menu);

  trigger.setAttribute('aria-expanded', 'true');
  openOriginMenu(menu, rect);

  const onKey = (e) => {
    if (e.key === 'Escape') dismissMenu();
  };
  document.addEventListener('keydown', onKey);
  backdrop.addEventListener('click', () => dismissMenu());

  menu.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-nav');
      dismissMenu();
      window.location.hash = target;
    });
  });

  menu.querySelector('#menu-install-btn')?.addEventListener('click', () => {
    dismissMenu();
    triggerInstallPrompt(trigger);
  });

  menuState = { open: true, el: menu, backdrop, trigger, onKey };
}

export function dismissMenu(immediate = false) {
  if (!menuState.open) return;
  const { el, backdrop, trigger, onKey } = menuState;
  menuState = { open: false, el: null, backdrop: null, trigger: null };
  if (onKey) document.removeEventListener('keydown', onKey);
  if (trigger) trigger.setAttribute('aria-expanded', 'false');

  if (immediate) {
    backdrop?.remove();
    el?.remove();
    return;
  }

  const rect = trigger?.getBoundingClientRect();
  closeOriginMenu(el, rect, () => {
    backdrop?.remove();
    el?.remove();
  });
}
