// Builds a full logo set: a deterministic hashvatar avatar (https://www.hashvatar.com/) as the
// background, with a shapes.gallery shape on top as the logo. The same string always gives the same avatar.
//
//   node build.mjs <logo.json> [--out <folder>]
//
// Config: { name, hash?, mode?: "gradient" | "dither", container?: "circle" | "squircle" | "square",
//           shape?: <shapes.gallery number>, shapeScale?, shapeColor?, shapeTransform?,
//           tones?: [hex...], cells?: number, tagline?, palette?: { fg, bg, dark: { fg, bg } }, themeColor?, out? }
import { createCanvas } from '@napi-rs/canvas';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';
import opentype from 'opentype.js';
import pngToIco from 'png-to-ico';

// hashvatar draws on an HTML canvas. Give it a Node canvas instead.
globalThis.document ??= { createElement: () => createCanvas(1, 1) };
const { renderHashvatar, hashToColors, oklchToHex } = await import('hashvatar');

const HERE = dirname(fileURLToPath(import.meta.url));
const VB = 256; // every mark uses viewBox 0 0 256 256, the same as the shapes.gallery shapes

// --- Config ---------------------------------------------------------------------------
const args = process.argv.slice(2);
const cfgFile = args.find((a) => a.endsWith('.json'));
if (!cfgFile) {
  console.error('usage: node build.mjs <logo.json> [--out <folder>]');
  process.exit(2);
}
const cfg = JSON.parse(readFileSync(cfgFile, 'utf8'));
const baseDir = dirname(resolve(cfgFile));
const outIdx = args.indexOf('--out');
const OUT = resolve(outIdx >= 0 ? args[outIdx + 1] : join(baseDir, cfg.out ?? 'brand'));
if (!cfg.name) throw new Error('name is required');
const hash = cfg.hash ?? cfg.name;
const mode = cfg.mode ?? 'gradient';
if (!['gradient', 'dither'].includes(mode)) throw new Error(`mode must be gradient or dither, got ${mode}`);
const container = cfg.container ?? 'squircle';
const shape = cfg.shape ?? null; // a shapes.gallery number; null gives the avatar alone
if (shape !== null && !Number.isInteger(shape)) throw new Error(`shape must be a shapes.gallery number, got ${shape}`);
const shapeScale = cfg.shapeScale ?? 0.58;
const tones = cfg.tones;
const cells = cfg.cells ?? 20;

// --- Helpers --------------------------------------------------------------------------
const fonts = new Map();
function loadFont(path, weight = 600) {
  const file = path ?? join(HERE, 'node_modules/@fontsource/inter/files', `inter-latin-${weight}-normal.woff`);
  if (!fonts.has(file)) {
    const buf = readFileSync(file);
    fonts.set(file, opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)));
  }
  return fonts.get(file);
}
// Glyph-by-glyph layout with kerning; opentype.js shaping fails on Inter's ccmp lookups.
function textPath(font, text, x, y, size, letterSpacing = 0) {
  const scale = size / font.unitsPerEm;
  const glyphs = [...text].map((ch) => font.charToGlyph(ch));
  let cursor = x;
  const parts = [];
  glyphs.forEach((g, i) => {
    parts.push(g.getPath(cursor, y, size).toPathData(2));
    const last = i === glyphs.length - 1;
    cursor += (g.advanceWidth + (last ? 0 : font.getKerningValue(g, glyphs[i + 1]))) * scale + (last ? 0 : letterSpacing * size);
  });
  return { d: parts.join(' '), width: cursor - x };
}
const svgDoc = (w, h, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
const png = (svg, width) =>
  new Resvg(svg, { fitTo: { mode: 'width', value: width }, font: { loadSystemFonts: false } }).render().asPng();
function contrast(a, b) {
  const lum = (hex) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
  return Math.round(((l1 + 0.05) / (l2 + 0.05)) * 100) / 100;
}
const hex = (r, g, b) => '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');

