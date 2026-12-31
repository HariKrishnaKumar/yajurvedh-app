import { animate as motionAnimate, spring as motionSpring } from 'motion';
import { isReducedMotion } from '../settings.js';
import { Icon } from './icons.js';
import { escapeHtml, escapeAttr } from './media.js';
import { buildCallUrl, buildWhatsAppUrl, recordBookingIntent } from '../booking-store.js';

const SHARED_SPRING = { type: motionSpring, stiffness: 380, damping: 32 };
const DETENT_HALF_RATIO = 0.60; // 40% visible = shifted down 60% of sheet height
const SNAP_BACK_THRESHOLD = 0.30; // < 30% dragged down snaps back to 100% open
const CLOSE_THRESHOLD = 0.68; // >= 68% dragged down closes from 100% open

let activeDetail = null;

function getFocusable(container) {
  if (!container) return [];
  return Array.from(
    container.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
  ).filter((el) => !el.hidden && el.offsetParent !== null);
}

/**
 * Triggers short device vibration when supported (Android Chrome),
 * otherwise runs a 120ms scale pulse (0.98) on the sheet.
 * Under prefers-reduced-motion: skips scale pulse completely.
 */
function triggerHapticOrPulse(ms, sheetEl, getOffsetY = () => 0) {
  const canVibrate = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
  if (canVibrate) {
    try {
      navigator.vibrate(ms);
      return 'vibrate';
    } catch {
      // fall through silently to visual pulse
    }
  }
  if (!isReducedMotion() && sheetEl) {
    const y = getOffsetY();
    motionAnimate(
      sheetEl,
      {
        transform: [
          `translate3d(0, ${y.toFixed(1)}px, 0) scale(1)`,
          `translate3d(0, ${y.toFixed(1)}px, 0) scale(0.98)`,
          `translate3d(0, ${y.toFixed(1)}px, 0) scale(1)`,
        ],
      },
      { duration: 0.12, ease: 'ease-out' }
    );
    return 'pulse';
  }
  return 'none';
}

function getCardImageUrl(sourceEl) {
  const img = sourceEl?.querySelector('img.media-img');
  if (!img || img.hidden || !img.complete || img.naturalWidth === 0) return null;
  return img.currentSrc || img.src || null;
}

function createPhotoGhost(rect, { src, initial, alt, borderRadius }) {
  const ghost = document.createElement('div');
  ghost.className = 'shared-element-ghost shared-photo-ghost';
  ghost.setAttribute('aria-hidden', 'true');
  ghost.style.left = `${rect.left}px`;
  ghost.style.top = `${rect.top}px`;
  ghost.style.width = `${rect.width}px`;
  ghost.style.height = `${rect.height}px`;
  ghost.style.borderRadius = borderRadius || '16px';

  if (src) {
    ghost.innerHTML = `<img src="${escapeAttr(src)}" alt="${escapeAttr(alt || '')}" class="shared-photo-ghost-img" /><div class="shared-photo-scrim"></div>`;
  } else {
    ghost.innerHTML = `<div class="shared-photo-ghost-fallback"><span class="media-fallback-initial">${escapeHtml(initial)}</span></div>`;
  }
  return ghost;
}

function createTitleGhost(rect, text, fontSizePx) {
  const ghost = document.createElement('div');
  ghost.className = 'shared-element-ghost shared-title-ghost font-display';
  ghost.setAttribute('aria-hidden', 'true');
  ghost.textContent = text;
  ghost.style.left = `${rect.left}px`;
  ghost.style.top = `${rect.top}px`;
  ghost.style.width = `${Math.max(rect.width, 120)}px`;
  ghost.style.fontSize = `${fontSizePx}px`;
  return ghost;
}

function getBgRecedeTarget() {
  return document.getElementById('main-content');
}

