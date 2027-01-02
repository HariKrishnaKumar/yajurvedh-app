import 'devices.css/dist/devices.css';
import {
  BRAND_ORDER,
  DEFAULT_DEVICE_IDS,
  DEVICE_CATALOG,
  MAX_PHONES,
  getDeviceById,
  getDevicesByIds,
  loadPreviewSelection,
  savePreviewSelection,
} from '../devices.js';
import { isReducedMotion, getColorMode } from '../settings.js';
import { Icon } from './icons.js';
import { renderPreviewThemeSwitch, bindPreviewThemeSwitch } from './ribbon-theme-switch.js';
import { escapeAttr, escapeHtml } from './media.js';
import { showToast } from './toast.js';

const PREVIEW_IFRAME_URL = './?preview=1';

function buildIframeSrc(device) {
  const hash = window.location.hash && !window.location.hash.startsWith('#/?')
    ? window.location.hash
    : '#/';
  const safeTop = typeof device?.safeTop === 'number' ? device.safeTop : (device?.kind === 'tablet' ? 24 : 34);
  const hasCutout = device?.kind === 'tablet' ? false : device?.hasCutout !== false;
  const cutoutW = hasCutout ? (typeof device?.cutoutW === 'number' ? device.cutoutW : 22) : 0;
  const cutoutTop = hasCutout ? (typeof device?.cutoutTop === 'number' ? device.cutoutTop : 8) : 0;
  const cutoutH = hasCutout ? (typeof device?.cutoutH === 'number' ? device.cutoutH : 22) : 0;
  return `${PREVIEW_IFRAME_URL}&safeTop=${safeTop}&hasCutout=${hasCutout ? 1 : 0}&cutoutW=${cutoutW}&cutoutTop=${cutoutTop}&cutoutH=${cutoutH}${hash}`;
}