// --- The avatar -----------------------------------------------------------------------
function avatarCanvas(size, extra = {}) {
  const c = createCanvas(1, 1);
  c.style = {};
  renderHashvatar(c, { hash, size, mode, tones, ...extra });
  return c;
}
const colors = hashToColors(hash, tones, mode === 'gradient' ? 4 : 2).map(oklchToHex);

// Gradient: a raster image. Rendered once at 1024 px and embedded as JPEG (smooth gradients, small file).
let gradientUri;
if (mode === 'gradient') {
  gradientUri = `data:image/jpeg;base64,${avatarCanvas(1024).toBuffer('image/jpeg', 92).toString('base64')}`;
}

// Dither: true vector. Rendering at `n` px with one pixel per cell gives the same pattern as a large
// render with n cells, so each pixel becomes one square in the SVG.
const ditherCache = new Map();
function dither(n) {
  if (!ditherCache.has(n)) {
    const { data } = avatarCanvas(n, { dotScale: 1 }).getContext('2d').getImageData(0, 0, n, n);
    const s = VB / n;
    let d = '';
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; ) {
        const on = (i) => hex(data[(y * n + i) * 4], data[(y * n + i) * 4 + 1], data[(y * n + i) * 4 + 2]) === colors[0];
        if (!on(x)) { x++; continue; }
        let len = 1;
        while (x + len < n && on(x + len)) len++;
        d += `M${+(x * s).toFixed(3)} ${+(y * s).toFixed(3)}h${+(len * s).toFixed(3)}v${+s.toFixed(3)}h${-(len * s).toFixed(3)}z`;
        x += len;
      }
    }
    ditherCache.set(n, d);
  }
  return ditherCache.get(n);
}
// Fewer, larger cells at favicon sizes, so the pattern still reads.
const cellsFor = (px) => (px <= 16 ? Math.min(cells, 8) : px <= 32 ? Math.min(cells, 16) : cells);

function avatarInner(px, one) {
  if (mode === 'gradient') {
    return one ? `<rect width="${VB}" height="${VB}" fill="${one}"/>` : `<image href="${gradientUri}" width="${VB}" height="${VB}" preserveAspectRatio="none"/>`;
  }
  const d = dither(cellsFor(px));
  return one ? `<path d="${d}" fill="${one}"/>` : `<rect width="${VB}" height="${VB}" fill="${colors[1]}"/><path d="${d}" fill="${colors[0]}"/>`;
}

// --- The container (the avatar's outline) and the logo shape on top ---------------------
function containerElement(fill) {
  if (container === 'circle') return `<circle cx="128" cy="128" r="128" fill="${fill}"/>`;
  if (container === 'square') return `<rect width="${VB}" height="${VB}" fill="${fill}"/>`;
  if (container === 'squircle') {
    const n = 5, pts = [];
    for (let i = 0; i < 160; i++) {
      const t = (i / 160) * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t);
      pts.push(`${(128 + 128 * Math.sign(c) * Math.abs(c) ** (2 / n)).toFixed(2)} ${(128 + 128 * Math.sign(s) * Math.abs(s) ** (2 / n)).toFixed(2)}`);
    }
    return `<path d="M${pts.join('L')}Z" fill="${fill}"/>`;
  }
  throw new Error(`container must be circle, squircle or square, got ${container}`);
}
const SHAPE_BODY = (() => {
  if (shape === null) return null;
  const cache = join(process.env.XDG_CACHE_HOME ?? join(homedir(), '.cache'), 'dp-logo', 'shapes');
  const file = join(cache, `shape-${shape}.svg`);
  if (!existsSync(file)) throw new Error(`${file} is missing. Run the dp-logo skill's scripts/shapes.mjs first.`);
  return readFileSync(file, 'utf8').replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
})();
/** The logo shape in one color, centered at `k` of the 256 box. `shapeTransform` (for example a rotation) changes it first. */
function placedShape(k, fill) {
  if (!SHAPE_BODY) return '';
  const off = (VB * (1 - k)) / 2;
  const inner = SHAPE_BODY.replaceAll('"FG"', `"${fill}"`);
  return `<g transform="translate(${off} ${off}) scale(${k})">${cfg.shapeTransform ? `<g transform="${cfg.shapeTransform}">${inner}</g>` : inner}</g>`;
}
// A larger logo shape at favicon sizes, so it still reads at 16 and 32 px.
const scaleFor = (px) => (px <= 48 ? Math.max(shapeScale, 0.7) : shapeScale);
let maskId = 0;
/**
 * The mark: the avatar cut to the container, with the logo shape on top. `px` is the rendered size.
 * With `one`, it is the container in one color with the logo shape cut out.
 */