function applyBgRecede(active, { immediate = false } = {}) {
  const bgEl = getBgRecedeTarget();
  if (!bgEl) return;

  if (isReducedMotion()) {
    bgEl.style.transform = '';
    return;
  }

  if (immediate) {
    bgEl.style.transform = active ? 'translateY(-16px) scale(0.94)' : '';
    bgEl.style.transformOrigin = active ? 'center top' : '';
    return;
  }

  bgEl.style.transformOrigin = 'center top';
  if (active) {
    motionAnimate(
      bgEl,
      { transform: ['translateY(0px) scale(1)', 'translateY(-16px) scale(0.94)'] },
      SHARED_SPRING
    );
  } else {
    const ctrl = motionAnimate(
      bgEl,
      { transform: ['translateY(-16px) scale(0.94)', 'translateY(0px) scale(1)'] },
      SHARED_SPRING
    );
    Promise.resolve(ctrl?.finished).then(() => {
      bgEl.style.transform = '';
      bgEl.style.transformOrigin = '';
    });
  }
}

export function openServiceDetail(item, triggerBtn = null, { cardEl = null } = {}) {
  if (activeDetail) {
    activeDetail.close({ immediate: true });
  }

  const resolvedCard = cardEl || triggerBtn?.closest?.('.media-card') || null;
  const sourcePhotoEl = resolvedCard?.querySelector('.media-frame') || null;
  const sourceTitleEl = resolvedCard?.querySelector('.media-overlay-title') || null;
  const photoLayoutId = `service-photo-${item.id}`;
  const titleLayoutId = `service-title-${item.id}`;
  const initial = (item.title || 'Y').replace(/^Yaju\s*[\u2013-]\s*/i, '').trim().charAt(0).toUpperCase();

  // Check if photo is currently loaded and not in "Image missing" fallback preview mode
  const sourceImgSrc = getCardImageUrl(sourcePhotoEl);
  const useFallback = !sourceImgSrc;

  // Capture source rects BEFORE mounting overlay
  const srcPhotoRect = sourcePhotoEl?.getBoundingClientRect() || null;
  const srcTitleRect = sourceTitleEl?.getBoundingClientRect() || null;
  const srcTitleFontSize = sourceTitleEl
    ? parseFloat(getComputedStyle(sourceTitleEl).fontSize || '18')
    : 18;
  const srcBorderRadius = sourcePhotoEl
    ? getComputedStyle(sourcePhotoEl).borderRadius || '16px'
    : '16px';

  // Backdrop (exact 40% dim via opacity 0 -> 0.4)
  const backdrop = document.createElement('div');
  backdrop.className = 'service-detail-backdrop';
  backdrop.setAttribute('data-detail-backdrop', '');
  backdrop.style.opacity = '0';

  // Sheet container
  const shell = document.createElement('div');
  shell.className = 'service-detail-shell';

  const sheet = document.createElement('div');
  sheet.className = 'service-detail-sheet yv-card';
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-modal', 'true');
  sheet.setAttribute('aria-labelledby', `detail-title-${item.id}`);
  sheet.setAttribute('data-detent', '100');

  const mobileSrc = item.photo
    ? `./images/photos/${item.photo}-800.webp`
    : `./images/cards/${item.imageId || item.id}-800.webp`;
  const tabletSrc = item.photo
    ? `./images/photos/${item.photo}-1600.webp`
    : `./images/cards/${item.imageId || item.id}-1200.webp`;

  const bodyHtml = item.bullets?.length
    ? `<ul class="detail-bullet-list">${item.bullets
        .map(
          (b) =>
            `<li class="detail-bullet-item"><span class="bullet-dot" aria-hidden="true"></span><span>${escapeHtml(b)}</span></li>`
        )
        .join('')}</ul>`
    : `<p class="detail-summary">${escapeHtml(item.summary || '')}</p>`;

  sheet.innerHTML = `
    <div class="detail-drag-zone" data-drag-zone>
      <div class="worker-sheet-handle detail-handle" aria-hidden="true"></div>
      <div class="detail-hero-frame" data-layout-id="${escapeAttr(photoLayoutId)}">
        ${
          useFallback
            ? `<div class="media-fallback detail-fallback-visible" aria-hidden="true"><span class="media-fallback-initial">${escapeHtml(initial)}</span></div>`
            : `<picture>
                <source media="(min-width: 744px)" srcset="${escapeAttr(tabletSrc)}" type="image/webp" />
                <img src="${escapeAttr(mobileSrc)}" alt="${escapeAttr(item.alt || item.title)}" class="detail-hero-img" width="800" height="533" />
              </picture>
              <div class="detail-hero-scrim" aria-hidden="true"></div>`
        }
        <button type="button" class="detail-close-x focus-ring" id="detail-close-x" aria-label="Close ${escapeAttr(item.title)} details">
          ${Icon.render('close', { size: 20 })}
        </button>
        <h2 id="detail-title-${escapeAttr(item.id)}" class="detail-hero-title font-display" data-layout-id="${escapeAttr(titleLayoutId)}">${escapeHtml(item.title)}</h2>
      </div>
    </div>

    <div class="service-detail-body" id="service-detail-body">
      <div class="detail-content-inner">
        <span class="badge-outline-gold detail-category-badge">${escapeHtml(item.category)}</span>
        ${bodyHtml}
      </div>
      <div class="detail-actions">
        <button
          type="button"
          class="btn-gold detail-book-btn focus-ring"
          id="detail-book-btn"
          aria-label="Book a call about ${escapeAttr(item.title)}"
        >
          <span>Book a call</span>
          ${Icon.render('arrowRight', { size: 18 })}
        </button>
        <button type="button" class="btn-outline detail-close-btn focus-ring" id="detail-close-btn">Close</button>
      </div>
    </div>
  `;

  shell.appendChild(sheet);
  document.body.appendChild(backdrop);
  document.body.appendChild(shell);
  document.body.classList.add('has-detail-sheet');

  const dstPhotoEl = sheet.querySelector('.detail-hero-frame');
  const dstTitleEl = sheet.querySelector('.detail-hero-title');
  const bodyEl = sheet.querySelector('#service-detail-body');
  const closeXBtn = sheet.querySelector('#detail-close-x');
  const closeBtn = sheet.querySelector('#detail-close-btn');
  const bookBtn = sheet.querySelector('#detail-book-btn');
  const dragZone = sheet.querySelector('[data-drag-zone]');

  let currentY = 0;
  let currentDetent = '100';
  let isClosing = false;
  let snapAnim = null;
  let bookingSheetState = null;

  const getSheetHeight = () => Math.max(360, sheet.getBoundingClientRect().height || window.innerHeight);

  const setDetent = (detent, { triggerHaptic = false, animate = true } = {}) => {
    currentDetent = detent;
    sheet.setAttribute('data-detent', detent);
    const targetY = detent === '40' ? Math.round(getSheetHeight() * DETENT_HALF_RATIO) : 0;
    const prevY = currentY;
    currentY = targetY;

    snapAnim?.stop?.();
    if (!animate || isReducedMotion()) {
      sheet.style.transform = `translate3d(0, ${targetY}px, 0)`;
      if (triggerHaptic) {
        // Under reduced motion, triggerHapticOrPulse still calls vibrate on Android and skips visual pulse
        triggerHapticOrPulse(8, sheet, () => targetY);
      }
      return;
    }

    snapAnim = motionAnimate(
      sheet,
      { transform: [`translate3d(0, ${prevY.toFixed(1)}px, 0)`, `translate3d(0, ${targetY}px, 0)`] },
      SHARED_SPRING
    );
    Promise.resolve(snapAnim?.finished).then(() => {
      if (triggerHaptic && !isClosing) {
        triggerHapticOrPulse(8, sheet, () => currentY);
      }
    });
  };

  // --- Booking Confirmation Sub-Sheet ---
  const closeBookingSheet = ({ returnFocus = true } = {}) => {
    if (!bookingSheetState) return;
    const { el, backdrop: bBackdrop } = bookingSheetState;
    bookingSheetState = null;
    if (isReducedMotion()) {
      bBackdrop.remove();
      el.remove();
    } else {
      motionAnimate(bBackdrop, { opacity: [1, 0] }, { duration: 0.14, ease: 'ease-in' });
      const ctrl = motionAnimate(
        el,
        { opacity: [1, 0], transform: ['scale(1)', 'scale(0.95)'] },
        { duration: 0.15, ease: 'ease-in' }
      );
      Promise.resolve(ctrl?.finished).then(() => {
        bBackdrop.remove();
        el.remove();
      });
    }
    if (returnFocus) bookBtn?.focus?.();
  };

  const openBookingSheet = () => {
    if (bookingSheetState) return;

    const bBackdrop = document.createElement('div');
    bBackdrop.className = 'booking-confirm-backdrop';
    bBackdrop.setAttribute('data-booking-backdrop', '');

    const bDialog = document.createElement('div');
    bDialog.className = 'booking-confirm-sheet yv-card';
    bDialog.setAttribute('role', 'dialog');
    bDialog.setAttribute('aria-modal', 'true');
    bDialog.setAttribute('aria-labelledby', 'booking-confirm-title');

    const callUrl = buildCallUrl();
    const waUrl = buildWhatsAppUrl(item.title);

    bDialog.innerHTML = `
      <div class="worker-sheet-head">
        <h3 id="booking-confirm-title" class="font-display" style="font-size:19px;font-weight:700;">Book a call about ${escapeHtml(item.title)}?</h3>
        <button type="button" class="icon-btn focus-ring" id="booking-close-x" aria-label="Cancel booking">
          ${Icon.render('close', { size: 20 })}
        </button>
      </div>
      <p style="font-size:14px;color:var(--muted);">Choose how you’d like to connect with our team about <strong>${escapeHtml(item.title)}</strong>.</p>
      <div class="booking-confirm-options">
        <a
          href="${escapeAttr(callUrl)}"
          class="btn-gold booking-option-btn focus-ring"
          id="booking-call-link"
          data-booking-channel="call"
        >
          <span>Call now</span>
          ${Icon.render('arrowRight', { size: 16 })}
        </a>
        <a
          href="${escapeAttr(waUrl)}"
          target="_blank"
          rel="noopener noreferrer"
          class="btn-outline booking-option-btn booking-wa-btn focus-ring"
          id="booking-whatsapp-link"
          data-booking-channel="whatsapp"
        >
          <span>WhatsApp</span>
          ${Icon.render('arrowRight', { size: 16 })}
        </a>
        <button type="button" class="btn-ghost booking-cancel-btn focus-ring" id="booking-cancel-btn">Cancel</button>
      </div>
    `;

    bBackdrop.appendChild(bDialog);
    document.body.appendChild(bBackdrop);
    bookingSheetState = { el: bDialog, backdrop: bBackdrop };

    bDialog.querySelector('#booking-call-link')?.addEventListener('click', () => {
      recordBookingIntent(item.title);
    });
    bDialog.querySelector('#booking-whatsapp-link')?.addEventListener('click', () => {
      recordBookingIntent(item.title);
    });
    bDialog.querySelector('#booking-cancel-btn')?.addEventListener('click', () => closeBookingSheet());
    bDialog.querySelector('#booking-close-x')?.addEventListener('click', () => closeBookingSheet());
    bBackdrop.addEventListener('click', (e) => {
      if (e.target === bBackdrop) closeBookingSheet();
    });

    if (isReducedMotion()) {
      bBackdrop.style.opacity = '1';
      bDialog.style.opacity = '1';
      bDialog.style.transform = 'none';
    } else {
      motionAnimate(bBackdrop, { opacity: [0, 1] }, { duration: 0.16, ease: 'ease-out' });
      motionAnimate(
        bDialog,
        { opacity: [0, 1], transform: ['scale(0.95)', 'scale(1)'] },
        { duration: 0.2, ease: [0.16, 1, 0.3, 1] }
      );
    }

    window.setTimeout(() => bDialog.querySelector('#booking-call-link')?.focus(), 20);
  };

  // --- Drag-to-close with 40% & 100% detents ---
  let dragPointerId = null;
  let dragStartY = 0;
  let dragBaseY = 0;
  let dragLastY = 0;
  let dragLastTime = 0;
  let dragVelocityY = 0;

  const onDragStart = (e) => {
    if (bookingSheetState || isClosing) return;
    if (e.target.closest('button, a, input')) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    snapAnim?.stop?.();
    snapAnim = null;
    dragPointerId = e.pointerId;
    dragStartY = e.clientY;
    dragLastY = e.clientY;
    dragLastTime = performance.now();
    dragVelocityY = 0;
    dragBaseY = currentY;
    try {
      dragZone.setPointerCapture(dragPointerId);
    } catch {
      // ignore capture errors
    }
  };

  const onDragMove = (e) => {
    if (dragPointerId === null || e.pointerId !== dragPointerId) return;
    const dy = e.clientY - dragStartY;
    const now = performance.now();
    const dt = Math.max(8, now - dragLastTime);
    dragVelocityY = (e.clientY - dragLastY) / dt;
    dragLastY = e.clientY;
    dragLastTime = now;

    const maxY = getSheetHeight();
    let nextY = dragBaseY + dy;
    if (nextY < 0) nextY = nextY * 0.18; // subtle resistance upward past 100%
    if (nextY > maxY) nextY = maxY;
    currentY = nextY;
    sheet.style.transform = `translate3d(0, ${nextY.toFixed(1)}px, 0)`;

    // Update backdrop opacity smoothly during drag
    const progress = Math.max(0, Math.min(1, nextY / maxY));
    backdrop.style.opacity = String((0.4 * (1 - progress)).toFixed(3));
  };

  const onDragEnd = (e) => {
    if (dragPointerId === null || e.pointerId !== dragPointerId) return;
    const sheetH = getSheetHeight();
    const ratio = currentY / sheetH;
    dragPointerId = null;

    const restoreBackdrop = (toRatio) => {
      const targetOpacity = 0.4 * (1 - toRatio * 0.45);
      if (isReducedMotion()) {
        backdrop.style.opacity = String(targetOpacity);
      } else {
        motionAnimate(
          backdrop,
          { opacity: [parseFloat(backdrop.style.opacity || '0.4'), targetOpacity] },
          { duration: 0.2, ease: 'ease-out' }
        );
      }
    };

    if (currentDetent === '100') {
      // Fast flick downward past 30% closes immediately
      if (dragVelocityY > 0.55 && ratio >= SNAP_BACK_THRESHOLD) {
        close();
        return;
      }
      if (ratio < SNAP_BACK_THRESHOLD) {
        // Release before 30%: snap back to 100% open
        restoreBackdrop(0);
        setDetent('100', { triggerHaptic: true, animate: true });
      } else if (ratio < CLOSE_THRESHOLD) {
        // Controlled drag between 30% and 68%: land on 40% half-open detent
        restoreBackdrop(DETENT_HALF_RATIO);
        setDetent('40', { triggerHaptic: true, animate: true });
      } else {
        close();
      }
    } else {
      // Currently at 40% half-open detent
      if (dragVelocityY < -0.4 || ratio < 0.42) {
        restoreBackdrop(0);
        setDetent('100', { triggerHaptic: true, animate: true });
      } else if (dragVelocityY > 0.35 || ratio >= CLOSE_THRESHOLD) {
        close();
      } else {
        restoreBackdrop(DETENT_HALF_RATIO);
        setDetent('40', { triggerHaptic: true, animate: true });
      }
    }
  };

  dragZone?.addEventListener('pointerdown', onDragStart);
  dragZone?.addEventListener('pointermove', onDragMove);
  dragZone?.addEventListener('pointerup', onDragEnd);
  dragZone?.addEventListener('pointercancel', onDragEnd);

  // --- Close with reverse shared-element morph ---
  const close = ({ immediate = false } = {}) => {
    if (isClosing) return;
    isClosing = true;
    closeBookingSheet({ returnFocus: false });
    document.removeEventListener('keydown', onKeyDown);
    snapAnim?.stop?.();

    const finish = () => {
      document.querySelectorAll('.shared-element-ghost').forEach((g) => g.remove());
      if (sourcePhotoEl) sourcePhotoEl.style.opacity = '';
      if (sourceTitleEl) sourceTitleEl.style.opacity = '';
      backdrop.remove();
      shell.remove();
      document.body.classList.remove('has-detail-sheet');
      activeDetail = null;
      triggerBtn?.focus?.();
    };

    if (immediate) {
      applyBgRecede(false, { immediate: true });
      finish();
      return;
    }

    if (isReducedMotion()) {
      applyBgRecede(false, { immediate: true });
      motionAnimate(backdrop, { opacity: [parseFloat(backdrop.style.opacity || '0.4'), 0] }, { duration: 0.12, ease: 'ease-out' });
      const ctrl = motionAnimate(sheet, { opacity: [1, 0] }, { duration: 0.12, ease: 'ease-out' });
      Promise.resolve(ctrl?.finished).then(finish);
      return;
    }

    // Reverse shared-element transition back into card
    applyBgRecede(false);
    motionAnimate(backdrop, { opacity: [parseFloat(backdrop.style.opacity || '0.4'), 0] }, SHARED_SPRING);
    motionAnimate(bodyEl, { opacity: [1, 0], transform: ['translateY(0px)', 'translateY(12px)'] }, { duration: 0.15, ease: 'ease-in' });

    const curPhotoRect = dstPhotoEl?.getBoundingClientRect() || null;
    const curTitleRect = dstTitleEl?.getBoundingClientRect() || null;
    const targetCardPhotoRect = sourcePhotoEl?.getBoundingClientRect() || null;
    const targetCardTitleRect = sourceTitleEl?.getBoundingClientRect() || null;

    if (curPhotoRect && targetCardPhotoRect && targetCardPhotoRect.width > 0) {
      const dstTitleSize = dstTitleEl ? parseFloat(getComputedStyle(dstTitleEl).fontSize || '24') : 24;
      const photoGhost = createPhotoGhost(curPhotoRect, {
        src: useFallback ? null : sourceImgSrc,
        initial,
        alt: item.alt || item.title,
        borderRadius: getComputedStyle(dstPhotoEl).borderRadius || '20px',
      });
      const titleGhost = curTitleRect
        ? createTitleGhost(curTitleRect, item.title, dstTitleSize)
        : null;

      document.body.appendChild(photoGhost);
      if (titleGhost) document.body.appendChild(titleGhost);

      sheet.style.opacity = '0';

      const dx = targetCardPhotoRect.left - curPhotoRect.left;
      const dy = targetCardPhotoRect.top - curPhotoRect.top;
      const sx = targetCardPhotoRect.width / curPhotoRect.width;
      const sy = targetCardPhotoRect.height / curPhotoRect.height;

      const photoCtrl = motionAnimate(
        photoGhost,
        {
          transform: ['translate3d(0,0,0) scale(1,1)', `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`],
        },
        SHARED_SPRING
      );

      if (titleGhost && targetCardTitleRect) {
        const tdx = targetCardTitleRect.left - curTitleRect.left;
        const tdy = targetCardTitleRect.top - curTitleRect.top;
        const tScale = srcTitleFontSize / Math.max(1, dstTitleSize);
        motionAnimate(
          titleGhost,
          {
            transform: ['translate3d(0,0,0) scale(1)', `translate3d(${tdx.toFixed(1)}px, ${tdy.toFixed(1)}px, 0) scale(${tScale.toFixed(4)})`],
          },
          SHARED_SPRING
        );
      }

      Promise.resolve(photoCtrl?.finished).then(finish);
    } else {
      const ctrl = motionAnimate(
        sheet,
        { opacity: [1, 0], transform: [`translate3d(0, ${currentY}px, 0)`, 'translate3d(0, 64px, 0)'] },
        SHARED_SPRING
      );
      Promise.resolve(ctrl?.finished).then(finish);
    }
  };

  // --- Focus Trap & Keyboard Handling ---
  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      if (bookingSheetState) {
        closeBookingSheet();
      } else {
        close();
      }
      return;
    }

    if (e.key === 'Tab') {
      const scope = bookingSheetState ? bookingSheetState.el : sheet;
      const focusables = getFocusable(scope);
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first || !scope.contains(document.activeElement)) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (document.activeElement === last || !scope.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        }
      }
    }
  };

  document.addEventListener('keydown', onKeyDown);
  backdrop.addEventListener('click', () => close());
  closeXBtn?.addEventListener('click', () => close());
  closeBtn?.addEventListener('click', () => close());
  bookBtn?.addEventListener('click', () => openBookingSheet());

  // --- Run Opening Animation ---
  if (isReducedMotion()) {
    bodyEl.style.opacity = '1';
    bodyEl.style.transform = 'none';
    sheet.style.opacity = '0';
    backdrop.style.opacity = '0';
    motionAnimate(backdrop, { opacity: [0, 0.4] }, { duration: 0.12, ease: 'ease-out' });
    motionAnimate(sheet, { opacity: [0, 1] }, { duration: 0.12, ease: 'ease-out' });
    // Still call vibrate(12) on Android Chrome; skips visual scale pulse under reduced motion
    triggerHapticOrPulse(12, sheet, () => 0);
    window.setTimeout(() => closeXBtn?.focus(), 20);
  } else if (srcPhotoRect && srcPhotoRect.width > 0 && dstPhotoEl) {
    // Measure destination rects synchronously
    const dstPhotoRect = dstPhotoEl.getBoundingClientRect();
    const dstTitleRect = dstTitleEl?.getBoundingClientRect() || null;
    const dstTitleFontSize = dstTitleEl ? parseFloat(getComputedStyle(dstTitleEl).fontSize || '24') : 24;

    // Hide real targets & content during shared-element flight
    dstPhotoEl.style.opacity = '0';
    bodyEl.style.opacity = '0';
    bodyEl.style.transform = 'translateY(12px)';
    if (sourcePhotoEl) sourcePhotoEl.style.opacity = '0';
    if (sourceTitleEl) sourceTitleEl.style.opacity = '0';

    // Create GPU-composited ghosts from card position (transform-only)
    const photoGhost = createPhotoGhost(srcPhotoRect, {
      src: useFallback ? null : sourceImgSrc,
      initial,
      alt: item.alt || item.title,
      borderRadius: srcBorderRadius,
    });
    const titleGhost = srcTitleRect && dstTitleRect
      ? createTitleGhost(srcTitleRect, item.title, srcTitleFontSize)
      : null;

    document.body.appendChild(photoGhost);
    if (titleGhost) document.body.appendChild(titleGhost);

    // 1. Backdrop dim (40%) + stacked page recede (scale 0.94, translateY -16px)
    motionAnimate(backdrop, { opacity: [0, 0.4] }, SHARED_SPRING);
    applyBgRecede(true);

    // 2. Shared element morph: photo + title
    const pdx = dstPhotoRect.left - srcPhotoRect.left;
    const pdy = dstPhotoRect.top - srcPhotoRect.top;
    const psx = dstPhotoRect.width / srcPhotoRect.width;
    const psy = dstPhotoRect.height / srcPhotoRect.height;

    const photoCtrl = motionAnimate(
      photoGhost,
      {
        transform: ['translate3d(0,0,0) scale(1,1)', `translate3d(${pdx.toFixed(1)}px, ${pdy.toFixed(1)}px, 0) scale(${psx.toFixed(4)}, ${psy.toFixed(4)})`],
      },
      SHARED_SPRING
    );

    if (titleGhost && dstTitleRect) {
      const tdx = dstTitleRect.left - srcTitleRect.left;
      const tdy = dstTitleRect.top - srcTitleRect.top;
      const tScale = dstTitleFontSize / Math.max(1, srcTitleFontSize);
      motionAnimate(
        titleGhost,
        {
          transform: ['translate3d(0,0,0) scale(1)', `translate3d(${tdx.toFixed(1)}px, ${tdy.toFixed(1)}px, 0) scale(${tScale.toFixed(4)})`],
        },
        SHARED_SPRING
      );
    }

    // 3. Fire open haptic / pulse immediately
    triggerHapticOrPulse(12, sheet, () => currentY);

    // 4. Reveal real photo/title after spring lands, then fade+slide up body over 200ms
    const revealTimer = window.setTimeout(() => {
      if (isClosing) return;
      dstPhotoEl.style.opacity = '1';
      if (sourcePhotoEl) sourcePhotoEl.style.opacity = '';
      if (sourceTitleEl) sourceTitleEl.style.opacity = '';
      photoGhost.remove();
      titleGhost?.remove();

      motionAnimate(
        bodyEl,
        { opacity: [0, 1], transform: ['translateY(12px)', 'translateY(0px)'] },
        { duration: 0.2, ease: [0.16, 1, 0.3, 1] }
      );
      closeXBtn?.focus();
    }, 340);

    Promise.resolve(photoCtrl?.finished).then(() => {
      if (isClosing) {
        window.clearTimeout(revealTimer);
        photoGhost.remove();
        titleGhost?.remove();
      }
    });
  } else {
    motionAnimate(backdrop, { opacity: [0, 0.4] }, SHARED_SPRING);
    applyBgRecede(true);
    triggerHapticOrPulse(12, sheet, () => 0);
    motionAnimate(
      bodyEl,
      { opacity: [0, 1], transform: ['translateY(12px)', 'translateY(0px)'] },
      { duration: 0.2, ease: [0.16, 1, 0.3, 1] }
    );
    window.setTimeout(() => closeXBtn?.focus(), 20);
  }

  activeDetail = { close, sheet, backdrop };
  return activeDetail;
}

export function closeActiveServiceDetail() {
  if (activeDetail) {
    activeDetail.close({ immediate: true });
  }
}
