import { Icon } from './icons.js';
import { getUser } from '../auth.js';
import { searchCatalog } from '../data.js';
import { getUnreadCount, onNotificationsChange } from '../notifications-store.js';
import { escapeHtml } from './media.js';
import { createTabPill, TAB_PILL_TOKENS } from './tab-pill.js';
import { showNotificationsIsland } from './island-morph.js';
import {
  animateSearchOpen,
  animateSearchClose,
  staggerSearchResults,
} from '../motion/index.js';

const ALL_NAV_ITEMS = [
  { route: '/', label: 'Home', icon: 'home' },
  { route: '/services', label: 'Services', icon: 'services' },
  { route: '/booking-slots', label: 'Slots', icon: 'clipboard', allowedRoles: ['Candidate', 'Customer'] },
  { route: '/dashboard', label: 'Dashboard', icon: 'dashboard', adminOnly: true },
  { route: '/profile', label: 'Profile', icon: 'profile', badge: true },
];

function getVisibleNavItems() {
  const role = getUser().role || '';
  const isAdmin = role === 'Admin';
  return ALL_NAV_ITEMS.filter((item) => {
    if (item.adminOnly) return isAdmin;
    if (Array.isArray(item.allowedRoles)) return item.allowedRoles.includes(role);
    return true;
  });
}

let bottomTabPill = null;
let topTabPill = null;
let unsubNotif = null;

function syncProfileUnreadBadges(root = document) {
  const count = getUnreadCount();
  root.querySelectorAll('[data-profile-unread-badge]').forEach((badge) => {
    badge.textContent = count > 9 ? '9+' : String(count);
    badge.hidden = count <= 0;
    badge.setAttribute('aria-label', `${count} unread notification${count === 1 ? '' : 's'}`);
  });
}

export function renderAppShell(appRoot, activeRoute) {
  bottomTabPill?.destroy();
  topTabPill?.destroy();
  unsubNotif?.();
  bottomTabPill = null;
  topTabPill = null;
  unsubNotif = null;

  const navItems = getVisibleNavItems();
  const unread = getUnreadCount();
  const badgeText = unread > 9 ? '9+' : String(unread);

  const topPillItems = navItems.map((item) => {
    const active = item.route === activeRoute;
    const badgeHtml = item.badge
      ? `<span class="nav-unread-badge nav-unread-badge-top tabular-nums" data-profile-unread-badge ${unread > 0 ? '' : 'hidden'} aria-label="${unread} unread notifications">${badgeText}</span>`
      : '';
    return `
      <a
        href="#${item.route}"
        class="top-pill-item focus-ring ${active ? 'is-active' : ''}"
        data-nav-route="${item.route}"
        aria-label="${item.label}"
        ${active ? 'aria-current="page"' : ''}
      >
        <span class="top-pill-label">${item.label}${badgeHtml}</span>
      </a>
    `;
  }).join('');

  const bottomItems = navItems.map((item) => {
    const active = item.route === activeRoute;
    const badgeHtml = item.badge
      ? `<span class="nav-unread-badge tabular-nums" data-profile-unread-badge ${unread > 0 ? '' : 'hidden'} aria-label="${unread} unread notifications">${badgeText}</span>`
      : '';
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
            ${badgeHtml}
          </span>
          <span class="bottom-nav-label">${item.label}</span>
        </span>
      </a>
    `;
  }).join('');

  appRoot.innerHTML = `
    <div class="app-shell">
      <!-- Top App Bar: logo + wordmark left, search icon ONLY right, full safe-area clearance -->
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
            <button id="search-open-btn" type="button" class="icon-btn focus-ring" aria-label="Open search">
              ${Icon.render('search', { size: 20 })}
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

      <!-- Mobile Bottom Navigation (< 768px) with sliding Tab Pill and Profile unread badge -->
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
  unsubNotif = onNotificationsChange(() => syncProfileUnreadBadges(appRoot));

  // PART 3 — Tapping the Profile tab's notification badge plays the Island Morph
  appRoot.querySelectorAll('[data-profile-unread-badge]').forEach((badge) => {
    badge.style.pointerEvents = 'auto';
    badge.setAttribute('role', 'button');
    badge.setAttribute('tabindex', '0');
    badge.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      showNotificationsIsland();
    });
    badge.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        showNotificationsIsland();
      }
    });
  });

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
}

// Kept as a no-op export for router compatibility after removing top-bar menu
export function dismissMenu() {}
