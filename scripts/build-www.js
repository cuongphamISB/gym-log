// Copy the web app into www/ for Android & iOS Capacitor builds (no service worker needed natively).
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const out = path.join(root, 'www');
const ITEMS = ['index.html', 'manifest.webmanifest', 'privacypolicy.html', 'css', 'js', 'img', 'icons'];
const REQUIRED_BUNDLES = [
  'css/app.css',
  'css/responsive.css',
  'js/logic.js',
  'js/seed.js',
  'js/program.js',
  'js/catalog-pro.js',
  'js/body-map.js',
  'js/programs-library.js',
  'js/tools-pro.js',
  'js/i18n.js',
  'js/install-guide.js',
  'js/store.js',
  'js/coach.js',
  'js/health.js',
  'js/micloud.js',
  'js/misync.js',
  'js/charts.js',
  'js/app.js',
];

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

for (const item of ITEMS) {
  const src = path.join(root, item);
  if (!fs.existsSync(src)) throw new Error(`Missing required web asset: ${item}`);
  fs.cpSync(src, path.join(out, item), { recursive: true });
}

for (const rel of REQUIRED_BUNDLES) {
  if (!fs.existsSync(path.join(out, rel))) {
    throw new Error(`Build verification failed — missing in www/: ${rel}`);
  }
}

console.log(`www/ ready (${REQUIRED_BUNDLES.length} core bundles verified)`);
