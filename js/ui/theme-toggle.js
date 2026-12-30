import { Icon } from './icons.js';
import { getColorMode, toggleColorMode } from '../settings.js';
import { animateThemeToggle } from '../motion/index.js';

export function renderThemeToggle(id = 'theme-toggle-btn', compact = false) {
  const mode = getColorMode();
  const isLight = mode === 'light';
  return `
    <button
      type="button"
      id="${id}"
      class="theme-toggle ${compact ? 'theme-toggle-compact' : ''} focus-ring"
      role="switch"
      aria-checked="${isLight}"
      aria-label="Toggle light and dark theme"
      title="${isLight ? 'Switch to dark theme' : 'Switch to light theme'}"
      data-theme-toggle
    >
      <span class="theme-toggle-track-icon theme-toggle-moon" aria-hidden="true">${Icon.render('moon', { size: compact ? 14 : 16 })}</span>
      <span class="theme-toggle-track-icon theme-toggle-sun" aria-hidden="true">${Icon.render('sun', { size: compact ? 14 : 16 })}</span>
      <span class="theme-toggle-knob" aria-hidden="true">
        ${Icon.render(isLight ? 'sun' : 'moon', { size: compact ? 13 : 14 })}
      </span>
    </button>
  `;
}

export function syncAllThemeToggles() {
  const mode = getColorMode();
  const isLight = mode === 'light';
  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.setAttribute('aria-checked', String(isLight));
    btn.setAttribute('title', isLight ? 'Switch to dark theme' : 'Switch to light theme');
    const knob = btn.querySelector('.theme-toggle-knob');
    if (knob) {
      const compact = btn.classList.contains('theme-toggle-compact');
      knob.innerHTML = Icon.render(isLight ? 'sun' : 'moon', { size: compact ? 13 : 14 });
      animateThemeToggle(btn, isLight, compact);
    }
  });
}

export function bindThemeToggle(btn) {
  if (!btn) return;
  btn.addEventListener('click', () => {
    toggleColorMode();
    syncAllThemeToggles();
  });
}
