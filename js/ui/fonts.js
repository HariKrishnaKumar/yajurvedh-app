export const FONT_FAMILIES = [
  {
    id: 'Poppins',
    label: 'Poppins',
    desc: 'Geometric, clean, default',
    stack: "'Poppins', system-ui, -apple-system, sans-serif",
  },
  {
    id: 'Playfair Display',
    label: 'Playfair Display',
    desc: 'High-contrast serif, luxury & editorial',
    stack: "'Playfair Display', Georgia, serif",
  },
  {
    id: 'Space Grotesk',
    label: 'Space Grotesk',
    desc: 'Modern, technical, characterful',
    stack: "'Space Grotesk', system-ui, sans-serif",
  },
  {
    id: 'Fraunces',
    label: 'Fraunces',
    desc: 'Soft, warm serif with depth',
    stack: "'Fraunces', Georgia, serif",
  },
  {
    id: 'Manrope',
    label: 'Manrope',
    desc: 'Modern, balanced, highly legible',
    stack: "'Manrope', system-ui, sans-serif",
  },
];

export function applyFontFamily(fontId) {
  const match = FONT_FAMILIES.find((f) => f.id === fontId) || FONT_FAMILIES[0];
  const root = document.documentElement;
  root.style.setProperty('--font-body', match.stack);
  root.style.setProperty('--font-display', match.stack);
  return match;
}

export function getFontStack(fontId) {
  const match = FONT_FAMILIES.find((f) => f.id === fontId) || FONT_FAMILIES[0];
  return match.stack;
}