function markBody(px, one) {
  const id = `s${maskId++}`;
  if (one) {
    return `<defs><mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${VB}" height="${VB}">${containerElement('#fff')}${placedShape(scaleFor(px), '#000')}</mask></defs><rect width="${VB}" height="${VB}" fill="${one}" mask="url(#${id})"/>`;
  }
  return `<defs><mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${VB}" height="${VB}">${containerElement('#fff')}</mask></defs><g mask="url(#${id})">${avatarInner(px)}</g>${placedShape(scaleFor(px), shapeColor)}`;
}
const nestMark = (x, y, size, one) =>
  `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 ${VB} ${VB}">${markBody(size, one)}</svg>`;
const markSvg = (px, one) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VB} ${VB}">${markBody(px, one)}</svg>`;

// App icons, the maskable icon and the social avatar: the avatar edge to edge (the platform crops it),
// with the logo shape at scale `k`.
const tile = (px, k = shapeScale) =>
  svgDoc(px, px, `<svg width="${px}" height="${px}" viewBox="0 0 ${VB} ${VB}">${avatarInner(px)}${placedShape(k, shapeColor)}</svg>`);

// --- Palette for the name and backgrounds -----------------------------------------------
// The avatar has its own colors. The palette only sets the text and background colors around it.
const byLum = [...colors].sort((a, b) => contrast(a, '#000000') - contrast(b, '#000000'));
const darkest = byLum[0];
const PAPER = '#F6F5F2', INK = '#14110F';
const pal = {
  fg: cfg.palette?.fg ?? (contrast(darkest, PAPER) >= 7 ? darkest : INK),
  bg: cfg.palette?.bg ?? PAPER,
};
pal.dark = {
  fg: cfg.palette?.dark?.fg ?? pal.bg,
  bg: cfg.palette?.dark?.bg ?? INK,
};
const themeColor = cfg.themeColor ?? colors[0];

// Relative luminance and contrast for raw pixels.
const lumOf = (r, g, b) => [r, g, b].map((v) => v / 255)
  .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  .reduce((acc, c, i) => acc + c * [0.2126, 0.7152, 0.0722][i], 0);
