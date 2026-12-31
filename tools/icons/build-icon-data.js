import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as lucide from 'lucide';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const NM = path.join(ROOT, 'node_modules');
const OUT = path.join(ROOT, 'js/ui/icon-data.js');

const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const msData = readJson(path.join(NM, '@iconify-json/material-symbols/icons.json'));
const tbData = readJson(path.join(NM, '@iconify-json/tabler/icons.json'));
const ioData = readJson(path.join(NM, '@iconify-json/ion/icons.json'));
const phDir = path.join(NM, '@phosphor-icons/core/assets/regular');

const MAP = {
  home:        { ph: 'house',            lu: 'Home',           ms: 'home-outline-rounded',           tb: 'home',            io: 'home-outline' },
  services:    { ph: 'briefcase',        lu: 'Briefcase',      ms: 'work-outline',                   tb: 'briefcase',       io: 'briefcase-outline' },
  dashboard:   { ph: 'squares-four',     lu: 'LayoutGrid',     ms: 'grid-view-outline-rounded',      tb: 'layout-grid',     io: 'grid-outline' },
  profile:     { ph: 'user-circle',      lu: 'UserCircle',     ms: 'account-circle-outline',         tb: 'user-circle',     io: 'person-circle-outline' },
  search:      { ph: 'magnifying-glass', lu: 'Search',         ms: 'search-rounded',                 tb: 'search',          io: 'search-outline' },
  bell:        { ph: 'bell',             lu: 'Bell',           ms: 'notifications-outline-rounded',  tb: 'bell',            io: 'notifications-outline' },
  menu:        { ph: 'list',             lu: 'Menu',           ms: 'menu-rounded',                   tb: 'menu-2',          io: 'menu-outline' },
  graduation:  { ph: 'graduation-cap',   lu: 'GraduationCap',  ms: 'school-outline-rounded',         tb: 'school',          io: 'school-outline' },
  brain:       { ph: 'brain',            lu: 'Brain',          ms: 'neurology-outline',              tb: 'brain',           io: 'sparkles-outline' },
  users:       { ph: 'users-three',      lu: 'Users',          ms: 'groups-outline-rounded',         tb: 'users',           io: 'people-outline' },
  chart:       { ph: 'chart-bar',        lu: 'BarChart3',      ms: 'bar-chart-rounded',              tb: 'chart-bar',       io: 'bar-chart-outline' },
  cpu:         { ph: 'cpu',              lu: 'Cpu',            ms: 'memory-outline-rounded',         tb: 'cpu',             io: 'hardware-chip-outline' },
  lightbulb:   { ph: 'lightbulb',        lu: 'Lightbulb',      ms: 'lightbulb-outline-rounded',      tb: 'bulb',            io: 'bulb-outline' },
  userSearch:  { ph: 'user-focus',       lu: 'UserSearch',     ms: 'person-search-outline-rounded',  tb: 'user-search',     io: 'search-circle-outline' },
  fileCheck:   { ph: 'file-text',        lu: 'FileCheck',      ms: 'task-outline-rounded',           tb: 'file-check',      io: 'document-text-outline' },
  clipboard:   { ph: 'clipboard-text',   lu: 'ClipboardList',  ms: 'assignment-outline-rounded',     tb: 'clipboard-text',  io: 'clipboard-outline' },
  compass:     { ph: 'compass',          lu: 'Compass',        ms: 'explore-outline-rounded',        tb: 'compass',         io: 'compass-outline' },
  mail:        { ph: 'envelope-simple',  lu: 'Mail',           ms: 'mail-outline-rounded',           tb: 'mail',            io: 'mail-outline' },
  lock:        { ph: 'lock-simple',      lu: 'Lock',           ms: 'lock-outline',                   tb: 'lock',            io: 'lock-closed-outline' },
  building:    { ph: 'buildings',        lu: 'Building2',      ms: 'apartment-rounded',              tb: 'building',        io: 'business-outline' },
  user:        { ph: 'user',             lu: 'User',           ms: 'person-outline-rounded',         tb: 'user',            io: 'person-outline' },
  shield:      { ph: 'shield-check',     lu: 'ShieldCheck',    ms: 'shield-outline-rounded',         tb: 'shield',          io: 'shield-checkmark-outline' },
  handshake:   { ph: 'handshake',        lu: 'Handshake',      ms: 'handshake-outline',              tb: 'heart-handshake', io: 'people-circle-outline' },
  hardHat:     { ph: 'hard-hat',         lu: 'HardHat',        ms: 'construction-rounded',           tb: 'helmet',          io: 'construct-outline' },
  arrowRight:  { ph: 'arrow-right',      lu: 'ArrowRight',     ms: 'arrow-forward-rounded',          tb: 'arrow-right',     io: 'arrow-forward-outline' },
  caretRight:  { ph: 'caret-right',      lu: 'ChevronRight',   ms: 'chevron-right-rounded',          tb: 'chevron-right',   io: 'chevron-forward-outline' },
  plus:        { ph: 'plus',             lu: 'Plus',           ms: 'add-rounded',                    tb: 'plus',            io: 'add-outline' },
  check:       { ph: 'check',            lu: 'Check',          ms: 'check-rounded',                  tb: 'check',           io: 'checkmark-outline' },
  signOut:     { ph: 'sign-out',         lu: 'LogOut',         ms: 'logout-rounded',                 tb: 'logout',          io: 'log-out-outline' },
  close:       { ph: 'x',                lu: 'X',              ms: 'close-rounded',                  tb: 'x',               io: 'close-outline' },
  sun:         { ph: 'sun',              lu: 'Sun',            ms: 'light-mode-outline-rounded',     tb: 'sun',             io: 'sunny-outline' },
  moon:        { ph: 'moon',             lu: 'Moon',           ms: 'dark-mode-outline-rounded',      tb: 'moon',            io: 'moon-outline' },
  edit:        { ph: 'pencil-simple',    lu: 'Pencil',         ms: 'edit-outline-rounded',           tb: 'pencil',          io: 'create-outline' },
  trash:       { ph: 'trash',            lu: 'Trash2',         ms: 'delete-outline-rounded',         tb: 'trash',           io: 'trash-outline' },
  more:        { ph: 'dots-three-vertical', lu: 'MoreVertical', ms: 'more-vert',                     tb: 'dots-vertical',   io: 'ellipsis-vertical' },
  download:    { ph: 'download-simple',  lu: 'Download',       ms: 'download-rounded',               tb: 'download',        io: 'download-outline' },
};

