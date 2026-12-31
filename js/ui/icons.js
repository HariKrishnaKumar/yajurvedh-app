import { getSettings } from '../settings.js';
import { ICON_DATA } from './icon-data.js';

export const ICON_PACKS = [
  { id: 'phosphor', label: 'Phosphor', subtitle: 'Phosphor (Regular)', desc: 'Balanced, warm, premium. Default.' },
  { id: 'lucide', label: 'Lucide', subtitle: 'Lucide (stroke 1.5)', desc: 'Crisp, technical, minimal stroke.' },
  { id: 'material', label: 'Material', subtitle: 'Material Symbols (Rounded)', desc: 'Friendly, rounded outlined.' },
  { id: 'tabler', label: 'Tabler', subtitle: 'Tabler (stroke 1.5)', desc: 'Slim, geometric, editorial.' },
  { id: 'ionicons', label: 'Ionicons', subtitle: 'Ionicons (outline)', desc: 'Soft, rounded, iOS-inspired.' },
];

export const SEMANTIC_ICONS = [
  'home', 'services', 'dashboard', 'profile', 'search', 'bell', 'menu',
  'graduation', 'brain', 'users', 'chart', 'cpu', 'lightbulb',
  'userSearch', 'fileCheck', 'clipboard', 'compass',
  'mail', 'lock', 'building', 'user',
  'shield', 'handshake', 'hardHat',
  'arrowRight', 'caretRight', 'plus', 'check', 'signOut', 'close',
  'sun', 'moon',
  'edit', 'trash', 'more', 'download',
];

function renderSvg(packId, name, opts = {}) {
  const {
    size = 20,
    className = '',
    active = false,
    pressed = false,
    color = '',
    label = '',
  } = opts;

  const pack = ICON_DATA[packId] || ICON_DATA.phosphor;
  const entry = pack[name] || ICON_DATA.phosphor[name] || { vb: '0 0 24 24', body: '', mode: 'stroke', sw: 1.5 };

  const stateClass = pressed ? 'yv-icon-pressed' : active ? 'yv-icon-active' : '';
  const colorStyle = color ? `color:${color};` : '';
  const a11y = label
    ? `role="img" aria-label="${label}"`
    : 'aria-hidden="true"';

  const isFill = entry.mode === 'fill';
  const attrs = isFill
    ? `fill="currentColor" stroke="none"`
    : `fill="none" stroke="currentColor" stroke-width="${entry.sw || 1.5}" stroke-linecap="round" stroke-linejoin="round"`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${entry.vb}" ${attrs} class="yv-icon ${stateClass} ${className}" style="${colorStyle}width:${size}px;height:${size}px;" data-icon-name="${name}" data-icon-pack="${packId}" ${a11y}>${entry.body}</svg>`;
}

export const Icon = {
  render(name, opts = {}) {
    const activePack = opts.pack || getSettings().iconPack || 'phosphor';
    return renderSvg(activePack, name, opts);
  },
  renderPack(packId, name, opts = {}) {
    return renderSvg(packId, name, opts);
  },
};

export function refreshAllIcons(root = document) {
  const packId = getSettings().iconPack || 'phosphor';
  root.querySelectorAll('svg[data-icon-name]').forEach((svg) => {
    if (svg.hasAttribute('data-icon-locked')) return;
    const name = svg.getAttribute('data-icon-name');
    const size = parseInt(svg.getAttribute('width') || '20', 10);
    const active = svg.classList.contains('yv-icon-active');
    const pressed = svg.classList.contains('yv-icon-pressed');
    const extraClass = [...svg.classList]
      .filter((c) => !['yv-icon', 'yv-icon-active', 'yv-icon-pressed'].includes(c))
      .join(' ');
    const tmp = document.createElement('div');
    tmp.innerHTML = renderSvg(packId, name, { size, active, pressed, className: extraClass });
    const next = tmp.firstElementChild;
    if (next) {
      if (svg.getAttribute('style')) {
        const color = svg.style.color;
        if (color) next.style.color = color;
      }
      svg.replaceWith(next);
    }
  });
}
