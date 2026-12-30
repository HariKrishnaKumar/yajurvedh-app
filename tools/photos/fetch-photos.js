/**
 * Fetches documentary-style landscape photos via official Unsplash or Pexels API
 * STRICTLY for:
 *   - Why Yajurvedh (8)
 *   - AI Enterprise Solutions — Yaju series (8)
 *
 * Reads UNSPLASH_ACCESS_KEY / PEXELS_API_KEY from ../.env without logging values.
 * Downloads originals into images/photos/raw/ and writes images/photos/sources.json.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const ENV_PATH = path.join(ROOT, '.env');
const OUT_DIR = path.join(ROOT, 'images/photos');
const RAW_DIR = path.join(OUT_DIR, 'raw');

const TARGETS = [
  // Why Yajurvedh (8)
  { group: 'Why Yajurvedh', id: 'recruitment', file: 'why-recruitment', title: 'Recruitment', query: 'recruiter reviewing resumes desk', alt: 'Recruiter reviewing candidate resumes at an office desk' },
  { group: 'Why Yajurvedh', id: 'internship-opportunities', file: 'why-internship', title: 'Internship Opportunities', query: 'intern working office desk laptop', alt: 'Intern working on a laptop at an office desk' },
  { group: 'Why Yajurvedh', id: 'workshop-by-ceos', file: 'why-ceo-workshop', title: 'Workshop by CEOs', query: 'speaker presenting conference stage audience', alt: 'Speaker presenting a leadership workshop on a conference stage' },
  { group: 'Why Yajurvedh', id: 'industry-visit', file: 'why-industry-visit', title: 'Industry Visit', query: 'visitors touring factory industrial plant', alt: 'Professionals touring a modern industrial plant facility' },
  { group: 'Why Yajurvedh', id: 'hr-summit', file: 'why-hr-summit', title: 'HR Summit', query: 'conference networking event people hall', alt: 'Attendees networking during an HR summit in a conference hall' },
  { group: 'Why Yajurvedh', id: 'live-projects', file: 'why-live-projects', title: 'Live Projects', query: 'developers coding team project screen', alt: 'Developers collaborating on a live project screen' },
  { group: 'Why Yajurvedh', id: 'entrepreneurship', file: 'why-entrepreneurship', title: 'Entrepreneurship', query: 'startup founders office brainstorming', alt: 'Startup founders brainstorming ideas in a bright office' },
  { group: 'Why Yajurvedh', id: 'tech-symposium', file: 'why-tech-symposium', title: 'Tech Symposium', query: 'technology conference presentation screen audience', alt: 'Audience watching a technology symposium presentation' },
  // AI Enterprise Solutions — Yaju series (8)
  { group: 'Yaju AI', id: 'yaju-san', file: 'ai-san', title: 'Yaju-San', query: 'data analytics business insight charts', alt: 'Business data analytics charts displayed for enterprise insights' },
  { group: 'Yaju AI', id: 'yaju-mesh', file: 'ai-mesh', title: 'Yaju-Mesh', query: 'knowledge sharing network people collaboration', alt: 'Team members collaborating and sharing knowledge in an office' },
  { group: 'Yaju AI', id: 'yaju-len', file: 'ai-len', title: 'Yaju-Len', query: 'cloud migration data center servers', alt: 'Enterprise data center server racks supporting cloud migration' },
  { group: 'Yaju AI', id: 'yaju-flip', file: 'ai-flip', title: 'Yaju-Flip', query: 'industrial plant engineering drawings', alt: 'Engineer reviewing industrial plant technical drawings' },
  { group: 'Yaju AI', id: 'yaju-mint', file: 'ai-mint', title: 'Yaju-Mint', query: 'edge computing devices machine learning', alt: 'Hardware devices used for edge computing and machine learning' },
  { group: 'Yaju AI', id: 'yaju-anex', file: 'ai-anex', title: 'Yaju-Anex', query: 'secure cloud data center network', alt: 'Secure cloud networking aisle inside a data center' },
  { group: 'Yaju AI', id: 'yaju-den', file: 'ai-den', title: 'Yaju-Den', query: 'enterprise knowledge management office documents', alt: 'Organized enterprise documentation and research materials in an office' },
  { group: 'Yaju AI', id: 'yaju-kiev', file: 'ai-kiev', title: 'Yaju-Kiev', query: 'governance compliance audit documents office', alt: 'Compliance and audit governance documents reviewed at a desk' },
];

function loadEnv(filePath) {
  const vars = {};
  if (!fs.existsSync(filePath)) return vars;
  for (const rawLine of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    const val = line.slice(eq + 1).trim().replace(/^['"]|['"]$/g, '');
    vars[key] = val;
  }
  return vars;
}

const env = loadEnv(ENV_PATH);
const UNSPLASH_KEY = process.env.UNSPLASH_ACCESS_KEY || env.UNSPLASH_ACCESS_KEY || '';
const PEXELS_KEY = process.env.PEXELS_API_KEY || env.PEXELS_API_KEY || '';

if (!UNSPLASH_KEY && !PEXELS_KEY) {
  console.error('Missing API key. Add UNSPLASH_ACCESS_KEY or PEXELS_API_KEY in .env.');
  process.exit(1);
}

fs.mkdirSync(RAW_DIR, { recursive: true });
const usedUrls = new Set();

async function searchUnsplash(query) {
  const url = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&orientation=landscape&per_page=10&content_filter=high`;
  const res = await fetch(url, {
    headers: { Authorization: `Client-ID ${UNSPLASH_KEY}`, 'Accept-Version': 'v1' },
  });
  if (!res.ok) throw new Error(`Unsplash HTTP ${res.status}`);
  const data = await res.json();
  const pick = (data.results || []).find(
    (p) => p.urls?.regular && !usedUrls.has(p.links?.html)
  ) || data.results?.[0];
  if (!pick) return null;
  usedUrls.add(pick.links?.html);
  // Request 1600px wide crisp JPEG for WebP conversion
  const downloadUrl = pick.urls?.raw
    ? `${pick.urls.raw}&w=1600&q=85&fit=max&fm=jpg`
    : pick.urls.regular;
  return {
    downloadUrl,
    ext: '.jpg',
    photographer: pick.user?.name || 'Unsplash Photographer',
    photographerUrl: pick.user?.links?.html || 'https://unsplash.com',
    pageUrl: pick.links?.html || 'https://unsplash.com',
    license: 'Unsplash',
    width: pick.width,
    height: pick.height,
  };
}

async function searchPexels(query) {
  const url = `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&orientation=landscape&per_page=10`;
  const res = await fetch(url, {
    headers: { Authorization: PEXELS_KEY },
  });
  if (!res.ok) throw new Error(`Pexels HTTP ${res.status}`);
  const data = await res.json();
  const pick = (data.photos || []).find(
    (p) => p.src?.large2x && !usedUrls.has(p.url)
  ) || data.photos?.[0];
  if (!pick) return null;
  usedUrls.add(pick.url);
  return {
    downloadUrl: pick.src?.large2x || pick.src?.large || pick.src?.original,
    ext: '.jpg',
    photographer: pick.photographer || 'Pexels Photographer',
    photographerUrl: pick.photographer_url || 'https://www.pexels.com',
    pageUrl: pick.url || 'https://www.pexels.com',
    license: 'Pexels',
    width: pick.width,
    height: pick.height,
  };
}

async function run() {
  const sources = [];
  for (const t of TARGETS) {
    let pick = null;
    try {
      if (UNSPLASH_KEY) pick = await searchUnsplash(t.query);
    } catch (e) {
      console.warn(`  [unsplash fallback] ${t.file}: ${e.message}`);
    }
    if (!pick && PEXELS_KEY) {
      try {
        pick = await searchPexels(t.query);
      } catch (e) {
        console.warn(`  [pexels error] ${t.file}: ${e.message}`);
      }
    }
    if (!pick) {
      console.error(`  MISS ${t.file} (${t.query})`);
      sources.push({ ...t, status: 'not found' });
      continue;
    }

    const imgRes = await fetch(pick.downloadUrl);
    if (!imgRes.ok) {
      console.error(`  FAIL download ${t.file}: HTTP ${imgRes.status}`);
      sources.push({ ...t, status: 'download failed' });
      continue;
    }
    const buf = Buffer.from(await imgRes.arrayBuffer());
    const rawFile = path.join(RAW_DIR, `${t.file}${pick.ext}`);
    fs.writeFileSync(rawFile, buf);
    console.log(`  OK   ${t.file} <- ${pick.license} (${pick.photographer}, ${(buf.length / 1024).toFixed(0)} KB)`);
    sources.push({
      id: t.id,
      group: t.group,
      file: t.file,
      title: t.title,
      alt: t.alt,
      rawPath: path.relative(ROOT, rawFile).replace(/\\/g, '/'),
      photographer: pick.photographer,
      photographerUrl: pick.photographerUrl,
      url: pick.pageUrl,
      license: pick.license,
      status: 'downloaded',
    });
  }

  fs.writeFileSync(path.join(OUT_DIR, 'sources.json'), JSON.stringify(sources, null, 2), 'utf8');
  console.log(`\nSaved metadata to images/photos/sources.json (${sources.filter((s) => s.status === 'downloaded').length}/${TARGETS.length} downloaded)`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
