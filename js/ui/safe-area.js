/**
 * Safe-area inset detection and fallback for iOS and Android phones.
 * - Uses CSS env(safe-area-inset-top/left/right/bottom) when reported by the browser.
 * - If env(safe-area-inset-top) reports 0 on a phone:
 *     - iOS phone     -> 44px fallback
 *     - Android phone -> 28px fallback
 * - Inside Desktop Device Preview iframes, honors optional ?safeTop=<px> so each
 *   device mockup displays accurate clearance below its Notch / Dynamic Island / Punch-hole.
 * - Adds extra 16px side clearance on any side reporting a horizontal cutout inset.
 */

function measureEnvInset(prop) {
  const probe = document.createElement('div');
  probe.style.cssText = `position:fixed;top:0;left:0;width:0;height:0;visibility:hidden;pointer-events:none;padding-top:env(${prop}, 0px);`;
  document.documentElement.appendChild(probe);
  const val = parseFloat(getComputedStyle(probe).paddingTop) || 0;
  probe.remove();
  return val;
}

function detectPlatformPhone() {
  const ua = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
  const isIos = /iPhone|iPod/i.test(ua);
  const isAndroid = /Android/i.test(ua);
  const isPhoneWidth = typeof window !== 'undefined' && window.innerWidth < 744;
  return { isIos, isAndroid, isPhone: isIos || isAndroid || (isPhoneWidth && /Mobile/i.test(ua)) };
}

export function applySafeAreaFallbacks() {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const params = new URLSearchParams(window.location.search);
  const previewSafeTop = params.has('safeTop') ? parseFloat(params.get('safeTop')) : NaN;
  const previewCutoutW = params.has('cutoutW') ? parseFloat(params.get('cutoutW')) : NaN;
  const previewCutoutTop = params.has('cutoutTop') ? parseFloat(params.get('cutoutTop')) : NaN;
  const previewCutoutH = params.has('cutoutH') ? parseFloat(params.get('cutoutH')) : NaN;
  const previewHasCutout = params.has('hasCutout') ? params.get('hasCutout') : null;

  const envTop = measureEnvInset('safe-area-inset-top');
  const envLeft = measureEnvInset('safe-area-inset-left');
  const envRight = measureEnvInset('safe-area-inset-right');

  let fallbackTop = 0;
  if (!Number.isNaN(previewSafeTop) && previewSafeTop >= 0) {
    fallbackTop = previewSafeTop;
  } else if (envTop === 0) {
    const { isIos, isAndroid } = detectPlatformPhone();
    if (isIos) fallbackTop = 44;
    else if (isAndroid) {
      const measuredDiff = Math.round(Math.max(0, window.innerHeight - document.documentElement.clientHeight));
      fallbackTop = measuredDiff >= 12 && measuredDiff <= 80 ? measuredDiff : 28;
    }
  }

  root.style.setProperty('--safe-top-fallback', `${Math.round(fallbackTop)}px`);
  root.style.setProperty('--cutout-extra-left', envLeft > 0 ? '16px' : '0px');
  root.style.setProperty('--cutout-extra-right', envRight > 0 ? '16px' : '0px');
  if (!Number.isNaN(previewCutoutW) && previewCutoutW >= 0) {
    root.style.setProperty('--camera-cutout-width', `${Math.round(previewCutoutW)}px`);
  }
  if (!Number.isNaN(previewCutoutTop) && previewCutoutTop >= 0) {
    root.style.setProperty('--camera-cutout-top', `${Math.round(previewCutoutTop)}px`);
  }
  if (!Number.isNaN(previewCutoutH) && previewCutoutH >= 0) {
    root.style.setProperty('--camera-cutout-height', `${Math.round(previewCutoutH)}px`);
  }
  if (previewHasCutout !== null) {
    root.dataset.hasCutout = previewHasCutout === '0' ? 'false' : 'true';
  }
}

export function initSafeArea() {
  applySafeAreaFallbacks();
  window.addEventListener('resize', applySafeAreaFallbacks);
  window.addEventListener('orientationchange', applySafeAreaFallbacks);
  // Allow Desktop Device Preview parent to update simulated cutout clearance without reloading iframe
  window.addEventListener('message', (e) => {
    if (e.data && e.data.type === 'yv:safeTop' && typeof e.data.safeTop === 'number') {
      document.documentElement.style.setProperty('--safe-top-fallback', `${Math.max(0, Math.round(e.data.safeTop))}px`);
    }
    if (e.data && e.data.type === 'yv:cutout') {
      const root = document.documentElement;
      if (typeof e.data.hasCutout === 'boolean') {
        root.dataset.hasCutout = String(e.data.hasCutout);
      }
      if (typeof e.data.cutoutW === 'number') {
        root.style.setProperty('--camera-cutout-width', `${Math.max(0, Math.round(e.data.cutoutW))}px`);
      }
      if (typeof e.data.cutoutTop === 'number') {
        root.style.setProperty('--camera-cutout-top', `${Math.max(0, Math.round(e.data.cutoutTop))}px`);
      }
      if (typeof e.data.cutoutH === 'number') {
        root.style.setProperty('--camera-cutout-height', `${Math.max(0, Math.round(e.data.cutoutH))}px`);
      }
    }
  });
}
