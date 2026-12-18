// The shapes style: builds the full export set for one chosen direction.
//
//   node build.mjs <direction.json> [--out <folder>]
//
// Writes SVG masters (mark, one-color, dark, lockups), favicons, app and PWA icons,
// the Open Graph image, a social avatar, the web manifest, an HTML head snippet,
// a preview board, and report.json with contrast results.
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import pngToIco from 'png-to-ico';
import { board } from './board.mjs';
import { createWriter, finish, lockupSvg, ogImage, writeAppIcons, writeWebFiles } from './export.mjs';
import { contrastReport, loadFont, loadMark, nest, png, resolveConfig, svgDoc } from './lib.mjs';

const args = process.argv.slice(2);
const cfgFile = args.find((a) => a.endsWith('.json'));
if (!cfgFile) {
  console.error('usage: node build.mjs <direction.json> [--out <folder>]');
  process.exit(2);
}
const raw = JSON.parse(readFileSync(cfgFile, 'utf8'));
const baseDir = dirname(resolve(cfgFile));
const c = resolveConfig(raw, baseDir);
const outIdx = args.indexOf('--out');
const OUT = resolve(outIdx >= 0 ? args[outIdx + 1] : join(baseDir, raw.out ?? 'brand'));
const { write, files } = createWriter(OUT);

const mark = loadMark(c.markFile);
const nameFont = loadFont(c.font, 600);
const tagFont = loadFont(undefined, 400);

// --- SVG masters ---------------------------------------------------------------
const markSvg = (colors, bg) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${mark.viewBox}">${bg ? `<rect width="100%" height="100%" fill="${bg}"/>` : ''}${mark.inner(colors)}</svg>`;
write('svg/mark.svg', markSvg(c.light));
write('svg/mark-dark.svg', markSvg(c.dark));
write('svg/mark-black.svg', markSvg({ fg: '#000000', accent: '#000000' }));
write('svg/mark-white.svg', markSvg({ fg: '#ffffff', accent: '#ffffff' }));

const lockup = (colors) =>
  lockupSvg({ font: nameFont, name: c.name, fg: colors.fg, nestMark: (x, y, size) => nest(mark, colors, x, y, size) });
write('svg/lockup.svg', lockup(c.light));
write('svg/lockup-dark.svg', lockup(c.dark));

// --- Favicons ------------------------------------------------------------------
// favicon.svg follows the system theme through a media query.
write('favicon.svg',
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${mark.viewBox}"><style>.fg{fill:${c.light.fg}}.ac{fill:${c.light.accent}}@media (prefers-color-scheme:dark){.fg{fill:${c.dark.fg}}.ac{fill:${c.dark.accent}}}</style>${mark.classed()}</svg>`);

// Tile: a full-bleed square in the tile color with the mark centered at the given scale.
const tile = (px, scale, radius = 0) => {
  const m = px * scale;
  return svgDoc(px, px, `<rect width="${px}" height="${px}" rx="${radius * px}" fill="${c.icon.tile}"/>${nest(mark, c.icon, (px - m) / 2, (px - m) / 2, m)}`);
};
// favicon.ico cannot follow the theme, so it uses the rounded tile, which shows on light and dark tabs.
const icoPngs = [16, 32, 48].map((px) => png(tile(px, Math.min(c.iconScale + 0.1, 0.75), 0.22), px));
write('favicon.ico', await pngToIco(icoPngs));

// --- App and PWA icons -----------------------------------------------------------
writeAppIcons(write, {
  tile: (px) => tile(px, c.iconScale),
  mask: (px) => tile(px, Math.min(c.iconScale, 0.5)), // inside the 80% safe circle
  social: (px) => tile(px, Math.min(c.iconScale, 0.5)),
});

// --- Open Graph image, manifest and HTML head snippet ------------------------------
write('og-image.png', ogImage({
  nameFont, tagFont, name: c.name, tagline: c.tagline, fg: c.light.fg, bg: c.light.bg,
  nestMark: (x, y, size) => nest(mark, c.light, x, y, size),
}));
writeWebFiles(write, { name: c.name, themeColor: c.themeColor, bg: c.light.bg });

// --- Preview board and report ----------------------------------------------------
{
  const b = board([c]);
  write('preview.png', png(b.svg, b.width * 2));
}
finish({ write, files, out: OUT, report: { name: c.name, out: OUT, contrast: contrastReport(c), files } });
