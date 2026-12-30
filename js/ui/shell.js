import { Icon } from './icons.js';
import { searchCatalog } from '../data.js';
import { escapeHtml } from './media.js';
import { renderThemeToggle, bindThemeToggle } from './theme-toggle.js';
import {
  animateSearchOpen,
  animateSearchClose,
  staggerSearchResults,
  animateNavPill,
  animateActiveTabPress,
  openOriginMenu,
  closeOriginMenu,
} from '../motion/index.js';

const NAV_ITEMS = [
  { route: '/', label: 'Home', icon: 'home' },
  { route: '/services', label: 'Services', icon: 'services' },
  { route: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { route: '/profile', label: 'Profile', icon: 'profile' },
];

let menuState = { open: false, el: null, backdrop: null, trigger: null };
let hasMountedNav = false;

export function renderAppShell(appRoot, activeRoute) {
  hasMountedNav = false;

  const topPillItems = NAV_ITEMS.map((item) => {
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

  const bottomItems = NAV_ITEMS.map((item) => {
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
      <!-- Top App Bar (at >= 768px holds the shared-layout horizontal pill nav bar) -->
      <header class="topbar">
        <div class="topbar-inner">
          <a href="#/" class="topbar-brand focus-ring">
            <img src="./images/logo.webp" alt="Yajurvedh logo" class="yv-logo yv-logo-topbar" width="40" height="40" />
            <span class="yv-wordmark">YAJURVEDH</span>
          </a>

          <!-- Tablet & Desktop Horizontal Pill Group (>= 768px) -->
          <nav class="top-pill-nav" id="top-pill-nav" aria-label="Primary navigation">
            <span class="top-pill-indicator" id="top-pill-indicator" aria-hidden="true"></span>
            ${topPillItems}
          </nav>

          <div class="topbar-actions">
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

          <!-- Expandable Search Overlay (280ms ease-out morph) -->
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

      <!-- Mobile Bottom Navigation (< 768px, 68px + safe-area, single gold pill 40px tall) -->
      <nav class="bottom-nav" aria-label="Primary navigation">
        <div class="bottom-nav-inner" id="bottom-nav">
          <span class="nav-pill-indicator" id="bottom-nav-indicator" aria-hidden="true"></span>
          ${bottomItems}
        </div>
      </nav>
    </div>
  `;

  bindShellInteractions(appRoot, activeRoute);
  return appRoot.querySelector('#main-content');
}

function measureAndMovePills(activeRoute, { immediate = false } = {}) {
  const index = Math.max(0, NAV_ITEMS.findIndex((item) => item.route === activeRoute));

  // Mobile bottom nav pill: height 40px, width fits content (icon + label) + 12px horizontal padding each side
  const bottomNav = document.getElementById('bottom-nav');
  const bottomInd = document.getElementById('bottom-nav-indicator');
  if (bottomNav && bottomInd) {
    const items = bottomNav.querySelectorAll('.bottom-nav-item');
    const activeItem = items[index];
    const content = activeItem?.querySelector('.bottom-nav-content');
    if (activeItem && content && bottomNav.offsetWidth > 0) {
      const navRect = bottomNav.getBoundingClientRect();
      const contentRect = content.getBoundingClientRect();
      const padX = 12;
      const pillW = Math.round(contentRect.width + padX * 2);
      const pillX = Math.round(contentRect.left - navRect.left - padX);
      animateNavPill(
        bottomInd,
        pillX,
        immediate ? null : activeItem.querySelector('.nav-icon-wrap'),
        { widthPx: pillW, immediate }
      );
    }
  }

  // Desktop & tablet top pill: height 36px, width matches tab label box
  const topNav = document.getElementById('top-pill-nav');
  const topInd = document.getElementById('top-pill-indicator');
  if (topNav && topInd) {
    const items = topNav.querySelectorAll('.top-pill-item');
    const activeItem = items[index];
    if (activeItem && topNav.offsetWidth > 0) {
      const navRect = topNav.getBoundingClientRect();
      const itemRect = activeItem.getBoundingClientRect();
      const pillW = Math.round(itemRect.width);
      const pillX = Math.round(itemRect.left - navRect.left);
      animateNavPill(topInd, pillX, null, { widthPx: pillW, immediate });
    }
  }
}

export function updateShellActiveNav(activeRoute, { immediate = false } = {}) {
  const shouldSnap = immediate || !hasMountedNav;

  document.querySelectorAll('[data-nav-route]').forEach((el) => {
    const isMatch = el.getAttribute('data-nav-route') === activeRoute;
    el.classList.toggle('is-active', isMatch);
    if (isMatch) el.setAttribute('aria-current', 'page');
    else el.removeAttribute('aria-current');
    if (el.classList.contains('bottom-nav-item')) {
      const svg = el.querySelector('svg[data-icon-name]');
      if (svg) svg.classList.toggle('yv-icon-active', isMatch);
    }
  });

  measureAndMovePills(activeRoute, { immediate: shouldSnap });
  hasMountedNav = true;
}

function bindNavKeyboardAndPress(navContainer) {
  if (!navContainer) return;
  const links = () => Array.from(navContainer.querySelectorAll('a[data-nav-route]'));

  navContainer.addEventListener('keydown', (e) => {
    const list = links();
    const idx = list.indexOf(document.activeElement);
    if (idx === -1) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      list[(idx + 1) % list.length].focus();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      list[(idx - 1 + list.length) % list.length].focus();
    }
  });

  links().forEach((link) => {
    link.addEventListener('click', () => {
      const current = window.location.hash.replace(/^#/, '').split('?')[0] || '/';
      const target = link.getAttribute('data-nav-route');
      if (target === current) {
        const iconWrap = link.querySelector('.nav-icon-wrap') || link.querySelector('.top-pill-label');
        animateActiveTabPress(iconWrap);
      }
    });
  });
}

function bindShellInteractions(appRoot, initialRoute) {
  bindThemeToggle(appRoot.querySelector('#topbar-theme-toggle'));
  bindNavKeyboardAndPress(appRoot.querySelector('#bottom-nav'));
  bindNavKeyboardAndPress(appRoot.querySelector('#top-pill-nav'));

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

  // Position pill immediately on first load (NO slide animation)
  requestAnimationFrame(() => updateShellActiveNav(initialRoute, { immediate: true }));
  // Re-measure cleanly on resize / rotation WITHOUT animating
  const snapOnResize = () => {
    const cur = window.location.hash.replace(/^#/, '').split('?')[0] || '/';
    measureAndMovePills(cur, { immediate: true });
  };
  window.addEventListener('resize', snapOnResize);
  window.addEventListener('orientationchange', snapOnResize);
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
    menu.innerHTML = `
      <button type="button" class="menu-item focus-ring" data-nav="#/">${Icon.render('home', { size: 18 })}<span>Home</span></button>
      <button type="button" class="menu-item focus-ring" data-nav="#/services">${Icon.render('services', { size: 18 })}<span>Services &amp; Programs</span></button>
      <button type="button" class="menu-item focus-ring" data-nav="#/dashboard">${Icon.render('dashboard', { size: 18 })}<span>Dashboard</span></button>
      <button type="button" class="menu-item focus-ring" data-nav="#/profile">${Icon.render('profile', { size: 18 })}<span>Profile &amp; Appearance</span></button>
      <div class="menu-divider"></div>
      <button type="button" class="menu-item focus-ring" data-nav="#/sign-up">${Icon.render('user', { size: 18 })}<span>Create account</span></button>
      <button type="button" class="menu-item focus-ring" data-nav="#/sign-in">${Icon.render('lock', { size: 18 })}<span>Sign in</span></button>
      <button type="button" class="menu-item focus-ring" data-nav="#/about">${Icon.render('compass', { size: 18 })}<span>About &amp; credits</span></button>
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
