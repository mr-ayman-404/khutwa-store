/**
 * KHUTWA logo asset builder
 *
 * The logo artwork lives in `src/brand/logo-paths.ts` as pure vector outlines.
 * This zero-dependency script exports it as standalone SVG files and the favicon.
 *
 * The logo has no palette of its own: every export uses the v7 identity tokens.
 *   - ink #181818 draws the line art & lettering, accent #7E6545 the sole
 *   - public/brand/khutwa-logo.svg        full lockup, identity colours
 *   - public/brand/khutwa-mark.svg        standalone calligraphic mark, identity colours
 *   - public/favicon.svg                  the mark on the ivory page base
 *
 * Run: npm run build:logo  (Node 22.18+/24 imports the .ts data file directly)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

// v7 palette tokens (mirrors src/styles/tokens.css) — no separate logo colours.
const INK = '#181818';
const ACCENT = '#7E6545';
const PAGE = '#F6F4EF';

const { LOGO_FULL, LOGO_MARK } = await import(pathToFileURL(path.join(ROOT, 'src/brand/logo-paths.ts')).href);

const standalone = (art, ink, accent) =>
  [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${art.viewBox}" role="img" aria-label="KHUTWA — خطوة">`,
    `  <path fill="${ink}" fill-rule="evenodd" d="${art.inkD}"/>`,
    `  <path fill="${accent}" fill-rule="evenodd" d="${art.soleD}"/>`,
    '</svg>',
    '',
  ].join('\n');

const outBrand = path.join(ROOT, 'public', 'brand');
fs.mkdirSync(outBrand, { recursive: true });
fs.writeFileSync(path.join(outBrand, 'khutwa-logo.svg'), standalone(LOGO_FULL, INK, ACCENT), 'utf8');
fs.writeFileSync(path.join(outBrand, 'khutwa-mark.svg'), standalone(LOGO_MARK, INK, ACCENT), 'utf8');
// Standalone exports that are no longer part of the light-only identity.
for (const obsolete of ['khutwa-logo-dark.svg', 'khutwa-mark-dark.svg']) {
  fs.rmSync(path.join(outBrand, obsolete), { force: true });
}

// ---- favicon: the mark centred on a rounded ivory plate --------------------
const SIZE = 400;
const scale = 344 / LOGO_MARK.width;
const tx = (SIZE - LOGO_MARK.width * scale) / 2;
const ty = (SIZE - LOGO_MARK.height * scale) / 2;
const favicon = [
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}">`,
  `  <rect x="4" y="4" width="${SIZE - 8}" height="${SIZE - 8}" rx="88" fill="${PAGE}"/>`,
  `  <g transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${scale.toFixed(5)})">`,
  `    <path fill="${INK}" fill-rule="evenodd" d="${LOGO_MARK.inkD}"/>`,
  `    <path fill="${ACCENT}" fill-rule="evenodd" d="${LOGO_MARK.soleD}"/>`,
  '  </g>',
  '</svg>',
  '',
].join('\n');
fs.writeFileSync(path.join(ROOT, 'public', 'favicon.svg'), favicon, 'utf8');

console.log('logo assets written: public/brand/khutwa-{logo,mark}.svg + public/favicon.svg');
