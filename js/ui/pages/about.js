import { loadCredits } from '../../data.js';
import { Icon } from '../icons.js';
import { escapeHtml, escapeAttr } from '../media.js';

export function renderAboutPage(container) {
  container.innerHTML = `
    <section class="yv-card yv-card-pad" style="display:flex;flex-direction:column;gap:14px;">
      <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;">
        <img src="./images/logo.webp" alt="Yajurvedh logo" class="yv-logo" style="width:56px;height:56px;" />
        <div>
          <h1 class="font-display" style="font-size:26px;font-weight:700;">About Yajurvedh</h1>
          <p style="font-size:14px;color:var(--muted);">Enterprise HR, Executive Search &amp; Capability PWA · v2.4.0</p>
        </div>
      </div>
      <p style="font-size:14px;color:var(--muted);max-width:680px;">
        Connecting great ambition with noble companies. Built as an offline-ready Progressive Web App with dual light/dark themes, customizable icon packs, typefaces, and reduced-motion-aware interactions.
      </p>
    </section>

    <section class="yv-card yv-card-pad" style="display:flex;flex-direction:column;gap:14px;">
      <div class="section-head">
        <h2 class="section-title">Photo credits</h2>
        <span class="badge-outline-gold">Photos from Unsplash</span>
      </div>
      <p style="font-size:14px;color:var(--muted);">
        Documentary photographs for <strong>Why Yajurvedh</strong> and <strong>AI Enterprise Solutions (Yaju series)</strong> are sourced from Unsplash. Full metadata is stored in <code>credits.json</code>.
      </p>
      <div id="credits-list" class="list-group" style="border:1px solid var(--border-color);border-radius:var(--radius-input);">
        <div class="list-row"><span style="color:var(--muted);font-size:13px;">Loading photo credits…</span></div>
      </div>
    </section>

    <section class="yv-card yv-card-pad" style="display:flex;flex-direction:column;gap:12px;">
      <h2 class="section-title">Offline tools</h2>
      <p style="font-size:14px;color:var(--muted);">
        Manim intro scene: <code>tools/manim/intro_scene.py</code> (run <code>manim -qh intro_scene.py IntroScene</code>).<br />
        Success GIF exporter: <code>tools/gif/export-success.js</code> (run <code>npm run export:gif</code>).
      </p>
      <div>
        <a href="#/profile" class="btn-outline focus-ring">
          ${Icon.render('profile', { size: 18 })}
          <span>Back to Profile</span>
        </a>
      </div>
    </section>
  `;

  loadCredits().then((data) => {
    const list = container.querySelector('#credits-list');
    if (!list) return;
    const items = data.items || [];
    if (!items.length) {
      list.innerHTML = `<div class="list-row"><span style="color:var(--muted);font-size:13px;">Photos from Unsplash</span></div>`;
      return;
    }
    list.innerHTML = items
      .map((item) => {
        const photographer = item.photographer || item.source || 'Unsplash';
        const link = item.url || '';
        const license = item.license || 'Unsplash';
        const authorHtml = item.photographerUrl
          ? `<a href="${escapeAttr(item.photographerUrl)}" target="_blank" rel="noopener noreferrer" class="focus-ring" style="color:var(--gold-text);text-decoration:underline;">${escapeHtml(photographer)}</a>`
          : `<span>${escapeHtml(photographer)}</span>`;
        const photoLink = link
          ? `<a href="${escapeAttr(link)}" target="_blank" rel="noopener noreferrer" class="badge-outline-gold focus-ring" style="white-space:nowrap;">${escapeHtml(license)}</a>`
          : `<span class="badge-outline-gold" style="white-space:nowrap;">${escapeHtml(license)}</span>`;
        return `
      <div class="list-row">
        <div style="display:flex;flex-direction:column;gap:2px;min-width:0;">
          <span style="font-size:14px;font-weight:500;">${escapeHtml(item.title)}</span>
          <span style="font-size:12px;color:var(--muted);">Photo by ${authorHtml}</span>
        </div>
        ${photoLink}
      </div>`;
      })
      .join('');
  });
}
