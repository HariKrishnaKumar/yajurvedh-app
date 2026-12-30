import { isReducedMotion } from '../settings.js';

export function showToast(message, duration = 2200) {
  const region = document.getElementById('toast-region');
  if (!region) return;

  // Replace any existing toast so rapid setting changes never stack
  region.innerHTML = '';

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  toast.style.opacity = '0';
  toast.style.transform = isReducedMotion() ? 'none' : 'translateY(10px)';
  toast.style.transition = 'opacity 180ms ease-out, transform 180ms ease-out';

  region.appendChild(toast);

  requestAnimationFrame(() => {
    toast.style.opacity = '1';
    toast.style.transform = 'translateY(0)';
  });

  window.setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = isReducedMotion() ? 'none' : 'translateY(6px)';
    window.setTimeout(() => toast.remove(), 220);
  }, duration);
}