const lumHex = (h) => lumOf(...[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
const ratio = (l1, l2) => (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
// The logo shape's color: the paper or the ink color, whichever stands out more from the avatar pixels
// under the shape. The score is the contrast that 90% of those pixels reach.
const N = 128;
const under = (() => {
  if (!SHAPE_BODY) return [];
  const render = (body) => new Resvg(svgDoc(N, N, `<svg width="${N}" height="${N}" viewBox="0 0 ${VB} ${VB}">${body}</svg>`), { font: { loadSystemFonts: false } }).render().pixels;
  const av = render(avatarInner(N));
  const sh = render(placedShape(shapeScale, '#ffffff'));
  const lums = [];
  for (let i = 0; i < N * N; i++) if (sh[i * 4 + 3] > 200) lums.push(lumOf(av[i * 4], av[i * 4 + 1], av[i * 4 + 2]));
  return lums;
})();
const shapeScore = (color) => {
  if (!under.length) return Infinity;
  const l = lumHex(color);
  const rs = under.map((u) => ratio(l, u)).sort((a, b) => a - b);
  return Math.round(rs[Math.floor(rs.length * 0.1)] * 100) / 100;
};
// Prefer the palette colors; use white or near-black only when neither reaches 3:1.
const best = (cands) => cands.map((c) => [c, shapeScore(c)]).sort((a, b) => b[1] - a[1])[0];
const shapeColor = cfg.shapeColor ?? (() => {
  const brand = best([pal.bg, pal.fg]);
  if (brand[1] >= 3) return brand[0];
  const plain = best(['#ffffff', '#111111']);
  return plain[1] > brand[1] ? plain[0] : brand[0];
})();

// The mark's edge color decides whether it stands out from a background: average the opaque
// pixels within 6% of the shape's outline.
function edgeColor() {
  const N = 200, R = Math.round(N * 0.06);
  const img = new Resvg(svgDoc(N, N, nestMark(0, 0, N)), { font: { loadSystemFonts: false } }).render();
  const px = img.pixels;
  const alpha = (x, y) => (x < 0 || y < 0 || x >= N || y >= N ? 0 : px[(y * N + x) * 4 + 3]);
  let r = 0, g = 0, b = 0, n = 0;
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      if (alpha(x, y) < 250) continue;
      if (![[R, 0], [-R, 0], [0, R], [0, -R], [R, R], [-R, -R], [R, -R], [-R, R]].some(([dx, dy]) => alpha(x + dx, y + dy) < 128)) continue;
      const i = (y * N + x) * 4;
      r += px[i]; g += px[i + 1]; b += px[i + 2]; n++;
    }
  }
  return n ? hex(Math.round(r / n), Math.round(g / n), Math.round(b / n)) : colors[0];
}
const edge = edgeColor();
// When the mark fades on a dark browser tab, the favicon gets a rounded paper tile behind it
// (favicon.svg: in dark mode only; favicon.ico: always, because it cannot follow the theme).
const favTile = cfg.faviconTile ?? contrast(edge, '#2b2b2b') < 3;
const contrastReport = [
  ...(SHAPE_BODY ? [['logo shape on the avatar (90% of pixels)', shapeColor, '(avatar)', 3, shapeScore(shapeColor)]] : []),
  ['name on light background', pal.fg, pal.bg, 4.5],
  ['name on dark background', pal.dark.fg, pal.dark.bg, 4.5],
  ['mark edge on light background', edge, pal.bg, 3],
  ['mark edge on dark background', edge, pal.dark.bg, 3],
  ['mark edge on light browser tab', edge, '#f1f1f1', 3],
  favTile
    ? ['mark edge on its favicon tile (dark tab)', edge, pal.bg, 3]
    : ['mark edge on dark browser tab', edge, '#2b2b2b', 3],
].map(([what, a, b, min, given]) => {
  const r = given ?? contrast(a, b);
  return { what, a, b, ratio: r, min, ok: r >= min };
});

// --- Write the files ------------------------------------------------------------------
mkdirSync(join(OUT, 'svg'), { recursive: true });
const files = [];
const write = (name, data) => { writeFileSync(join(OUT, name), data); files.push(name); };
const nameFont = loadFont(cfg.font ? join(baseDir, cfg.font) : undefined, 600);
const regFont = loadFont(undefined, 400);

write('svg/mark.svg', markSvg(1024));
write('svg/mark-black.svg', markSvg(1024, '#000000'));
write('svg/mark-white.svg', markSvg(1024, '#ffffff'));

const lockup = (colors) => {
  const H = 200, size = 120;
  const capH = (nameFont.tables.os2?.sCapHeight ?? nameFont.unitsPerEm * 0.72) / nameFont.unitsPerEm;
  const t = textPath(nameFont, cfg.name, 0, 0, size, -0.01);
  const gap = H * 0.32;
  const w = Math.ceil(H + gap + t.width + 4);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${H}">${nestMark(0, 0, H)}<path transform="translate(${H + gap} ${H / 2 + (capH * size) / 2})" d="${t.d}" fill="${colors.fg}"/></svg>`;
};
write('svg/lockup.svg', lockup(pal));
write('svg/lockup-dark.svg', lockup(pal.dark));

// The favicon tile: a rounded paper square with the mark at 76%.
const TILE = `<rect width="${VB}" height="${VB}" rx="${VB * 0.22}" fill="${pal.bg}"/>`;
const tiledMark = (px) =>
  svgDoc(px, px, `<svg width="${px}" height="${px}" viewBox="0 0 ${VB} ${VB}">${TILE}<g transform="translate(30.72 30.72) scale(0.76)">${markBody(px)}</g></svg>`);
{
  let body = markBody(32);
  if (favTile) {
    body = `<style>.t{display:none}@media (prefers-color-scheme:dark){.t{display:inline}.m{transform:translate(30.72px,30.72px) scale(.76)}}</style>`
      + TILE.replace('<rect ', '<rect class="t" ') + `<g class="m">${body}</g>`;
  }
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VB} ${VB}">${body}</svg>`;
  // A small embedded image keeps favicon.svg light.
  if (mode === 'gradient') svg = svg.replace(gradientUri, `data:image/jpeg;base64,${avatarCanvas(128).toBuffer('image/jpeg', 90).toString('base64')}`);
  write('favicon.svg', svg);
}
write('favicon.ico', await pngToIco([16, 32, 48].map((px) => png(favTile ? tiledMark(px) : svgDoc(px, px, nestMark(0, 0, px)), px))));

