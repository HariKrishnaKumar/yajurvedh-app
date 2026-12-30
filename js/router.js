const routes = new Map();
let currentRoute = '/';
let cleanupFn = null;
let onRouteChangeCb = null;

export function registerRoute(path, handler) {
  routes.set(path, handler);
}

export function onRouteChange(cb) {
  onRouteChangeCb = cb;
}

export function getRoute() {
  const hash = window.location.hash || '#/';
  const clean = hash.replace(/^#/, '') || '/';
  const [pathname] = clean.split('?');
  return routes.has(pathname) ? pathname : '/';
}

export function navigate(path) {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  if (window.location.hash === `#${normalized}`) {
    renderCurrentRoute();
  } else {
    window.location.hash = `#${normalized}`;
  }
}

export function setActiveCleanup(fn) {
  cleanupFn = typeof fn === 'function' ? fn : null;
}

export function renderCurrentRoute() {
  if (cleanupFn) {
    try {
      cleanupFn();
    } catch {
      // ignore cleanup errors
    }
    cleanupFn = null;
  }

  currentRoute = getRoute();
  const handler = routes.get(currentRoute) || routes.get('/');
  if (onRouteChangeCb) onRouteChangeCb(currentRoute);
  if (handler) {
    const maybeCleanup = handler(currentRoute);
    if (typeof maybeCleanup === 'function') {
      cleanupFn = maybeCleanup;
    }
  }
  window.scrollTo({ top: 0, behavior: 'instant' });
}

export function startRouter() {
  window.addEventListener('hashchange', renderCurrentRoute);
  if (!window.location.hash) {
    window.location.hash = '#/';
  } else {
    renderCurrentRoute();
  }
}

export function getCurrentRoute() {
  return currentRoute;
}
