import { animate as motionAnimate, spring as motionSpring } from 'motion';
import { getColorMode, setColorMode, isReducedMotion } from '../settings.js';
import { Icon } from './icons.js';

const RIBBON_SPRING = { type: motionSpring, stiffness: 300, damping: 26 };

export function renderPreviewThemeSwitch(id = 'preview-theme-switch') {
  const mode = getColorMode();
  const isDark = mode === 'dark';
  const ariaLabel = isDark ? 'Switch to light theme' : 'Switch to dark theme';

  return `
    <button
      id="${id}"
      type="button"
      role="switch"
      class="preview-theme-switch focus-ring"
      aria-checked="${isDark}"
      aria-label="${ariaLabel}"
      data-current-theme="${mode}"
    >
      <span class="preview-theme-track-icon preview-theme-sun" aria-hidden="true">
        ${Icon.render('sun', { size: 14 })}
      </span>
      <span class="preview-theme-track-icon preview-theme-moon" aria-hidden="true">
        ${Icon.render('moon', { size: 14 })}
      </span>
      <span class="preview-theme-knob" aria-hidden="true"></span>
    </button>
  `;
}

function syncSwitchAttrs(btnEl, mode) {
  const isDark = mode === 'dark';
  btnEl.setAttribute('aria-checked', String(isDark));
  btnEl.setAttribute('aria-label', isDark ? 'Switch to light theme' : 'Switch to dark theme');
  btnEl.setAttribute('data-current-theme', mode);
}

function playSatinRibbonSequence(toolbarEl, nextMode, onThemeSwap) {
  return new Promise((resolve) => {
    const existing = toolbarEl.querySelector('.satin-ribbon-host');
    existing?.remove();

    const host = document.createElement('div');
    host.className = 'satin-ribbon-host';
    host.setAttribute('aria-hidden', 'true');
    host.innerHTML = `
      <div class="satin-ribbon-band">
        <span class="satin-ribbon-half satin-ribbon-left"></span>
        <span class="satin-ribbon-half satin-ribbon-right"></span>
        <span class="satin-ribbon-sheen"></span>
      </div>
    `;
    toolbarEl.appendChild(host);

    const band = host.querySelector('.satin-ribbon-band');
    const left = host.querySelector('.satin-ribbon-left');
    const right = host.querySelector('.satin-ribbon-right');
    const sheen = host.querySelector('.satin-ribbon-sheen');

    // Phase 1 (0 -> 100ms): both ends appear simultaneously and meet at center
    motionAnimate(
      left,
      { opacity: [0, 1], transform: ['scaleX(0)', 'scaleX(1)'] },
      { duration: 0.1, ease: [0.2, 0, 0, 1] }
    );
    motionAnimate(
      right,
      { opacity: [0, 1], transform: ['scaleX(0)', 'scaleX(1)'] },
      { duration: 0.1, ease: [0.2, 0, 0, 1] }
    );

    // Phase 2 (100 -> 400ms): twist horizontally 0deg -> 180deg (spring 300/26) + single-pass sheen sweep
    const twistTimer = window.setTimeout(() => {
      motionAnimate(
        band,
        { transform: ['rotateX(0deg)', 'rotateX(180deg)'] },
        RIBBON_SPRING
      );
      motionAnimate(
        sheen,
        { transform: ['translateX(-110%)', 'translateX(110%)'], opacity: [0, 0.95, 0] },
        { duration: 0.3, ease: [0.4, 0, 0.2, 1] }
      );
    }, 100);

    // Phase 3 (~150ms into twist = 250ms total): swap theme variables & sync preview iframes
    const swapTimer = window.setTimeout(() => {
      setColorMode(nextMode);
      onThemeSwap?.(nextMode);
    }, 250);

    // Phase 4 (400 -> 650ms): unfold and fade out over 250ms (~700ms total cleanup)
    const fadeTimer = window.setTimeout(() => {
      const fadeCtrl = motionAnimate(
        band,
        { opacity: [1, 0], transform: ['rotateX(180deg) scaleY(1)', 'rotateX(180deg) scaleY(0.15)'] },
        { duration: 0.25, ease: 'ease-out' }
      );
      Promise.resolve(fadeCtrl?.finished).then(() => {
        host.remove();
        resolve();
      });
    }, 400);

    // Hard safety cleanup strictly under 800ms
    window.setTimeout(() => {
      window.clearTimeout(twistTimer);
      window.clearTimeout(swapTimer);
      window.clearTimeout(fadeTimer);
      if (host.isConnected) host.remove();
      resolve();
    }, 760);
  });
}

export function bindPreviewThemeSwitch(btnEl, { toolbarEl, onThemeSwap } = {}) {
  if (!btnEl) return () => {};
  const knob = btnEl.querySelector('.preview-theme-knob');
  let animating = false;

  const positionKnob = (mode, { animate = true } = {}) => {
    if (!knob) return;
    const targetX = mode === 'dark' ? 34 : 0;
    if (!animate) {
      knob.style.transform = `translateX(${targetX}px)`;
      return;
    }
    const prevX = mode === 'dark' ? 0 : 34;
    if (isReducedMotion()) {
      // Reduced motion: no squash, just a clean 120ms slide
      motionAnimate(
        knob,
        { transform: [`translateX(${prevX}px)`, `translateX(${targetX}px)`] },
        { duration: 0.12, ease: 'ease-out' }
      );
      return;
    }
    // PART 8 — Liquid drop stretch along travel direction & squash across it
    const midX = (prevX + targetX) / 2;
    motionAnimate(
      knob,
      {
        transform: [
          `translateX(${prevX}px) scaleX(1) scaleY(1)`,
          `translateX(${midX}px) scaleX(1.24) scaleY(0.82)`,
          `translateX(${targetX}px) scaleX(1) scaleY(1)`,
        ],
      },
      { type: motionSpring, stiffness: 380, damping: 26, duration: 0.28 }
    );
  };

  // Position knob accurately on initial mount (no animation)
  positionKnob(getColorMode(), { animate: false });
  syncSwitchAttrs(btnEl, getColorMode());

  const onClick = async () => {
    if (animating) return;
    animating = true;

    const nextMode = getColorMode() === 'dark' ? 'light' : 'dark';
    syncSwitchAttrs(btnEl, nextMode);
    positionKnob(nextMode, { animate: true });

    if (isReducedMotion() || !toolbarEl) {
      // Reduced motion: skip ribbon, 200ms cross-fade on page background
      const shell = toolbarEl?.closest('.preview-shell');
      if (shell) {
        shell.style.transition = 'background-color 200ms ease-out';
      }
      setColorMode(nextMode);
      onThemeSwap?.(nextMode);
      window.setTimeout(() => {
        if (shell) shell.style.transition = '';
        animating = false;
      }, 210);
      return;
    }

    await playSatinRibbonSequence(toolbarEl, nextMode, onThemeSwap);
    animating = false;
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick();
    }
  };

  btnEl.addEventListener('click', onClick);
  btnEl.addEventListener('keydown', onKeyDown);
  return () => {
    btnEl.removeEventListener('click', onClick);
    btnEl.removeEventListener('keydown', onKeyDown);
  };
}
