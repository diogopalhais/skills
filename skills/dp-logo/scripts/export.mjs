// The export step both styles share: the output folder, the lockup, the app icons, the Open Graph
// image, the web manifest and head tags, and the report. Each style passes in how to draw its mark.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { png, svgDoc, textPath } from './lib.mjs';

/** Creates the output folder. Returns write(name, data), which also records each file name in files. */
export function createWriter(out) {
  mkdirSync(join(out, 'svg'), { recursive: true });
  const files = [];
  const write = (name, data) => {
    writeFileSync(join(out, name), data);
    files.push(name);
  };
  return { write, files };
}

/**
 * Horizontal lockup: the mark plus the name as paths, so it never depends on installed fonts.
 * nestMark(x, y, size) returns the mark as a nested <svg>.
 */
export function lockupSvg({ font, name, fg, nestMark }) {
  const H = 200, size = 120;
  const capH = (font.tables.os2?.sCapHeight ?? font.unitsPerEm * 0.72) / font.unitsPerEm;
  const t = textPath(font, name, 0, 0, size, -0.01);
  const gap = H * 0.32;
  const baseline = H / 2 + (capH * size) / 2;
  const w = Math.ceil(H + gap + t.width + 4);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${H}">${nestMark(0, 0, H)}<path transform="translate(${H + gap} ${baseline})" d="${t.d}" fill="${fg}"/></svg>`;
}

/**
 * App and PWA icons and the social avatar. tile(px) draws the icon; mask(px) keeps the mark inside
 * Android's 80% safe circle; social(px) survives a circle crop.
 */
export function writeAppIcons(write, { tile, mask, social }) {
  write('apple-touch-icon.png', png(tile(180), 180)); // opaque; iOS rounds the corners
  write('icon-192.png', png(tile(192), 192));
  write('icon-512.png', png(tile(512), 512));
  write('icon-mask.png', png(mask(512), 512));
  write('app-icon-1024.png', png(tile(1024), 1024)); // App Store: opaque, square corners
  write('social-avatar.png', png(social(400), 400));
}

/** The Open Graph image (1200x630): the mark, the name, and the tagline when there is one. */
export function ogImage({ nameFont, tagFont, name, tagline, fg, bg, nestMark }) {
  const W = 1200, H = 630, M = 96, size = 168;
  let nameSize = 88;
  let t = textPath(nameFont, name, 0, 0, nameSize, -0.015);
  const maxW = W - M * 2 - size - 64;
  if (t.width > maxW) {
    nameSize = Math.floor((nameSize * maxW) / t.width);
    t = textPath(nameFont, name, 0, 0, nameSize, -0.015);
  }
  const tag = tagline ? textPath(tagFont, tagline, 0, 0, 32) : null;
  const top = (H - (nameSize * 0.72 + (tag ? 28 + 32 * 0.72 : 0))) / 2;
  const tx = M + size + 64;
  let body = `<rect width="${W}" height="${H}" fill="${bg}"/>${nestMark(M, (H - size) / 2, size)}`;
  body += `<path transform="translate(${tx} ${top + nameSize * 0.72})" d="${t.d}" fill="${fg}"/>`;
  if (tag) body += `<path transform="translate(${tx} ${top + nameSize * 0.72 + 28 + 32 * 0.72})" d="${tag.d}" fill="${fg}" fill-opacity="0.62"/>`;
  return png(svgDoc(W, H, body), W);
}

/** The web manifest and the HTML head snippet. */
export function writeWebFiles(write, { name, themeColor, bg }) {
  write('manifest.webmanifest', JSON.stringify({
    name,
    short_name: name,
    icons: [
      { src: '/icon-192.png', type: 'image/png', sizes: '192x192' },
      { src: '/icon-512.png', type: 'image/png', sizes: '512x512' },
      { src: '/icon-mask.png', type: 'image/png', sizes: '512x512', purpose: 'maskable' },
    ],
    theme_color: themeColor,
    background_color: bg,
    display: 'standalone',
  }, null, 2));
  write('head.html', [
    '<link rel="icon" href="/favicon.ico" sizes="32x32">',
    '<link rel="icon" href="/favicon.svg" type="image/svg+xml">',
    '<link rel="apple-touch-icon" href="/apple-touch-icon.png">',
    '<link rel="manifest" href="/manifest.webmanifest">',
    `<meta name="theme-color" content="${themeColor}">`,
    '<meta property="og:image" content="https://<your-domain>/og-image.png">',
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    '<meta name="twitter:card" content="summary_large_image">',
  ].join('\n') + '\n');
}

/** Writes report.json and prints the summary: the folder, the file count and any contrast failures. */
export function finish({ write, files, out, report }) {
  write('report.json', JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ out, files: files.length, contrastFailures: report.contrast.filter((r) => !r.ok) }, null, 2));
}
