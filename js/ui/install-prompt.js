import { animate as motionAnimate } from 'motion';
import { isReducedMotion } from '../settings.js';
import { Icon } from './icons.js';
import { showToast } from './toast.js';

let initialized = false;
let deferredPrompt = null;
let installed = false;
let guideBackdrop = null;

function isStandaloneMode() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.navigator?.standalone === true
  );
}

function isIosDevice() {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return (
    /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

export function canShowInstallButton() {
  return !installed && !isStandaloneMode();
}

export function syncInstallButtons(root = document) {
  const show = canShowInstallButton();
  root.querySelectorAll('[data-install-app]').forEach((el) => {
    el.hidden = !show;
  });
}

export function initInstallPrompt() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;
  installed = isStandaloneMode();

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    syncInstallButtons();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    installed = true;
    closeInstallGuide();
    syncInstallButtons();
    showToast('Yajurvedh installed to your device');
  });

  window.matchMedia?.('(display-mode: standalone)').addEventListener?.('change', (e) => {
    if (e.matches) {
      installed = true;
      syncInstallButtons();
    }
  });
}

function closeInstallGuide(returnFocusEl = null) {
  if (!guideBackdrop) return;
  const el = guideBackdrop;
  guideBackdrop = null;
  document.removeEventListener('keydown', el._onKey);

  if (isReducedMotion()) {
    el.remove();
    returnFocusEl?.focus?.();
    return;
  }
  const ctrl = motionAnimate(el, { opacity: [1, 0] }, { duration: 0.16, ease: 'ease-in' });
  Promise.resolve(ctrl?.finished).then(() => {
    el.remove();
    returnFocusEl?.focus?.();
  });
}

function openInstallGuide(returnFocusEl = null) {
  closeInstallGuide();

  const ios = isIosDevice();
  const title = ios ? 'Install Yajurvedh on iPhone / iPad' : 'Install Yajurvedh';
  const stepsHtml = ios
    ? `
      <ol class="install-steps">
        <li><span class="install-step-num">1</span><span>Tap the <strong>Share</strong> icon in Safari’s toolbar.</span></li>
        <li><span class="install-step-num">2</span><span>Scroll down and tap <strong>Add to Home Screen</strong>.</span></li>
        <li><span class="install-step-num">3</span><span>Tap <strong>Add</strong> in the top right corner to launch Yajurvedh like an app.</span></li>
      </ol>`
    : `
      <ol class="install-steps">
        <li><span class="install-step-num">1</span><span>Open your browser’s address bar or menu (<strong>⋮</strong> / <strong>⋯</strong>).</span></li>
        <li><span class="install-step-num">2</span><span>Select <strong>Install Yajurvedh</strong> or <strong>Add to Home Screen</strong>.</span></li>
        <li><span class="install-step-num">3</span><span>Confirm to keep Yajurvedh ready offline with fast app launch.</span></li>
      </ol>`;

  const backdrop = document.createElement('div');
  backdrop.className = 'booking-confirm-backdrop install-guide-backdrop';
  backdrop.innerHTML = `
    <div class="booking-confirm-sheet install-guide-sheet yv-card" role="dialog" aria-modal="true" aria-labelledby="install-guide-title">
      <div class="worker-sheet-head">
        <h2 id="install-guide-title" class="font-display" style="font-size:19px;font-weight:700;">${title}</h2>
        <button type="button" class="icon-btn focus-ring" id="install-guide-close-x" aria-label="Close install instructions">
          ${Icon.render('close', { size: 20 })}
        </button>
      </div>
      ${stepsHtml}
      <button type="button" class="btn-gold focus-ring" id="install-guide-ok" style="width:100%;min-height:46px;">Got it</button>
    </div>
  `;

  const onKey = (e) => {
    if (e.key === 'Escape') closeInstallGuide(returnFocusEl);
  };
  backdrop._onKey = onKey;
  document.addEventListener('keydown', onKey);

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeInstallGuide(returnFocusEl);
  });
  backdrop.querySelector('#install-guide-close-x')?.addEventListener('click', () => closeInstallGuide(returnFocusEl));
  backdrop.querySelector('#install-guide-ok')?.addEventListener('click', () => closeInstallGuide(returnFocusEl));

  document.body.appendChild(backdrop);
  guideBackdrop = backdrop;

  if (isReducedMotion()) {
    backdrop.style.opacity = '1';
  } else {
    motionAnimate(backdrop, { opacity: [0, 1] }, { duration: 0.18, ease: 'ease-out' });
  }
  window.setTimeout(() => backdrop.querySelector('#install-guide-ok')?.focus(), 20);
}

export async function triggerInstallPrompt(triggerEl = null) {
  if (installed || isStandaloneMode()) {
    showToast('Yajurvedh is already installed');
    syncInstallButtons();
    return;
  }

  if (deferredPrompt) {
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      deferredPrompt = null;
      if (choice?.outcome === 'accepted') {
        installed = true;
        syncInstallButtons();
      } else {
        showToast('Install dismissed — you can install anytime from the menu');
      }
      return;
    } catch {
      deferredPrompt = null;
    }
  }

  openInstallGuide(triggerEl);
}
