# Yajurvedh PWA

**Next gen, Built-to-last, Values-driven HR Enterprise**

Live GitHub Pages URL (after enabling Pages):  
**https://harikrishnakumar.github.io/yajurvedh-app/**

## Features
- Dark / Light inverse theme toggle (`yv:theme`, respects `prefers-color-scheme`, updates `<meta name="theme-color">` and web manifest)
- 5 switchable offline SVG icon packs (`Phosphor`, `Lucide`, `Material Symbols`, `Tabler`, `Ionicons`)
- 5 Google Font families (`Poppins`, `Playfair Display`, `Space Grotesk`, `Fraunces`, `Manrope`)
- 3 geometry styles (`Classic`, `Modern`, `Minimal`) + compact layout & reduce motion toggles (`yv:appearance`)
- Real Yajurvedh content: Hero, 3 Edge pillars, 8 Programs Offered, 8 Why Yajurvedh offerings, and 8 Yaju AI Enterprise Solutions
- Role-aware Dashboard (`Candidate`, `Customer`, `Admin`, `Worker`) sharing a unified card component
- Motion stack (`motion`, `animejs`, `lottie-web` light, `two.js`, `konva`, `@tweenjs/tween.js`, `shifty`, `ola`) with dynamic code-splitting
- Offline-ready Service Worker (`sw.js`) & Web App Manifest (`manifest.webmanifest`)

## Local Development
```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # production build in ./dist
npm run preview   # http://localhost:4173
```

## GitHub Pages Deployment
This repository includes `.github/workflows/deploy.yml` configured with relative Vite base (`./`) and hash routing (`#/`) so all assets and routes work cleanly at `/yajurvedh-app/`.

1. Open `https://github.com/HariKrishnaKumar/yajurvedh-app`
2. Go to **Settings → Pages**
3. Under **Build and deployment → Source**, choose **GitHub Actions**
4. Push to `main` (or trigger from the **Actions** tab)
5. Live at `https://harikrishnakumar.github.io/yajurvedh-app/`
