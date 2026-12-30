/**
 * Offline tool: generates assets/gif/success.gif using gifenc (pure JS, no native canvas).
 * Run with: node tools/gif/export-success.js
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import gifencPkg from 'gifenc';
const { GIFEncoder, quantize, applyPalette } = gifencPkg;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '../../assets/gif');
const OUT_FILE = path.join(OUT_DIR, 'success.gif');

const W = 320;
const H = 320;
const FRAMES = 36;
const DELAY = 45; // ms (~22fps, ~1.6s total)

const BG = [11, 15, 20];       // #0B0F14
const CARD = [18, 24, 33];     // #121821
const GOLD = [200, 169, 106];  // #C8A96A
const GOLD_DARK = [168, 132, 66]; // #A88442
const WHITE = [255, 255, 255];

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - clamp01(t), 3);
}

function easeOutBack(t) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const x = clamp01(t);
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function blendPixel(rgba, x, y, rgb, alpha) {
  if (x < 0 || x >= W || y < 0 || y >= H || alpha <= 0) return;
  const idx = (y * W + x) * 4;
  const a = alpha > 1 ? 1 : alpha;
  const inv = 1 - a;
  rgba[idx] = Math.round(rgba[idx] * inv + rgb[0] * a);
  rgba[idx + 1] = Math.round(rgba[idx + 1] * inv + rgb[1] * a);
  rgba[idx + 2] = Math.round(rgba[idx + 2] * inv + rgb[2] * a);
  rgba[idx + 3] = 255;
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  let t = 0;
  if (lenSq > 0) {
    t = clamp01(((px - x1) * dx + (py - y1) * dy) / lenSq);
  }
  const cx = x1 + t * dx;
  const cy = y1 + t * dy;
  return Math.hypot(px - cx, py - cy);
}

// Precompute 24 celebratory particles
const PARTICLES = Array.from({ length: 24 }, (_, i) => {
  const angle = (i / 24) * Math.PI * 2 + (i % 2 === 0 ? 0.08 : -0.05);
  const speed = 78 + ((i * 29) % 58);
  const size = 2.4 + (i % 3) * 1.1;
  const color = i % 3 === 0 ? WHITE : i % 3 === 1 ? GOLD : GOLD_DARK;
  return { angle, speed, size, color };
});

function renderFrame(frameIdx) {
  const t = frameIdx / (FRAMES - 1);
  const rgba = new Uint8Array(W * H * 4);

  // Fill background #0B0F14 with subtle card vignette
  const cx = W / 2;
  const cy = H / 2;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const idx = (y * W + x) * 4;
      const d = Math.hypot(x - cx, y - cy) / (W * 0.52);
      const glow = Math.max(0, 1 - d) * 0.14 * easeOutCubic(t * 2);
      rgba[idx] = Math.round(BG[0] + (CARD[0] - BG[0]) * Math.max(0, 1 - d * 0.9) + GOLD[0] * glow);
      rgba[idx + 1] = Math.round(BG[1] + (CARD[1] - BG[1]) * Math.max(0, 1 - d * 0.9) + GOLD[1] * glow);
      rgba[idx + 2] = Math.round(BG[2] + (CARD[2] - BG[2]) * Math.max(0, 1 - d * 0.9) + GOLD[2] * glow);
      rgba[idx + 3] = 255;
    }
  }

  // Expanding gold ripple ring
  if (t > 0.12) {
    const rt = (t - 0.12) / 0.72;
    if (rt < 1) {
      const rr = 66 + easeOutCubic(rt) * 78;
      const ra = (1 - rt) * 0.55;
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const dist = Math.abs(Math.hypot(x - cx, y - cy) - rr);
          if (dist < 2.2) {
            blendPixel(rgba, x, y, GOLD, (1 - dist / 2.2) * ra);
          }
        }
      }
    }
  }

  // Main gold ring drawing from top (-PI/2)
  const ringProgress = easeOutCubic(t / 0.42);
  const ringScale = 0.85 + 0.15 * easeOutBack(t / 0.45);
  const r = 64 * ringScale;
  const strokeHalf = 4.2;

  for (let y = Math.floor(cy - r - 12); y <= Math.ceil(cy + r + 12); y++) {
    for (let x = Math.floor(cx - r - 12); x <= Math.ceil(cx + r + 12); x++) {
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.hypot(dx, dy);
      if (dist < r) {
        // Subtle inner translucent gold disc
        blendPixel(rgba, x, y, GOLD, 0.12 * ringProgress);
      }
      const dRing = Math.abs(dist - r);
      if (dRing < strokeHalf + 1) {
        let ang = Math.atan2(dy, dx) + Math.PI / 2;
        if (ang < 0) ang += Math.PI * 2;
        if (ang <= ringProgress * Math.PI * 2) {
          const aa = clamp01(strokeHalf + 0.8 - dRing);
          const grad = (x / W) * 0.5 + (y / H) * 0.5;
          const col = [
            Math.round(GOLD[0] * (1 - grad * 0.35) + GOLD_DARK[0] * grad * 0.35),
            Math.round(GOLD[1] * (1 - grad * 0.35) + GOLD_DARK[1] * grad * 0.35),
            Math.round(GOLD[2] * (1 - grad * 0.35) + GOLD_DARK[2] * grad * 0.35),
          ];
          blendPixel(rgba, x, y, col, aa);
        }
      }
    }
  }

  // Checkmark stroke animating in two segments
  const chkT = clamp01((t - 0.28) / 0.34);
  if (chkT > 0) {
    const p0 = [cx - 28 * ringScale, cy + 2 * ringScale];
    const p1 = [cx - 7 * ringScale, cy + 23 * ringScale];
    const p2 = [cx + 31 * ringScale, cy - 19 * ringScale];
    const seg1Len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    const seg2Len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const drawn = easeOutCubic(chkT) * (seg1Len + seg2Len);
    const half = 4.6;

    const minX = Math.floor(cx - 46);
    const maxX = Math.ceil(cx + 46);
    const minY = Math.floor(cy - 38);
    const maxY = Math.ceil(cy + 38);

    const s1Frac = clamp01(drawn / seg1Len);
    const e1x = p0[0] + (p1[0] - p0[0]) * s1Frac;
    const e1y = p0[1] + (p1[1] - p0[1]) * s1Frac;

    const s2Frac = clamp01((drawn - seg1Len) / seg2Len);
    const e2x = p1[0] + (p2[0] - p1[0]) * s2Frac;
    const e2y = p1[1] + (p2[1] - p1[1]) * s2Frac;

    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        let d = distToSegment(x, y, p0[0], p0[1], e1x, e1y);
        if (s2Frac > 0) {
          d = Math.min(d, distToSegment(x, y, p1[0], p1[1], e2x, e2y));
        }
        if (d < half + 1) {
          blendPixel(rgba, x, y, GOLD, clamp01(half + 0.8 - d));
        }
      }
    }
  }

  // Celebratory particle burst
  if (t > 0.25) {
    const pt = clamp01((t - 0.25) / 0.72);
    const alpha = Math.pow(1 - pt, 1.4);
    for (const p of PARTICLES) {
      const dist = 48 + easeOutCubic(pt) * p.speed;
      const px = cx + Math.cos(p.angle) * dist;
      const py = cy + Math.sin(p.angle) * dist + pt * pt * 26;
      const pr = p.size * (1 - pt * 0.45);
      for (let y = Math.floor(py - pr - 2); y <= Math.ceil(py + pr + 2); y++) {
        for (let x = Math.floor(px - pr - 2); x <= Math.ceil(px + pr + 2); x++) {
          const d = Math.hypot(x - px, y - py);
          if (d < pr + 1) {
            blendPixel(rgba, x, y, p.color, clamp01(pr + 0.7 - d) * alpha);
          }
        }
      }
    }
  }

  return rgba;
}

fs.mkdirSync(OUT_DIR, { recursive: true });
const gif = GIFEncoder();

for (let i = 0; i < FRAMES; i++) {
  const rgba = renderFrame(i);
  const palette = quantize(rgba, 64);
  const index = applyPalette(rgba, palette);
  gif.writeFrame(index, W, H, { palette, delay: DELAY });
}

gif.finish();
const bytes = gif.bytes();
fs.writeFileSync(OUT_FILE, bytes);
console.log(`Generated ${OUT_FILE} (${bytes.length} bytes, ${FRAMES} frames)`);
