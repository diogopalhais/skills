// The Japanese flat style: marks built from flat blocks on a square grid, with one hairline between
// the parts, like a Japanese character or a seal. Everything is vector.
//
//   node flat.mjs board <out.png> <a.mjs> [b.mjs ...]   compare marks on one board
//   node flat.mjs build <mark.mjs> [--out <folder>]     write every file
//
// A mark file exports a function that gets the kit (flat-kit.mjs) and the colours, and returns
// { name, label?, idea?, size?: 6 | 8, ground?, layers: [[path, colour], ...], tagline?, font?,
//   text?: { fg, bg, dark: { fg, bg } }, themeColor?, out? }
import { writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Resvg } from '@resvg/resvg-js';
import pngToIco from 'png-to-ico';
import { createWriter, finish, lockupSvg, ogImage, writeAppIcons, writeWebFiles } from './export.mjs';
import * as kit from './flat-kit.mjs';
import { iconBoard } from './icon-board.mjs';
import { contrast, loadFont, png, svgDoc } from './lib.mjs';

export const COLOURS = {
  cream: '#FFF4C4', red: '#FF3B30', orange: '#FF6A2B', amber: '#FF9A2E', yellow: '#FFC233',
  green: '#12915F', blue: '#3D6BFF', violet: '#A06BFF', lime: '#BFDC00', teal: '#008C8F', black: '#000000',
};
const { CELL, GAP } = kit;
// How much of the icon the mark fills. The maskable icon keeps a square mark inside the safe circle.
const FILL = { icon: 0.64, mask: 0.54, social: 0.54, favicon: 0.86 };

