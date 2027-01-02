import { applySettingsToDom, getSettings, setColorMode, initFilmGrainVisibility } from './settings.js';
import { getUser } from './auth.js';
import { applyFontFamily } from './ui/fonts.js';
import { registerRoute, startRouter, setActiveCleanup, renderCurrentRoute } from './router.js';
import { renderAppShell, updateShellActiveNav, dismissMenu } from './ui/shell.js';
import { initInstallPrompt } from './ui/install-prompt.js';
import { initSafeArea } from './ui/safe-area.js';
import { initIsland } from './ui/island-morph.js';
import { animatePageEnter } from './motion/index.js';
import { renderHomePage } from './ui/pages/home.js';
import { renderServicesPage } from './ui/pages/services.js';
import { renderBookCoursePage } from './ui/pages/book.js';
import { renderBookingSlotsPage } from './ui/pages/booking-slots.js';
import { renderDashboardPage } from './ui/pages/dashboard.js';
import { renderSignUpPage, renderSignInPage } from './ui/pages/auth-pages.js';
import { renderAboutPage } from './ui/pages/about.js';

const appRoot = document.getElementById('app');
const isIframePreview = new URLSearchParams(window.location.search).get('preview') === '1';
const desktopMQ = window.matchMedia ? window.matchMedia('(min-width: 1024px)') : null;

let shellMounted = false;
let mainEl = null;
let lastShellRole = null;
let routerStarted = false;
let previewCleanup = null;
let previewModeActive = false;

function ensureShell(route) {
  dismissMenu(true);
  const role = getUser().role || '';
  if (!shellMounted || lastShellRole !== role || !appRoot.querySelector('.app-shell')) {
    mainEl = renderAppShell(appRoot, route);
    shellMounted = true;
    lastShellRole = role;
  } else {
    updateShellActiveNav(route);
  }
  return mainEl;
}

function mountAuth(renderer) {
  dismissMenu(true);
  shellMounted = false;
  mainEl = null;
  const cleanup = renderer(appRoot);
  animatePageEnter(appRoot.firstElementChild);
  return cleanup;
}

// 1. Apply persisted appearance, film grain visibility listener, safe-area fallbacks, light/dark polarity, and PWA install listener
applySettingsToDom();
initFilmGrainVisibility();
applyFontFamily(getSettings().fontFamily);
initSafeArea();
initInstallPrompt();
initIsland();

// 2. Register routes (Profile Appearance page is dynamically code-split)
registerRoute('/', () => {
  const el = ensureShell('/');
  const cleanup = renderHomePage(el);
  animatePageEnter(el);
  return cleanup;
});

registerRoute('/services', () => {
  const el = ensureShell('/services');
  const cleanup = renderServicesPage(el);
  animatePageEnter(el);
  return cleanup;
});

registerRoute('/book', () => {
  const el = ensureShell('/services');
  const cleanup = renderBookCoursePage(el);
  animatePageEnter(el);
  return cleanup;
});

registerRoute('/booking-slots', () => {
  const canView = ['Candidate', 'Customer'].includes(getUser().role || '');
  const el = ensureShell(canView ? '/booking-slots' : '');
  const cleanup = renderBookingSlotsPage(el);
  animatePageEnter(el);
  return cleanup;
});

registerRoute('/dashboard', () => {
  const isAdmin = (getUser().role || '') === 'Admin';
  const el = ensureShell(isAdmin ? '/dashboard' : '');
  const cleanup = renderDashboardPage(el);
  animatePageEnter(el);
  return cleanup;
});

registerRoute('/profile', () => {
  const el = ensureShell('/profile');
  el.innerHTML = `<div class="yv-card yv-card-pad" style="display:flex;align-items:center;gap:12px;"><div class="skeleton" style="width:100%;height:120px;"></div></div>`;
  let cancelled = false;
  import('./ui/pages/profile.js').then(({ renderProfilePage }) => {
    if (cancelled) return;
    const cleanup = renderProfilePage(el);
    animatePageEnter(el);
    if (typeof cleanup === 'function') setActiveCleanup(cleanup);
  });
  return () => {
    cancelled = true;
  };
});

registerRoute('/about', () => {
  const el = ensureShell('/profile');
  renderAboutPage(el);
  animatePageEnter(el);
});

registerRoute('/sign-up', () => mountAuth(renderSignUpPage));
registerRoute('/sign-in', () => mountAuth(renderSignInPage));

// 3. Register Service Worker for offline PWA support
if ('serviceWorker' in navigator && window.location.protocol.startsWith('http') && !isIframePreview) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // ignore SW registration failure in restricted environments
    });
  });
}

// 4. Switch cleanly between Desktop Device Preview (>=1024px) and normal mobile/tablet app
async function syncViewportMode() {
  const shouldUsePreview = !isIframePreview && Boolean(desktopMQ?.matches);

  if (shouldUsePreview) {
    if (previewModeActive) return;
    previewModeActive = true;
    shellMounted = false;
    mainEl = null;
    dismissMenu(true);
    setActiveCleanup(null);
    document.body.classList.add('is-device-preview');
    const { mountDevicePreview } = await import('./ui/device-preview.js');
    // Guard against rapid resize while chunk was loading
    if (!previewModeActive) return;
    previewCleanup = mountDevicePreview(appRoot);
  } else {
    if (previewModeActive) {
      previewModeActive = false;
      previewCleanup?.();
      previewCleanup = null;
      document.body.classList.remove('is-device-preview');
    }
    if (!routerStarted) {
      routerStarted = true;
      startRouter();
    } else {
      shellMounted = false;
      mainEl = null;
      renderCurrentRoute();
    }
  }
}

syncViewportMode();
desktopMQ?.addEventListener?.('change', syncViewportMode);

// Sync theme live inside Desktop Device Preview iframes without reload
if (isIframePreview) {
  window.addEventListener('message', (e) => {
    if (e.data && e.data.type === 'yv:theme' && (e.data.mode === 'light' || e.data.mode === 'dark')) {
      setColorMode(e.data.mode);
    }
  });
}