function extractInnerSvg(svgText) {
  const vbMatch = svgText.match(/viewBox="([^"]+)"/i);
  const inner = svgText
    .replace(/^[\s\S]*?<svg[^>]*>/i, '')
    .replace(/<\/svg>\s*$/i, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .trim();
  return { vb: vbMatch ? vbMatch[1] : '0 0 256 256', body: inner };
}

function lucideNodeToSvgBody(node) {
  if (!Array.isArray(node)) return '';
  return node
    .map(([tag, attrs]) => {
      const a = Object.entries(attrs || {})
        .filter(([k]) => k !== 'key')
        .map(([k, v]) => `${k}="${v}"`)
        .join(' ');
      return `<${tag} ${a}/>`;
    })
    .join('');
}

const out = {
  phosphor: {},
  lucide: {},
  material: {},
  tabler: {},
  ionicons: {},
};

const msW = msData.width || 24;
const msH = msData.height || 24;
const tbW = tbData.width || 24;
const tbH = tbData.height || 24;
const ioW = ioData.width || 512;
const ioH = ioData.height || 512;

for (const [sem, m] of Object.entries(MAP)) {
  // 1. Phosphor (Regular) — filled paths from @phosphor-icons/core
  const phPath = path.join(phDir, `${m.ph}.svg`);
  const phRaw = fs.readFileSync(phPath, 'utf8');
  const phParsed = extractInnerSvg(phRaw);
  out.phosphor[sem] = { vb: phParsed.vb, body: phParsed.body, mode: 'fill' };

  // 2. Lucide (stroke 1.5)
  const luNode = lucide.icons?.[m.lu] || lucide[m.lu];
  if (!luNode) throw new Error(`Missing lucide icon: ${m.lu}`);
  out.lucide[sem] = { vb: '0 0 24 24', body: lucideNodeToSvgBody(luNode), mode: 'stroke', sw: 1.5 };

  // 3. Material Symbols (Rounded Outlined) — filled glyphs from @iconify-json/material-symbols
  const msIcon = msData.icons[m.ms];
  if (!msIcon) throw new Error(`Missing material icon: ${m.ms}`);
  out.material[sem] = {
    vb: `0 0 ${msIcon.width || msW} ${msIcon.height || msH}`,
    body: msIcon.body,
    mode: 'fill',
  };

  // 4. Tabler (stroke 1.5)
  const tbIcon = tbData.icons[m.tb];
  if (!tbIcon) throw new Error(`Missing tabler icon: ${m.tb}`);
  const tbBody = tbIcon.body.replace(/stroke-width="2"/g, 'stroke-width="1.5"');
  out.tabler[sem] = {
    vb: `0 0 ${tbIcon.width || tbW} ${tbIcon.height || tbH}`,
    body: tbBody,
    mode: 'stroke',
    sw: 1.5,
  };

  // 5. Ionicons (outline) — normalize stroke width inside SVG bodies to inherit nicely
  const ioIcon = ioData.icons[m.io];
  if (!ioIcon) throw new Error(`Missing ionicon: ${m.io}`);
  out.ionicons[sem] = {
    vb: `0 0 ${ioIcon.width || ioW} ${ioIcon.height || ioH}`,
    body: ioIcon.body,
    mode: 'fill',
  };
}

const file = `// Auto-generated by tools/icons/build-icon-data.js from installed icon packages.
// Packs: @phosphor-icons/core, lucide, @iconify-json/material-symbols, @iconify-json/tabler, @iconify-json/ion
export const ICON_DATA = ${JSON.stringify(out)};
`;

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, file, 'utf8');
console.log(`Generated ${OUT} (${(file.length / 1024).toFixed(1)} KB, ${Object.keys(MAP).length} icons x 5 packs)`);
