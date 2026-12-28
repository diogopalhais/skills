// The comparison board for the app icon styles (Japanese flat and Soft): one column per icon with
// small sizes, a circle crop, browser tabs, colours and checks, then all the icons in a row.
import { loadFont, png, svgDoc, textPath } from './lib.mjs';

const bold = loadFont(undefined, 600), reg = loadFont(undefined, 400);
const txt = (f, s, x, y, size, fill) => `<path d="${textPath(f, s, x, y, size).d}" fill="${fill}"/>`;

/**
 * Items are { name, label, idea, colours: [[name, hex]...], checks: [{ what, ratio, min, ok }], notes: [string],
 * icon(x, y, size), favicon(x, y, size), mask(x, y, size), extra?(x, y, size): [svg...] }.
 * The drawing functions return SVG. Notes are problems, shown in red.
 */
export function iconBoard(items) {
  const COL = 400, X0 = 30, S = 340, W = X0 * 2 + items.length * COL - (COL - S);
  let s = '', bottom = 0;
  items.forEach((it, i) => {
    const x = X0 + i * COL;
    let y = 30;
    s += txt(bold, it.label, x, y + 16, 20, '#141210'); y += 28;
    if (it.idea) s += txt(reg, it.idea, x, y + 12, 13, '#4A4A4E');
    y += 30;
    s += it.icon(x, y, S); y += S + 18;
    let ix = x;
    for (const px of [96, 60, 32, 16]) { s += (px <= 32 ? it.favicon : it.icon)(ix, y, px); ix += px + 14; }
    s += it.mask(x + S - 96, y, 96);
    y += 96 + 16;
    if (it.extra) { it.extra(96).forEach((el, k) => { s += `<g transform="translate(${x + k * 112} ${y})">${el}</g>`; }); y += 96 + 16; }
    for (const [bg, fg] of [['#f1f1f1', '#222'], ['#2b2b2b', '#eee']]) {
      s += `<rect x="${x}" y="${y}" width="${S}" height="36" rx="8" fill="${bg}"/>${it.favicon(x + 12, y + 10, 16)}${txt(reg, it.name, x + 38, y + 23, 13, fg)}`;
      y += 44;
    }
    it.colours.forEach(([name, hex], k) => {
      const cx = x + (k % 3) * 112, cy = y + Math.floor(k / 3) * 28;
      s += `<rect x="${cx}" y="${cy}" width="22" height="22" rx="5" fill="${hex}" stroke="#c9c8c4"/>${txt(reg, `${name} ${hex}`.trim(), cx + 28, cy + 15, 10, '#333')}`;
    });
    y += Math.ceil(it.colours.length / 3) * 28 + 6;
    for (const r of it.checks) { s += txt(reg, `${r.ok ? 'pass' : 'low'}  ${r.what}: ${r.ratio}:1 (min ${r.min})`, x, y + 12, 11, r.ok ? '#3a3a3a' : '#c62828'); y += 17; }
    for (const n of it.notes ?? []) { s += txt(reg, n, x, y + 12, 11, '#c62828'); y += 17; }
    bottom = Math.max(bottom, y);
  });
  let y = bottom + 24;
  if (items.length > 1) { items.forEach((it, i) => { s += it.icon(X0 + i * 128, y, 108); }); y += 108 + 24; }
  return png(svgDoc(W, y, `<rect width="${W}" height="${y}" fill="#E2E1DE"/>${s}`), W * 2);
}