export function mountDevicePreview(appRoot) {
  let selectedIds = loadPreviewSelection();
  let pickerOpen = false;
  let searchQuery = '';

  // Persistent slot pool so swapping a device resizes its frame WITHOUT reloading the iframe
  const slots = new Map(); // slotKey ('phone-0'|'phone-1'|'phone-2'|'tablet-0') -> { slotEl, scaleBox, deviceEl, frameEl, screenEl, iframe, captionName, captionMeta, captionBadge, currentDeviceId }

  appRoot.innerHTML = `
    <div class="preview-shell" id="device-preview-shell">
      <header class="preview-toolbar" aria-label="Device preview toolbar">
        <div class="preview-toolbar-left">
          <img src="./images/logo.webp" alt="Yajurvedh logo" class="yv-logo preview-logo" width="32" height="32" />
          <span class="yv-wordmark">YAJURVEDH</span>
          <span class="badge-outline-gold preview-mode-badge">Device Preview</span>
        </div>

        <div class="preview-toolbar-center">
          <div class="preview-picker-anchor">
            <button
              type="button"
              id="device-picker-btn"
              class="preview-picker-trigger focus-ring"
              aria-haspopup="listbox"
              aria-expanded="false"
            >
              ${Icon.render('dashboard', { size: 16, active: true })}
              <span id="device-picker-summary">Devices</span>
              ${Icon.render('caretRight', { size: 14, className: 'picker-chevron' })}
            </button>

            <div id="device-picker-panel" class="preview-picker-panel yv-card" hidden aria-label="Select preview devices">
              <div class="preview-search-wrap">
                <span class="preview-search-icon">${Icon.render('search', { size: 16 })}</span>
                <input
                  id="device-search-input"
                  type="search"
                  class="preview-search-input"
                  placeholder="Search iPhone, iPad, OnePlus, Galaxy…"
                  autocomplete="off"
                  aria-label="Search devices"
                />
              </div>
              <div class="preview-picker-hint">Select up to 3 phones and 1 tablet</div>
              <div id="device-picker-list" class="preview-picker-list" role="listbox" aria-multiselectable="true"></div>
            </div>
          </div>
        </div>

        <div class="preview-toolbar-right">
          ${renderPreviewThemeSwitch('preview-theme-switch')}
          <button type="button" id="preview-clear-btn" class="btn-outline btn-sm focus-ring">Clear</button>
          <button type="button" id="preview-reset-btn" class="btn-gold btn-sm focus-ring">Reset</button>
        </div>
      </header>

      <main class="preview-stage" id="preview-stage" aria-label="Device mockups stage">
        <div class="preview-empty yv-card yv-card-pad" id="preview-empty" hidden>
          <h1 class="font-display" style="font-size:22px;font-weight:700;">No devices selected</h1>
          <p style="font-size:14px;color:var(--muted);max-width:420px;">
            Choose up to 3 phones and 1 tablet from the device picker above to inspect the live Yajurvedh app side by side.
          </p>
          <button type="button" id="preview-empty-reset-btn" class="btn-gold focus-ring">Reset to defaults</button>
        </div>
        <div class="preview-row" id="preview-row"></div>
      </main>
    </div>
  `;

  const toolbarEl = appRoot.querySelector('.preview-toolbar');
  const themeSwitchBtn = appRoot.querySelector('#preview-theme-switch');
  const pickerBtn = appRoot.querySelector('#device-picker-btn');
  const pickerPanel = appRoot.querySelector('#device-picker-panel');
  const pickerSummary = appRoot.querySelector('#device-picker-summary');
  const pickerList = appRoot.querySelector('#device-picker-list');
  const searchInput = appRoot.querySelector('#device-search-input');
  const clearBtn = appRoot.querySelector('#preview-clear-btn');
  const resetBtn = appRoot.querySelector('#preview-reset-btn');
  const emptyResetBtn = appRoot.querySelector('#preview-empty-reset-btn');
  const emptyState = appRoot.querySelector('#preview-empty');
  const stageEl = appRoot.querySelector('#preview-stage');
  const rowEl = appRoot.querySelector('#preview-row');

  const getOrCreateSlot = (slotKey, device) => {
    let slot = slots.get(slotKey);
    if (!slot) {
      const slotEl = document.createElement('div');
      slotEl.className = 'preview-slot';
      slotEl.setAttribute('data-slot-key', slotKey);

      const scaleHost = document.createElement('div');
      scaleHost.className = 'preview-scale-host';

      const scaleBox = document.createElement('div');
      scaleBox.className = 'preview-scale-box';

      const deviceEl = document.createElement('div');
      deviceEl.className = `device ${device.frameClass} ${device.frameColor || ''}`.trim();

      const frameEl = document.createElement('div');
      frameEl.className = 'device-frame';

      const screenEl = document.createElement('div');
      screenEl.className = 'device-screen';

      const iframe = document.createElement('iframe');
      iframe.className = 'preview-iframe';
      iframe.src = buildIframeSrc(device);
      iframe.title = `${device.name} preview`;
      iframe.setAttribute('loading', 'eager');
      iframe.addEventListener('load', () => {
        try {
          iframe.contentWindow?.postMessage({ type: 'yv:theme', mode: getColorMode() }, '*');
        } catch {
          // ignore
        }
      });

      screenEl.appendChild(iframe);
      frameEl.appendChild(screenEl);

      // Standard devices.css hardware detail nodes
      deviceEl.appendChild(frameEl);
      for (const cls of ['device-stripe', 'device-header', 'device-sensors', 'device-btns', 'device-power', 'device-home']) {
        const node = document.createElement('div');
        node.className = cls;
        node.setAttribute('aria-hidden', 'true');
        deviceEl.appendChild(node);
      }

      scaleBox.appendChild(deviceEl);
      scaleHost.appendChild(scaleBox);

      const caption = document.createElement('div');
      caption.className = 'preview-caption';
      const captionName = document.createElement('span');
      captionName.className = 'preview-caption-name';
      const captionMeta = document.createElement('span');
      captionMeta.className = 'preview-caption-meta tabular-nums';
      const captionBadge = document.createElement('span');
      captionBadge.className = 'badge-unverified';
      captionBadge.textContent = 'unverified';
      caption.append(captionName, captionMeta, captionBadge);

      slotEl.append(scaleHost, caption);

      slot = {
        slotKey,
        slotEl,
        scaleHost,
        scaleBox,
        deviceEl,
        frameEl,
        screenEl,
        iframe,
        captionName,
        captionMeta,
        captionBadge,
        currentDeviceId: null,
      };
      slots.set(slotKey, slot);
    }

    // Update frame class, dimensions, cutout, and metadata IN PLACE (no iframe reload!)
    const frameW = device.width + device.bezelX;
    const frameH = device.height + device.bezelY;

    if (slot.currentDeviceId !== device.id) {
      slot.deviceEl.className = `device preview-device ${device.frameClass} ${device.frameColor || ''}`.trim();
      slot.deviceEl.setAttribute('data-device-id', device.id);
      slot.deviceEl.setAttribute('data-cutout', device.cutoutLabel);
      slot.deviceEl.style.width = `${frameW}px`;
      slot.deviceEl.style.height = `${frameH}px`;

      slot.frameEl.style.width = `${frameW}px`;
      slot.frameEl.style.height = `${frameH}px`;
      slot.frameEl.style.padding = device.framePad;
      slot.frameEl.style.borderRadius = `${device.frameRadius}px`;

      slot.screenEl.style.width = `${device.width}px`;
      slot.screenEl.style.height = `${device.height}px`;
      slot.screenEl.style.borderRadius = `${device.screenRadius}px`;

      slot.iframe.style.width = `${device.width}px`;
      slot.iframe.style.height = `${device.height}px`;
      slot.iframe.title = `${device.name} preview (${device.width}×${device.height})`;
      const safeTop = typeof device.safeTop === 'number' ? device.safeTop : (device.kind === 'tablet' ? 24 : 34);
      const hasCutout = device.kind === 'tablet' ? false : device.hasCutout !== false;
      const cutoutW = hasCutout ? (typeof device.cutoutW === 'number' ? device.cutoutW : 22) : 0;
      const cutoutTop = hasCutout ? (typeof device.cutoutTop === 'number' ? device.cutoutTop : 8) : 0;
      const cutoutH = hasCutout ? (typeof device.cutoutH === 'number' ? device.cutoutH : 22) : 0;
      try {
        slot.iframe.contentWindow?.postMessage({ type: 'yv:safeTop', safeTop }, '*');
        slot.iframe.contentWindow?.postMessage({ type: 'yv:cutout', hasCutout, cutoutW, cutoutTop, cutoutH }, '*');
      } catch {
        // ignore cross-timing errors before iframe loads
      }

      slot.captionName.textContent = device.name;
      slot.captionMeta.textContent = `${device.width}×${device.height} · ${device.cutoutLabel}`;
      slot.captionBadge.hidden = device.verified;

      slot.currentDeviceId = device.id;
    }

    slot._frameW = frameW;
    slot._frameH = frameH;
    return slot;
  };

  const layoutStage = () => {
    const { phones, tablet, all } = getDevicesByIds(selectedIds);
    emptyState.hidden = all.length > 0;
    rowEl.hidden = all.length === 0;

    if (all.length === 0) return;

    const stageRect = stageEl.getBoundingClientRect();
    const availW = Math.max(480, stageRect.width - 48);
    const availH = Math.max(360, stageRect.height - 64);
    const gap = all.length >= 4 ? 18 : 24;
    const totalGap = gap * Math.max(0, all.length - 1);

    const activeSlots = [];
    phones.forEach((dev, i) => activeSlots.push(getOrCreateSlot(`phone-${i}`, dev)));
    if (tablet) activeSlots.push(getOrCreateSlot('tablet-0', tablet));

    const sumFrameW = activeSlots.reduce((acc, s) => acc + s._frameW, 0);
    const maxFrameH = activeSlots.reduce((acc, s) => Math.max(acc, s._frameH), 1);

    const scaleByWidth = (availW - totalGap) / sumFrameW;
    const scaleByHeight = availH / maxFrameH;
    const scale = Math.max(0.2, Math.min(1, scaleByWidth, scaleByHeight));

    const reduced = isReducedMotion();
    rowEl.style.gap = `${gap}px`;

    activeSlots.forEach((slot) => {
      const scaledW = Math.round(slot._frameW * scale);
      const scaledH = Math.round(slot._frameH * scale);
      slot.scaleHost.style.width = `${scaledW}px`;
      slot.scaleHost.style.height = `${scaledH}px`;
      slot.scaleBox.style.transition = reduced ? 'none' : 'transform 240ms cubic-bezier(0.2, 0, 0, 1)';
      slot.scaleBox.style.transform = `scale(${scale.toFixed(4)})`;
    });
  };

  const renderSlots = () => {
    const { phones, tablet, all } = getDevicesByIds(selectedIds);
    const wantedKeys = new Set();
    const orderedNodes = [];

    phones.forEach((dev, i) => {
      const key = `phone-${i}`;
      wantedKeys.add(key);
      orderedNodes.push(getOrCreateSlot(key, dev).slotEl);
    });
    if (tablet) {
      const key = 'tablet-0';
      wantedKeys.add(key);
      orderedNodes.push(getOrCreateSlot(key, tablet).slotEl);
    }

    // Keep deselected slots warm (hidden) and arrange via CSS `order` — NEVER move live iframes in the DOM
    for (const [key, slot] of slots.entries()) {
      slot.slotEl.hidden = !wantedKeys.has(key);
      if (!slot.slotEl.parentNode) {
        rowEl.appendChild(slot.slotEl);
      }
    }
    orderedNodes.forEach((node, idx) => {
      node.style.order = String(idx);
    });

    // Update summary text in toolbar
    const phoneCount = phones.length;
    const tabletCount = tablet ? 1 : 0;
    if (all.length === 0) {
      pickerSummary.textContent = 'Select devices (0)';
    } else {
      const parts = [];
      if (phoneCount) parts.push(`${phoneCount} phone${phoneCount > 1 ? 's' : ''}`);
      if (tabletCount) parts.push(`${tabletCount} tablet`);
      pickerSummary.textContent = `${all.length} active · ${parts.join(', ')}`;
    }

    layoutStage();
  };

  const renderPickerList = () => {
    const q = searchQuery.trim().toLowerCase();
    const { phones, tablet } = getDevicesByIds(selectedIds);
    const selectedSet = new Set(selectedIds);

    const groupsHtml = BRAND_ORDER.map((brand) => {
      const items = DEVICE_CATALOG.filter((d) => d.brand === brand).filter((d) => {
        if (!q) return true;
        return (
          d.name.toLowerCase().includes(q) ||
          d.brand.toLowerCase().includes(q) ||
          d.cutoutLabel.toLowerCase().includes(q)
        );
      });
      if (!items.length) return '';

      const rows = items
        .map((d) => {
          const isSelected = selectedSet.has(d.id);
          const phoneLimitHit = d.kind === 'phone' && !isSelected && phones.length >= MAX_PHONES;
          return `
            <button
              type="button"
              class="preview-device-option focus-ring ${isSelected ? 'is-selected' : ''}"
              role="option"
              aria-selected="${isSelected}"
              data-pick-device="${escapeAttr(d.id)}"
              ${phoneLimitHit ? 'data-limit-hit="true"' : ''}
            >
              <span class="preview-check ${isSelected ? 'is-checked' : ''}" aria-hidden="true">
                ${isSelected ? Icon.render('check', { size: 12 }) : ''}
              </span>
              <span class="preview-option-info">
                <span class="preview-option-name-row">
                  <span class="preview-option-name">${escapeHtml(d.name)}</span>
                  ${d.verified ? '' : '<span class="badge-unverified">unverified</span>'}
                </span>
                <span class="preview-option-meta tabular-nums">${d.width} × ${d.height} · ${escapeHtml(d.cutoutLabel)}</span>
              </span>
              <span class="preview-option-kind">${d.kind === 'tablet' ? 'Tablet' : 'Phone'}</span>
            </button>
          `;
        })
        .join('');

      return `
        <div class="preview-brand-group">
          <div class="preview-brand-heading">${escapeHtml(brand)}${brand === 'iPad' ? ' (max 1)' : ''}</div>
          ${rows}
        </div>
      `;
    })
      .filter(Boolean)
      .join('');

    pickerList.innerHTML =
      groupsHtml ||
      `<div class="preview-no-results">No devices match “${escapeHtml(searchQuery)}”</div>`;

    pickerList.querySelectorAll('[data-pick-device]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-pick-device');
        handleToggleDevice(id);
      });
    });

    // Subtle helpful state note if phone limit reached
    void tablet;
  };

  const handleToggleDevice = (id) => {
    const dev = getDeviceById(id);
    if (!dev) return;

    const { phones, tablet } = getDevicesByIds(selectedIds);
    const exists = selectedIds.includes(id);

    if (exists) {
      selectedIds = selectedIds.filter((x) => x !== id);
    } else if (dev.kind === 'tablet') {
      // Replace existing tablet cleanly in place (reuses iframe without reload!)
      const withoutTablets = phones.map((p) => p.id);
      selectedIds = [...withoutTablets, dev.id];
      if (tablet) {
        showToast(`Swapped tablet to ${dev.name}`);
      }
    } else {
      if (phones.length >= MAX_PHONES) {
        showToast('Max 3 phones selected — deselect one or click Clear');
        return;
      }
      selectedIds = tablet
        ? [...phones.map((p) => p.id), dev.id, tablet.id]
        : [...phones.map((p) => p.id), dev.id];
    }

    savePreviewSelection(selectedIds);
    renderSlots();
    renderPickerList();
  };

  const setPickerOpen = (open) => {
    pickerOpen = open;
    pickerPanel.hidden = !open;
    pickerBtn.setAttribute('aria-expanded', String(open));
    pickerBtn.classList.toggle('is-open', open);
    if (open) {
      renderPickerList();
      window.setTimeout(() => searchInput.focus(), 20);
    }
  };

  pickerBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    setPickerOpen(!pickerOpen);
  });

  searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value;
    renderPickerList();
  });

  clearBtn.addEventListener('click', () => {
    selectedIds = [];
    savePreviewSelection(selectedIds);
    for (const slot of slots.values()) {
      slot.slotEl.remove();
    }
    slots.clear();
    renderSlots();
    renderPickerList();
  });

  const handleReset = () => {
    selectedIds = [...DEFAULT_DEVICE_IDS];
    savePreviewSelection(selectedIds);
    renderSlots();
    renderPickerList();
    showToast('Reset to iPhone 17 Pro Max & iPad Pro');
  };
  resetBtn.addEventListener('click', handleReset);
  emptyResetBtn.addEventListener('click', handleReset);

  const onDocClick = (e) => {
    if (pickerOpen && !pickerPanel.contains(e.target) && !pickerBtn.contains(e.target)) {
      setPickerOpen(false);
    }
  };
  const onKeyDown = (e) => {
    if (e.key === 'Escape' && pickerOpen) {
      setPickerOpen(false);
      pickerBtn.focus();
    }
  };
  document.addEventListener('click', onDocClick);
  document.addEventListener('keydown', onKeyDown);

  const resizeObserver = typeof ResizeObserver !== 'undefined'
    ? new ResizeObserver(() => layoutStage())
    : null;
  resizeObserver?.observe(stageEl);
  window.addEventListener('resize', layoutStage);

  const broadcastTheme = (mode) => {
    for (const slot of slots.values()) {
      try {
        slot.iframe.contentWindow?.postMessage({ type: 'yv:theme', mode }, '*');
      } catch {
        // ignore if iframe not yet ready
      }
    }
  };

  const detachThemeSwitch = bindPreviewThemeSwitch(themeSwitchBtn, {
    toolbarEl,
    onThemeSwap: broadcastTheme,
  });

  renderPickerList();
  renderSlots();

  return () => {
    detachThemeSwitch();
    document.removeEventListener('click', onDocClick);
    document.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('resize', layoutStage);
    resizeObserver?.disconnect();
    slots.clear();
  };
}
