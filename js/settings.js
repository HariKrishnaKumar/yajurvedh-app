const STORAGE_KEY = 'yv:appearance';
const THEME_KEY = 'yv:theme';
const FILM_GRAIN_KEY = 'yv:filmGrain';

const DEFAULTS = {
  theme: 'modern',       // 'classic' | 'modern' | 'minimal' (geometry style)
  iconPack: 'phosphor',  // 'phosphor' | 'lucide' | 'material' | 'tabler' | 'ionicons'
  fontFamily: 'Poppins', // 'Poppins' | 'Playfair Display' | 'Space Grotesk' | 'Fraunces' | 'Manrope'
  reduceMotion: false,
  compact: false,
};

let current = load();
let colorMode = loadColorMode(); // 'dark' | 'light'
let filmGrain = loadFilmGrain(); // boolean, default false
const listeners = new Set();
const themeListeners = new Set();
let manifestBlobUrl = null;

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULTS };
    const parsed = JSON.parse(raw);
    return {
      theme: ['classic', 'modern', 'minimal'].includes(parsed.theme) ? parsed.theme : DEFAULTS.theme,
      iconPack: ['phosphor', 'lucide', 'material', 'tabler', 'ionicons'].includes(parsed.iconPack) ? parsed.iconPack : DEFAULTS.iconPack,
      fontFamily: ['Poppins', 'Playfair Display', 'Space Grotesk', 'Fraunces', 'Manrope'].includes(parsed.fontFamily) ? parsed.fontFamily : DEFAULTS.fontFamily,
      reduceMotion: Boolean(parsed.reduceMotion),
      compact: Boolean(parsed.compact),
    };
  } catch {
    return { ...DEFAULTS };
  }
}

function loadColorMode() {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === 'light' || stored === 'dark') return stored;
  } catch {
    // ignore
  }
  // On first visit, follow device setting (prefers-color-scheme), defaulting to dark
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }
  return 'dark';
}

function loadFilmGrain() {
  try {
    return localStorage.getItem(FILM_GRAIN_KEY) === 'true';
  } catch {
    return false;
  }
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  } catch {
    // ignore storage quota errors
  }
}

export function getSettings() {
  return { ...current };
}

export function updateSettings(patch) {
  current = { ...current, ...patch };
  save();
  applySettingsToDom();
  listeners.forEach((fn) => fn(getSettings()));
  return getSettings();
}

export function onSettingsChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getColorMode() {
  return colorMode;
}

export function setColorMode(mode) {
  const next = mode === 'light' ? 'light' : 'dark';
  colorMode = next;
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    // ignore
  }
  applyColorModeToDom();
  themeListeners.forEach((fn) => fn(next));
  return next;
}

export function toggleColorMode() {
  return setColorMode(colorMode === 'dark' ? 'light' : 'dark');
}

export function onColorModeChange(fn) {
  themeListeners.add(fn);
  return () => themeListeners.delete(fn);
}

export function isReducedMotion() {
  const sys = typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false;
  return Boolean(current.reduceMotion || sys);
}

export function applyColorModeToDom() {
  const root = document.documentElement;
  root.setAttribute('data-theme', colorMode);
  root.classList.toggle('dark', colorMode === 'dark');
  root.classList.toggle('light', colorMode === 'light');

  const themeHex = colorMode === 'light' ? '#F7F8FA' : '#0B0F14';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', themeHex);
  }

  // Update runtime web manifest theme_color & background_color cleanly
  const link = document.querySelector('link[rel="manifest"]');
  if (link && typeof Blob !== 'undefined' && typeof URL !== 'undefined') {
    const manifestObj = {
      name: 'Yajurvedh',
      short_name: 'Yajurvedh',
      description: 'Next gen, Built-to-last, Values-driven HR Enterprise',
      start_url: './',
      scope: './',
      display: 'standalone',
      orientation: 'any',
      background_color: themeHex,
      theme_color: themeHex,
      icons: [
        { src: new URL('./icons/icon-192.png', location.href).href, sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: new URL('./icons/icon-512.png', location.href).href, sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: new URL('./icons/icon-maskable-512.png', location.href).href, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    };
    const nextUrl = URL.createObjectURL(new Blob([JSON.stringify(manifestObj)], { type: 'application/manifest+json' }));
    if (manifestBlobUrl) URL.revokeObjectURL(manifestBlobUrl);
    manifestBlobUrl = nextUrl;
    link.setAttribute('href', nextUrl);
  }
}

export function isFilmGrainEnabled() {
  return Boolean(filmGrain);
}

export function setFilmGrain(enabled) {
  filmGrain = Boolean(enabled);
  try {
    localStorage.setItem(FILM_GRAIN_KEY, String(filmGrain));
  } catch {
    // ignore
  }
  applyFilmGrainToDom();
  return filmGrain;
}

export function applyFilmGrainToDom() {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  document.body?.classList.toggle('film-grain-on', filmGrain);
  root.classList.toggle('film-grain-on', filmGrain);
  document.body?.classList.toggle('film-grain-paused', document.visibilityState === 'hidden');
}

export function initFilmGrainVisibility() {
  if (typeof document === 'undefined') return;
  applyFilmGrainToDom();
  document.addEventListener('visibilitychange', () => {
    document.body?.classList.toggle('film-grain-paused', document.visibilityState === 'hidden');
  });
}

export function applySettingsToDom() {
  const root = document.documentElement;
  // Separate style geometry from color mode so [data-theme="light"] / :root handle polarity cleanly
  root.setAttribute('data-style', current.theme);
  root.classList.toggle('reduce-motion', current.reduceMotion);
  root.classList.toggle('compact-layout', current.compact);
  applyColorModeToDom();
  applyFilmGrainToDom();
}
