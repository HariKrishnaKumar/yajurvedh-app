import { isReducedMotion } from '../settings.js';

/**
 * PART 7 — Specular tracking (mobile only, DeviceOrientation sensor).
 * - On iOS Safari where requestPermission() exists, NEVER requests automatically;
 *   only after the user taps the explicit "Enable motion" button.
 * - Falls back to a static highlight at the top edge (50% 0%) when denied or missing.
 */
const activeTargets = new Set();
let listening = false;

function setHighlight(xPct, yPct) {
  for (const el of activeTargets) {
    if (!el.isConnected) {
      activeTargets.delete(el);
      continue;
    }
    el.style.setProperty('--spec-x', `${xPct.toFixed(1)}%`);
    el.style.setProperty('--spec-y', `${yPct.toFixed(1)}%`);
  }
}

function onOrientation(e) {
  if (isReducedMotion()) {
    setHighlight(50, 0);
    return;
  }
  const gamma = typeof e.gamma === 'number' ? e.gamma : 0; // left-right tilt (-90..90)
  const beta = typeof e.beta === 'number' ? e.beta : 45;   // front-back tilt (-180..180)
  const x = Math.max(8, Math.min(92, 50 + gamma * 1.4));
  const y = Math.max(0, Math.min(85, (beta - 30) * 1.2));
  setHighlight(x, y);
}

function startListening() {
  if (listening || typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) return;
  listening = true;
  window.addEventListener('deviceorientation', onOrientation, { passive: true });
}

function stopListeningIfEmpty() {
  if (activeTargets.size === 0 && listening) {
    listening = false;
    window.removeEventListener('deviceorientation', onOrientation);
  }
}

export function needsIosMotionPermission() {
  return (
    typeof window !== 'undefined' &&
    typeof window.DeviceOrientationEvent !== 'undefined' &&
    typeof window.DeviceOrientationEvent.requestPermission === 'function'
  );
}

export async function requestMotionPermission() {
  if (!needsIosMotionPermission()) {
    startListening();
    return 'granted';
  }
  try {
    const result = await window.DeviceOrientationEvent.requestPermission();
    if (result === 'granted') {
      startListening();
    } else {
      setHighlight(50, 0);
    }
    return result;
  } catch {
    setHighlight(50, 0);
    return 'denied';
  }
}

export function attachSpecularTracking(el) {
  if (!el) return () => {};
  el.style.setProperty('--spec-x', '50%');
  el.style.setProperty('--spec-y', '0%');
  activeTargets.add(el);

  // Only auto-start on devices that do NOT require iOS permission prompt
  if (typeof window !== 'undefined' && 'DeviceOrientationEvent' in window && !needsIosMotionPermission()) {
    startListening();
  }

  return () => {
    activeTargets.delete(el);
    stopListeningIfEmpty();
  };
}
