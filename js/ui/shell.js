import { Icon } from './icons.js';
import { searchCatalog } from '../data.js';
import { escapeHtml } from './media.js';
import { renderThemeToggle, bindThemeToggle } from './theme-toggle.js';
import {
  animateSearchOpen,
  animateSearchClose,
  staggerSearchResults,
  animateNavPill,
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

export function renderAppShell(appRoot, activeRoute) {
  const railItems = NAV_ITEMS.map((item) => {
    const active = item.route === activeRoute;
    return `
      <a href="#${item.route}" class="rail-item focus-ring ${active ? 'is-active' : ''}" data-nav-route="${item.route}" ${active ? 'aria-current="page"' : ''}>
        ${Icon.render(item.icon, { size: 20 })}
        <span class="rail-label">${item.label}</span>
      </a>
    `;
  }).join('');

  const tabletItems = NAV_ITEMS.map((item) => {
    const active = item.route === activeRoute;
    return `
      <a href="#${item.route}" class="tablet-nav-item focus-ring ${active ? 'is-active' : ''}" data-nav-route="${item.route}" ${active ? 'aria-current="page"' : ''}>
        <span>${item.label}</span>
      </a>
    `;
  }).join('');

  const bottomItems = NAV_ITEMS.map((item) => {
    const active = item.route === activeRoute;
    return `
      <a href="#${item.route}" class="bottom-nav-item focus-ring ${active ? 'is-active' : ''}" data-nav-route="${item.route}" ${active ? 'aria-current="page"' : ''}>
        <span class="nav-icon-wrap" style="display:inline-flex;">
          ${Icon.render(item.icon, { size: 22, active })}
        </span>
        <span class="bottom-nav-label">${item.label}</span>
      </a>
    `;
  }).join('');

  appRoot.innerHTML = `
    <div class="app-shell with-nav">
      <!-- Desktop / Wide Tablet Side Rail (>= 1024px) -->
      <aside id="side-rail" class="side-rail" aria-label="Sidebar navigation">
        <div>
          <div class="side-rail-brand">
            <a href="#/" class="topbar-brand focus-ring">
              <img src="./images/logo.webp" alt="Yajurvedh logo" class="yv-logo yv-logo-topbar" width="40" height="40" />
              <span class="yv-wordmark rail-label">YAJURVEDH</span>
            </a>
            <button id="rail-toggle-btn" type="button" class="icon-btn focus-ring" aria-label="Toggle navigation rail">
              ${Icon.render('caretRight', { size: 18 })}
            </button>
          </div>
          <nav class="side-rail-nav" aria-label="Primary navigation">
            ${railItems}
          </nav>
        </div>
        <div class="rail-footer rail-label">
          <a href="#/about" class="focus-ring" style="display:inline-flex;align-items:center;gap:8px;color:var(--muted);">
            ${Icon.render('compass', { size: 16 })}
            <span>About &amp; credits</span>
          </a>
          <div style="margin-top:6px;opacity:0.75;">Yajurvedh PWA · v2.4.0</div>
        </div>
      </aside>

      <div class="shell-main-col">
        <!-- Top App Bar -->
        <header class="topbar">
          <div class="topbar-inner">
            <a href="#/" class="topbar-brand focus-ring">
              <img src="./images/logo.webp" alt="Yajurvedh logo" class="yv-logo yv-logo-topbar" width="40" height="40" />
              <span class="yv-wordmark">YAJURVEDH</span>
            </a>

            <!-- Tablet Segmented Pill Bar (744–1023px) -->
            <nav class="tablet-nav-pill-bar" id="tablet-nav" aria-label="Primary navigation">
              <span class="tablet-nav-pill-indicator" id="tablet-nav-indicator" aria-hidden="true"></span>
              ${tabletItems}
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
      </div>

      <!-- Mobile Bottom Navigation (always shows text labels) -->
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

export function updateShellActiveNav(activeRoute) {
  const index = Math.max(0, NAV_ITEMS.findIndex((item) => item.route === activeRoute));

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

  const bottomNav = document.getElementById('bottom-nav');
  const bottomInd = document.getElementById('bottom-nav-indicator');
  if (bottomNav && bottomInd) {
    const items = bottomNav.querySelectorAll('.bottom-nav-item');
    const activeItem = items[index];
    if (activeItem) {
      animateNavPill(bottomInd, index * (bottomNav.clientWidth / 4), activeItem.querySelector('.nav-icon-wrap'));
    }
  }

  const tabletNav = document.getElementById('tablet-nav');
  const tabletInd = document.getElementById('tablet-nav-indicator');
  if (tabletNav && tabletInd) {
    const items = tabletNav.querySelectorAll('.tablet-nav-item');
    const activeItem = items[index];
    if (activeItem && activeItem.offsetWidth > 0) {
      tabletInd.style.width = `${activeItem.offsetWidth}px`;
      animateNavPill(tabletInd, activeItem.offsetLeft, null);
    }
  }
}

function bindShellInteractions(appRoot) {
  bindThemeToggle(appRoot.querySelector('#topbar-theme-toggle'));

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

  appRoot.querySelector('#rail-toggle-btn')?.addEventListener('click', () => {
    appRoot.querySelector('#side-rail')?.classList.toggle('is-collapsed');
  });

  appRoot.querySelector('#notif-btn')?.addEventListener('click', (e) => {
    toggleMenu(e.currentTarget, 'notifications');
  });

  appRoot.querySelector('#menu-open-btn')?.addEventListener('click', (e) => {
    toggleMenu(e.currentTarget, 'menu');
  });

  const syncNavIndicators = () =>
    updateShellActiveNav(window.location.hash.replace(/^#/, '').split('?')[0] || '/');
  syncNavIndicators();
  requestAnimationFrame(syncNavIndicators);
  window.addEventListener('resize', syncNavIndicators);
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
