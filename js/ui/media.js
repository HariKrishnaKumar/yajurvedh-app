/**
 * Renders responsive <picture> card media with:
 * - 800px WebP for mobile, 1200px WebP for tablet+
 * - explicit width/height (prevents CLS)
 * - loading="lazy" (or "eager" for first row)
 * - 300ms blur-up fade-in
 * - gold gradient fallback with program/service initial if missing
 * - dark overlay via CSS ::after pseudo-element on .media-frame
 */
export function renderMediaPicture({ id, photo = null, title, alt, eager = false }) {
  const initial = (title || 'Y').trim().charAt(0).toUpperCase();
  const mobileSrc = photo ? `./images/photos/${photo}-800.webp` : `./images/cards/${id}-800.webp`;
  const tabletSrc = photo ? `./images/photos/${photo}-1600.webp` : `./images/cards/${id}-1200.webp`;

  return `
    <div class="media-blur-placeholder" aria-hidden="true"></div>
    <picture>
      <source media="(min-width: 744px)" srcset="${tabletSrc}" type="image/webp" />
      <img
        src="${mobileSrc}"
        alt="${escapeAttr(alt || title)}"
        width="800"
        height="533"
        loading="${eager ? 'eager' : 'lazy'}"
        decoding="${eager ? 'sync' : 'async'}"
        class="media-img"
        data-media-id="${escapeAttr(photo || id)}"
      />
    </picture>
    <div class="media-fallback" hidden aria-hidden="true">
      <span class="media-fallback-initial">${escapeHtml(initial)}</span>
    </div>
  `;
}

export function bindMediaHandlers(root = document) {
  root.querySelectorAll('.media-img').forEach((img) => {
    const frame = img.closest('.media-frame');
    const fallback = frame ? frame.querySelector('.media-fallback') : null;

    const markLoaded = () => {
      img.classList.add('is-loaded');
      if (fallback) fallback.hidden = true;
    };

    const markError = () => {
      img.hidden = true;
      if (fallback) fallback.hidden = false;
    };

    if (img.complete) {
      if (img.naturalWidth > 0) {
        markLoaded();
      } else {
        markError();
      }
    } else {
      img.addEventListener('load', markLoaded, { once: true });
      img.addEventListener('error', markError, { once: true });
    }
  });
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function escapeAttr(str) {
  return escapeHtml(str);
}