write('apple-touch-icon.png', png(tile(180), 180)); // opaque; iOS rounds the corners
write('icon-192.png', png(tile(192), 192));
write('icon-512.png', png(tile(512), 512));
write('icon-mask.png', png(tile(512, Math.min(shapeScale, 0.5)), 512)); // the logo shape stays inside the 80% safe circle
write('app-icon-1024.png', png(tile(1024), 1024)); // App Store: opaque, square corners
write('social-avatar.png', png(tile(400, Math.min(shapeScale, 0.55)), 400)); // survives a circle crop

{ // Open Graph image (1200x630)
  const W = 1200, H = 630, M = 96, size = 168;
  let nameSize = 88;
  let t = textPath(nameFont, cfg.name, 0, 0, nameSize, -0.015);
  const maxW = W - M * 2 - size - 64;
  if (t.width > maxW) { nameSize = Math.floor((nameSize * maxW) / t.width); t = textPath(nameFont, cfg.name, 0, 0, nameSize, -0.015); }
  const tag = cfg.tagline ? textPath(regFont, cfg.tagline, 0, 0, 32) : null;
  const top = (H - (nameSize * 0.72 + (tag ? 28 + 32 * 0.72 : 0))) / 2;
  const tx = M + size + 64;
  let body = `<rect width="${W}" height="${H}" fill="${pal.bg}"/>${nestMark(M, (H - size) / 2, size)}`;
  body += `<path transform="translate(${tx} ${top + nameSize * 0.72})" d="${t.d}" fill="${pal.fg}"/>`;
  if (tag) body += `<path transform="translate(${tx} ${top + nameSize * 0.72 + 28 + 32 * 0.72})" d="${tag.d}" fill="${pal.fg}" fill-opacity="0.62"/>`;
  write('og-image.png', png(svgDoc(W, H, body), W));
}

