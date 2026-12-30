import { assetUrl } from '../data.js';
import { Icon } from './icons.js';
import { escapeHtml, escapeAttr } from './media.js';

/**
 * Shared Card Component used across Home, Services, and all 4 role dashboards.
 * Uses real site images via assetUrl() (forward slashes + encodeURI) with fallback initial if missing.
 */
export function renderUnifiedCard({
  id,
  image = null,
  title,
  tag = 'Program',
  icon = 'sparkles',
  alt = '',
  summary = '',
  bullets = [],
  meta = '',
  actionHtml = '',
  eager = false,
  tilt = true,
  kind = 'card',
}) {
  const initial = (title || 'Y').replace(/^Yaju\s*[–-]\s*/i, '').trim().charAt(0).toUpperCase();
  const src = image ? assetUrl(image) : '';

  const headerVisual = src
    ? `
      <div class="media-frame">
        <div class="media-blur-placeholder" aria-hidden="true"></div>
        <img
          src="${escapeAttr(src)}"
          alt="${escapeAttr(alt || title)}"
          width="800"
          height="500"
          loading="${eager ? 'eager' : 'lazy'}"
          decoding="${eager ? 'sync' : 'async'}"
          class="media-img"
        />
        <div class="media-fallback" hidden aria-hidden="true">
          <span class="media-fallback-initial">${escapeHtml(initial)}</span>
        </div>
        <div class="card-skeleton skeleton skeleton-overlay" hidden aria-hidden="true"></div>
        <span class="media-pill">${escapeHtml(tag)}</span>
        <h3 class="media-overlay-title">${escapeHtml(title)}</h3>
      </div>`
    : `
      <div class="card-monogram-head">
        <div class="card-monogram-bg" aria-hidden="true"></div>
        <div class="card-monogram-top">
          <span class="media-pill media-pill-static">${escapeHtml(tag)}</span>
          <span class="card-icon-badge">${Icon.render(icon, { size: 22, active: true })}</span>
        </div>
        <div class="card-monogram-bottom">
          <span class="card-monogram-initial" aria-hidden="true">${escapeHtml(initial)}</span>
          <h3 class="card-monogram-title">${escapeHtml(title)}</h3>
        </div>
      </div>`;

  const bodyContent = bullets.length
    ? `<ul class="bullet-list">${bullets
        .map(
          (b) =>
            `<li class="bullet-item"><span class="bullet-dot" aria-hidden="true"></span><span>${escapeHtml(b)}</span></li>`
        )
        .join('')}</ul>`
    : summary
      ? `<p class="card-summary">${escapeHtml(summary)}</p>`
      : '';

  return `
    <article class="yv-card media-card ${tilt ? 'tilt-card' : ''}" data-card-id="${escapeHtml(id)}" data-card-kind="${escapeHtml(kind)}">
      ${headerVisual}
      <div class="media-body">
        ${bodyContent}
        <div class="card-footer-row">
          <span class="card-meta-slot">
            ${meta ? `<span class="badge-outline-gold tabular-nums">${escapeHtml(meta)}</span>` : `<span class="card-footer-icon">${Icon.render(icon, { size: 20, active: true })}</span>`}
          </span>
          <div class="card-action-slot">${actionHtml}</div>
        </div>
      </div>
    </article>
  `;
}