async function loadMark(file) {
  const make = (await import(pathToFileURL(resolve(file)).href)).default;
  if (typeof make !== 'function') throw new Error(`${file}: export a default function that returns the mark`);
  const m = make({ ...kit, c: COLOURS });
  if (!m.name || !m.layers?.length) throw new Error(`${file}: name and layers are required`);
  const size = m.size ?? 6, ground = m.ground ?? COLOURS.black;
  if (![6, 8].includes(size)) throw new Error(`${file}: size must be 6 or 8, got ${size}`);
  for (const h of [ground, ...m.layers.map((l) => l[1])]) if (!/^#[0-9a-f]{6}$/i.test(h ?? '')) throw new Error(`${file}: colours must be #rrggbb, got ${h}`);
  const box = size * CELL - GAP;
  const inner = (one) => m.layers.map(([d, fill]) => `<path fill="${one ?? fill}" fill-rule="evenodd" d="${d}"/>`).join('');
  return { ...m, size, ground, dir: dirname(resolve(file)), label: m.label ?? m.name, viewBox: `${GAP / 2} ${GAP / 2} ${box} ${box}`, inner };
}

const nest = (m, x, y, size, one) => `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="${m.viewBox}">${m.inner(one)}</svg>`;
/** The mark on its ground. round: 0 = square, 0.2237 = app icon, 0.5 = circle. */
function tile(m, x, y, size, fill = FILL.icon, round = 0) {
  const k = size * fill, o = (size - k) / 2;
  return `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${size * round}" fill="${m.ground}"/>${nest(m, x + o, y + o, k)}`;
}

/** Each colour against the ground needs 3:1, because the hairlines show the ground. */
const checks = (m) => [...new Set(m.layers.map((l) => l[1].toUpperCase()))].map((h) => {
  const ratio = contrast(h, m.ground);
  return { what: `${h} on ground`, a: h, b: m.ground, ratio, min: 3, ok: ratio >= 3 };
});
/** The mark must touch all four sides of its square, and nothing may pass them. */
function sides(m) {
  const N = 240, pad = 0.1, k = 1 + 2 * pad, [x, , w] = m.viewBox.split(' ').map(Number), v = x - w * pad;
  const { pixels } = new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="${N}" height="${N}" viewBox="${v} ${v} ${w * k} ${w * k}">${m.inner()}</svg>`).render();
  let l = N, t = N, r = -1, b = -1;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (pixels[(j * N + i) * 4 + 3] > 127) { l = Math.min(l, i); r = Math.max(r, i); t = Math.min(t, j); b = Math.max(b, j); }
  const at = N * pad / k, end = N - at - 1;
  return [['left', l - at], ['top', t - at], ['right', end - r], ['bottom', end - b]].flatMap(([side, gap]) =>
    (gap > 2 ? [`the mark does not touch the ${side} side`] : gap < -2 ? [`the mark passes the ${side} side`] : []));
}

const item = (m) => ({
  name: m.name, label: m.label, idea: m.idea, checks: checks(m), notes: sides(m),
  colours: [['base', m.ground], ...[...new Set(m.layers.map((l) => l[1]))].map((h) => ['', h])],
  icon: (x, y, s) => tile(m, x, y, s, FILL.icon, 0.2237),
  favicon: (x, y, s) => tile(m, x, y, s, FILL.favicon, 0.12),
  mask: (x, y, s) => tile(m, x, y, s, FILL.mask, 0.5),
  extra: (s) => [ // one colour, and the grid
    `<rect width="${s}" height="${s}" fill="#ffffff"/>${nest(m, s * 0.15, s * 0.15, s * 0.7, '#000000')}`,
    `<rect width="${s}" height="${s}" fill="#000000"/>${nest(m, s * 0.15, s * 0.15, s * 0.7, '#ffffff')}`,
    `${nest(m, 0, 0, s, '#a9a69c')}${Array.from({ length: m.size + 1 }, (_, i) => (i * s) / m.size).map((p) => `<path d="M${p} 0V${s}M0 ${p}H${s}" stroke="#FF3B30" stroke-width=".6"/>`).join('')}`,
  ],
});

async function build(m, out) {
  const { write, files } = createWriter(out);
  const t = m.text ?? {}, pal = { fg: t.fg ?? '#14110F', bg: t.bg ?? '#F6F5F2' };
  pal.dark = { fg: t.dark?.fg ?? pal.bg, bg: t.dark?.bg ?? pal.fg };
  const master = (one) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${m.viewBox}">${m.inner(one)}</svg>\n`;
  write('svg/mark.svg', master());
  write('svg/mark-black.svg', master('#000000'));
  write('svg/mark-white.svg', master('#ffffff'));
  const square = (fill) => (px) => svgDoc(px, px, tile(m, 0, 0, px, fill));
  const rounded = (px) => svgDoc(px, px, tile(m, 0, 0, px, FILL.favicon, 0.12));
  write('svg/icon.svg', svgDoc(1024, 1024, tile(m, 0, 0, 1024, FILL.icon, 0.2237)));
  // Next to the name, the mark stays on its ground, so its colours work on light and dark pages.
  const font = loadFont(m.font ? join(m.dir, m.font) : undefined, 600);
  const nestMark = (x, y, s) => tile(m, x, y, s, FILL.icon, 0.2237);
  write('svg/lockup.svg', lockupSvg({ font, name: m.name, fg: pal.fg, nestMark }));
  write('svg/lockup-dark.svg', lockupSvg({ font, name: m.name, fg: pal.dark.fg, nestMark }));
  write('favicon.svg', rounded(32));
  write('favicon.ico', await pngToIco([16, 32, 48].map((px) => png(rounded(px), px))));
  writeAppIcons(write, { tile: square(FILL.icon), mask: square(FILL.mask), social: square(FILL.social) });
  write('og-image.png', ogImage({ nameFont: font, tagFont: loadFont(undefined, 400), name: m.name, tagline: m.tagline, fg: pal.fg, bg: pal.bg, nestMark }));
  const themeColor = m.themeColor ?? m.ground;
  writeWebFiles(write, { name: m.name, themeColor, bg: pal.bg });
  write('preview.png', iconBoard([item(m)]));
  finish({ write, files, out, report: { name: m.name, style: 'japanese-flat', size: m.size, ground: m.ground, text: pal, themeColor, out, notes: sides(m), contrast: checks(m), files } });
}

const [cmd, ...args] = process.argv.slice(2);
const usage = () => { console.error('usage: node flat.mjs board <out.png> <a.mjs> [...]\n       node flat.mjs build <mark.mjs> [--out <folder>]'); process.exit(2); };
if (cmd === 'board') {
  const [out, ...list] = args;
  if (!out || !list.length) usage();
  const marks = await Promise.all(list.map(loadMark));
  writeFileSync(out, iconBoard(marks.map(item)));
  console.log(JSON.stringify({ board: resolve(out), marks: marks.map((m) => m.label), problems: marks.flatMap((m) => [...sides(m), ...checks(m).filter((r) => !r.ok).map((r) => `${r.what}: ${r.ratio}:1`)].map((p) => `${m.label}: ${p}`)) }, null, 2));
} else if (cmd === 'build') {
  const file = args.find((a) => a.endsWith('.mjs')), o = args.indexOf('--out');
  if (!file) usage();
  const m = await loadMark(file);
  await build(m, resolve(o >= 0 ? args[o + 1] : join(m.dir, m.out ?? 'brand')));
} else usage();