write('manifest.webmanifest', JSON.stringify({
  name: cfg.name,
  short_name: cfg.name,
  icons: [
    { src: '/icon-192.png', type: 'image/png', sizes: '192x192' },
    { src: '/icon-512.png', type: 'image/png', sizes: '512x512' },
    { src: '/icon-mask.png', type: 'image/png', sizes: '512x512', purpose: 'maskable' },
  ],
  theme_color: themeColor,
  background_color: pal.bg,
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

{ // Preview board: one column with every check.
  const W = 420, X = 20, IW = W - 40, GRAY = '#8a8a8a';
  const txt = (f, s, x, y, size, fill) => `<path d="${textPath(f, s, x, y, size).d}" fill="${fill}"/>`;
  let y = 20, s = '';
  s += txt(nameFont, cfg.name, X, y + 18, 20, '#111'); y += 28;
  s += txt(regFont, `hash "${hash}" · ${mode} · ${container}${shape !== null ? ` · shape ${shape}` : ''}`, X, y + 12, 11, GRAY); y += 18;
  if (tones) { s += txt(regFont, `tones ${tones.join(' ')}`, X, y + 12, 11, GRAY); y += 18; }
  y += 8;
  const half = (IW - 12) / 2;
  for (const [i, bg] of [pal.bg, pal.dark.bg].entries()) {
    s += `<rect x="${X + i * (half + 12)}" y="${y}" width="${half}" height="${half}" fill="${bg}"/>`;
    s += nestMark(X + i * (half + 12) + half * 0.2, y + half * 0.2, half * 0.6);
  }
  y += half + 12;
  const q = (IW - 36) / 4;
  const icons = [
    ['app icon', `<svg x="0" y="0" width="${q}" height="${q}" viewBox="0 0 1024 1024"><clipPath id="r"><rect width="1024" height="1024" rx="229"/></clipPath><g clip-path="url(#r)">${tile(1024).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g></svg>`],
    ['maskable', `<svg x="0" y="0" width="${q}" height="${q}" viewBox="0 0 512 512"><clipPath id="c"><circle cx="256" cy="256" r="256"/></clipPath><g clip-path="url(#c)">${tile(512, Math.min(shapeScale, 0.5)).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g></svg>`],
    ['one color', `<rect width="${q}" height="${q}" fill="#fff" stroke="#e5e5e5"/>${nestMark(q * 0.2, q * 0.2, q * 0.6, '#000000')}`],
    ['one color', `<rect width="${q}" height="${q}" fill="#000"/>${nestMark(q * 0.2, q * 0.2, q * 0.6, '#ffffff')}`],
  ];
  icons.forEach(([label, el], i) => {
    s += `<g transform="translate(${X + i * (q + 12)} ${y})">${el}</g>`;
    s += txt(regFont, label, X + i * (q + 12), y + q + 18, 11, GRAY);
  });
  y += q + 36;
  for (const [tabBg, color, dark] of [['#f1f1f1', '#222', false], ['#2b2b2b', '#eee', true]]) {
    const fav = (px) => png(dark && favTile ? tiledMark(px) : svgDoc(px, px, nestMark(0, 0, px)), px).toString('base64');
    s += `<rect x="${X}" y="${y}" width="${IW}" height="36" rx="8" fill="${tabBg}"/>`;
    s += `<image x="${X + 12}" y="${y + 10}" width="16" height="16" href="data:image/png;base64,${fav(16)}"/>`;
    s += txt(regFont, cfg.name, X + 38, y + 23, 13, color);
    s += txt(regFont, '16px and 32px', X + IW - 150, y + 23, 11, GRAY);
    s += `<image x="${X + IW - 44}" y="${y + 2}" width="32" height="32" href="data:image/png;base64,${fav(32)}"/>`;
    y += 44;
  }
  y += 6;
  let sx = X;
  for (const [label, c] of [...colors.map((c, i) => [`avatar ${i + 1}`, c]), ['text', pal.fg], ['paper', pal.bg]]) {
    const w = textPath(regFont, `${label} ${c}`, 0, 0, 10).width;
    if (sx + 28 + w > X + IW) { sx = X; y += 30; }
    s += `<rect x="${sx}" y="${y}" width="22" height="22" rx="5" fill="${c}" stroke="#e5e5e5"/>`;
    s += txt(regFont, `${label} ${c}`, sx + 27, y + 15, 10, '#333');
    sx += 27 + w + 12;
  }
  y += 36;
  for (const r of contrastReport) {
    s += txt(regFont, `${r.ok ? 'pass' : 'low'}  ${r.what}: ${r.ratio}:1 (min ${r.min})`, X, y + 12, 11, r.ok ? '#3a3a3a' : '#c62828');
    y += 17;
  }
  write('preview.png', png(svgDoc(W, y + 16, `<rect width="${W}" height="${y + 16}" fill="#fff"/>${s}`), W * 2));
}

const report = { name: cfg.name, hash, mode, container, shape, shapeScale, shapeColor, shapeTransform: cfg.shapeTransform ?? null, tones: tones ?? null, avatarColors: colors, palette: pal, themeColor, faviconTile: favTile, out: OUT, contrast: contrastReport, files };
write('report.json', JSON.stringify(report, null, 2));
console.log(JSON.stringify({ out: OUT, files: files.length, contrastFailures: contrastReport.filter((r) => !r.ok) }, null, 2));
