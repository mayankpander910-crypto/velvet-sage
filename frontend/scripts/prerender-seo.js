#!/usr/bin/env node
/**
 * Post-build helper: writes per-route static HTML shells into dist/ so that
 * crawlers and link-preview bots (which don't execute JS) still get a correct
 * <title>, meta description and Open Graph tags for every public page.
 *
 * The Vue SPA hydrates over the top, so there is no behaviour change for users.
 * Run automatically after `vite build` via the "postbuild" npm script.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dist = join(__dirname, '..', 'dist');
const indexPath = join(dist, 'index.html');

if (!existsSync(indexPath)) {
  console.error('[prerender-seo] dist/index.html not found — run `vite build` first.');
  process.exit(0);
}

const base = readFileSync(indexPath, 'utf8');
const SITE = process.env.SITE_URL || 'https://velvetsage.in';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

const routes = [
  { path: 'services', title: 'Our Services & Price Guide — Velvet & Sage Hair Studio, Vadodara', description: 'Explore haircuts, colour & highlights, styling and restorative treatments. Transparent prices and instant online booking.' },
  { path: 'about', title: 'About Us — Velvet & Sage Hair Studio, Vadodara', description: 'The story, ethos and values behind Velvet & Sage Hair Studio on Gotri–Sevasi Road, Vadodara.' },
  { path: 'team', title: 'Meet The Team — Velvet & Sage Hair Studio, Vadodara', description: 'Meet the stylists and colourists behind Velvet & Sage — specialties, working days and direct booking.' },
  { path: 'gallery', title: 'Gallery — Velvet & Sage Hair Studio, Vadodara', description: 'Transformations from Velvet & Sage — balayage, lived-in blondes, precision cuts, glossy blowouts and occasion hair.' },
  { path: 'contact', title: 'Contact & Location — Velvet & Sage Hair Studio, Vadodara', description: 'Find Velvet & Sage on Gotri–Sevasi Road, Vadodara. Hours, phone, WhatsApp, email and contact form.' },
  { path: 'book', title: 'Book an Appointment — Velvet & Sage Hair Studio, Vadodara', description: 'Book your appointment in under a minute — choose services, stylist, date and time.' },
];

function inject(html, { title, description, path }) {
  const url = `${SITE}/${path ? path + '/' : ''}`;
  return html
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*(")/, `$1${esc(description)}$2`)
    .replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${esc(title)}$2`)
    .replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${esc(description)}$2`)
    .replace('</head>', `  <link rel="canonical" href="${url}" />\n  </head>`);
}

let written = 0;
for (const r of routes) {
  const dir = join(dist, r.path);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), inject(base, r), 'utf8');
  written++;
}
console.log(`[prerender-seo] wrote ${written} static route shells into dist/`);
