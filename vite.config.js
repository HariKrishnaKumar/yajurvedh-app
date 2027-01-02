import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';

function copyDir(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function collectFiles(dir, baseDir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectFiles(full, baseDir, out);
    } else {
      const rel = './' + path.relative(baseDir, full).replace(/\\/g, '/');
      if (rel !== './sw.js' && !rel.endsWith('.map')) {
        out.push(rel);
      }
    }
  }
  return out;
}

function pwaAssetsPlugin() {
  return {
    name: 'yajurvedh-pwa-assets',
    closeBundle() {
      const root = process.cwd();
      const dist = path.join(root, 'dist');
      for (const dir of ['icons', 'images', 'videos', 'assets']) {
        copyDir(path.join(root, dir), path.join(dist, dir));
      }
      for (const file of ['manifest.webmanifest', 'credits.json', '404.html']) {
        const src = path.join(root, file);
        if (fs.existsSync(src)) {
          fs.copyFileSync(src, path.join(dist, file));
        }
      }
      // Ensure GitHub Pages serves everything cleanly without Jekyll processing
      fs.writeFileSync(path.join(dist, '.nojekyll'), '', 'utf-8');

      // Inject relative precache list into dist/sw.js
      const swSrc = path.join(root, 'sw.js');
      if (fs.existsSync(swSrc)) {
        const files = collectFiles(dist, dist)
          .filter((f) => !f.endsWith('.mp4') && !f.endsWith('/.nojekyll') && !f.includes('/cards/') && !f.includes('/photos/'))
          .map((f) => encodeURI(f))
          .sort();
        const precacheList = ['./', ...files];
        let swContent = fs.readFileSync(swSrc, 'utf-8');
        const marker = /const PRECACHE_URLS = \[[\s\S]*?\];/;
        const replacement = `const PRECACHE_URLS = ${JSON.stringify(precacheList, null, 2)};`;
        if (marker.test(swContent)) {
          swContent = swContent.replace(marker, replacement);
        }
        fs.writeFileSync(path.join(dist, 'sw.js'), swContent, 'utf-8');
      }
    },
  };
}

export default defineConfig({
  base: './',
  server: {
    port: 5173,
    strictPort: false,
  },
  preview: {
    port: 4173,
    strictPort: false,
  },
  build: {
    outDir: 'dist',
    assetsDir: 'bundle',
    sourcemap: false,
    target: 'es2020',
  },
  plugins: [pwaAssetsPlugin()],
});
