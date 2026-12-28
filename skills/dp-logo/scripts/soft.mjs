// The soft style: app icons with one soft, matte, almost black body, one coloured light on its edge
// and one flat white mark. Two palettes: "bright", and "japan" with traditional Japanese colours.
//
//   node soft.mjs board <out.png> <a.json> [b.json ...]   compare icons on one board
//   node soft.mjs build <icon.json> [--out <folder>]      write every icon size
//
// Config: { name, label?, idea?, shape: "a.glsl", palette?: "bright" | "japan",
//           colour: <preset name> | { mid, deep, body?, pale?, far?, near? }, paper?, markShadow?,
//           maskZoom?, socialZoom?, tagline?, font?, themeColor?, out?,
//           text?: { fg, bg, dark: { fg, bg } } }
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import pngToIco from 'png-to-ico';
import { createWriter, finish, lockupSvg, ogImage, writeAppIcons, writeWebFiles } from './export.mjs';
import { iconBoard } from './icon-board.mjs';
import { contrast, hexRgb, loadFont, png, svgDoc } from './lib.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));

// --- Colours --------------------------------------------------------------------------
export const PRESETS = {
  bright: {
    violet: { mid: '#7B4DFF', deep: '#4A12F0', body: '#0B0414', far: '#5B2BE0', near: '#C9B4FF', pale: '#B9A0FF' },
    green: { mid: '#0FBF7A', deep: '#00704A', body: '#03100C', far: '#07A066', near: '#BDFFDF', pale: '#9BF2CB' },
    orange: { mid: '#FF7614', deep: '#E03C00', body: '#120602', far: '#F0560A', near: '#FFDDB0', pale: '#FFC68A' },
    red: { mid: '#FF3259', deep: '#C20036', body: '#12030A', far: '#E8204E', near: '#FFC6D2', pale: '#FFA6B5' },
  },
  // Names and values from the Nippon Colors list. The body colours are mixed for this style.
  japan: {
    fuji: { mid: '#8B81C3', deep: '#6A4C9C', body: '#100D1A', names: 'fuji (wisteria), kikyo (bellflower)' },
    wakatake: { mid: '#5DAC81', deep: '#24936E', body: '#0B1310', names: 'wakatake (young bamboo), rokusyoh (copper patina)' },
    yamabuki: { mid: '#FFB11B', deep: '#CA7A2C', body: '#17100C', names: 'yamabuki (kerria flower), kohaku (amber)' },
    ginsyu: { mid: '#C73E3A', deep: '#8E354A', body: '#170D0F', names: 'ginsyu (vermilion), suoh (sappanwood)' },
    seiji: { mid: '#69B0AC', deep: '#0D5661', names: 'seiji (celadon), ai (indigo)' },
    kohbai: { mid: '#E16B8C', deep: '#8E354A', names: 'kohbai (red plum), suoh (sappanwood)' },
  },
};
const WHITE = { bright: '#F8F5F6', japan: '#FCFAF2' }; // japan: shironeri, white silk
const toHex = (rgb) => '#' + rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const blend = (a, b, k) => toHex(hexRgb(a).map((v, i) => v + (hexRgb(b)[i] - v) * k));

function loadConfig(file) {
  const cfg = JSON.parse(readFileSync(file, 'utf8')), dir = dirname(resolve(file));
  for (const k of ['name', 'shape', 'colour']) if (!cfg[k]) throw new Error(`${file}: ${k} is required`);
  const palette = cfg.palette ?? 'bright';
  if (!PRESETS[palette]) throw new Error(`${file}: palette must be bright or japan, got ${palette}`);
  const given = typeof cfg.colour === 'string' ? PRESETS[palette][cfg.colour] : cfg.colour;
  if (!given) throw new Error(`${file}: no ${palette} colour "${cfg.colour}". Use one of: ${Object.keys(PRESETS[palette]).join(', ')}`);
  if (!given.mid || !given.deep) throw new Error(`${file}: colour needs mid and deep`);
  const c = {
    body: blend(given.mid, '#000000', palette === 'japan' ? 0.89 : 0.92),
    far: blend(given.mid, given.deep, 0.4), near: blend(given.mid, '#FFFFFF', 0.7), pale: blend(given.mid, '#FFFFFF', 0.5),
    ...given, white: WHITE[palette],
  };
  for (const k of ['mid', 'deep', 'body', 'far', 'near', 'pale']) {
    if (!/^#[0-9a-f]{6}$/i.test(c[k])) throw new Error(`${file}: colour.${k} must be #rrggbb, got ${c[k]}`);
  }
  return { ...cfg, dir, palette, c, label: cfg.label ?? cfg.name, shapeSrc: readFileSync(join(dir, cfg.shape), 'utf8') };
}

function shader(cfg) {
  const hx = (h) => `hx(0x${h.slice(1)})`, { c } = cfg, japan = cfg.palette === 'japan';
  const light = japan
    ? `far=mid; near=white; pale=mix(mid,white,.3);`
    : `far=${hx(c.far)}; near=${hx(c.near)}; pale=${hx(c.pale)};`;
  const parts = {
    '//COLOURS': `void colours(out vec3 ink,out vec3 far,out vec3 near,out vec3 deep,out vec3 mid,out vec3 pale,out vec3 white){ink=${hx(c.body)};mid=${hx(c.mid)};deep=${hx(c.deep)};white=${hx(c.white)};${light}}`,
    '//SETTINGS': `const bool JAPAN=${japan},PAPER=${cfg.paper ?? true},MARK_SHADOW=${cfg.markShadow ?? false};`,
    '//SHAPE': `#line 1\n${cfg.shapeSrc}`, // errors then give the line in the shape file
  };
  return readFileSync(join(HERE, 'soft.glsl'), 'utf8').split('\n').map((l) => parts[l] ?? l).join('\n');
}

// --- Rendering ------------------------------------------------------------------------
// The browser draws at 2048 px in small tiles, so that the graphics driver does not stop a long
// draw call, and scales to 1024 px for smooth edges.
let browser;
async function render(cfg, zoom = 1) {
  browser ??= await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])] });
  const page = await browser.newPage();
  try {
    const uri = await page.evaluate(([src, z]) => {
      const N = 2048, T = 256;
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = N;
      const g = canvas.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false });
      if (!g) throw new Error('This browser has no WebGL 2');
      const prog = g.createProgram();
      const vert = '#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID%2*4-1,gl_VertexID/2*4-1);gl_Position=vec4(p,0,1);}';
      for (const [type, text] of [[g.VERTEX_SHADER, vert], [g.FRAGMENT_SHADER, src]]) {
        const s = g.createShader(type);
        g.shaderSource(s, text);
        g.compileShader(s);
        if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(`Shader error: ${g.getShaderInfoLog(s)}`);
        g.attachShader(prog, s);
      }
      g.linkProgram(prog);
      if (!g.getProgramParameter(prog, g.LINK_STATUS)) throw new Error(`Shader error: ${g.getProgramInfoLog(prog)}`);
      g.useProgram(prog);
      g.uniform2f(g.getUniformLocation(prog, 'R'), N, N);
      g.uniform1f(g.getUniformLocation(prog, 'ZOOM'), z);
      g.enable(g.SCISSOR_TEST);
      const px = new Uint8Array(4);
      for (let y = 0; y < N; y += T) for (let x = 0; x < N; x += T) {
        g.scissor(x, y, T, T);
        g.drawArrays(g.TRIANGLES, 0, 3);
        g.readPixels(x, y, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); // waits for the tile
      }
      const out = document.createElement('canvas');
      out.width = out.height = 1024;
      const k = out.getContext('2d', { alpha: false });
      k.imageSmoothingQuality = 'high';
      k.drawImage(canvas, 0, 0, 1024, 1024);
      return out.toDataURL('image/png');
    }, [shader(cfg), zoom]);
    return loadImage(Buffer.from(uri.split(',')[1], 'base64'));
  } catch (e) {
    throw new Error(`${cfg.shape}: ${e.message}`);
  } finally {
    await page.close();
  }
}

/** The icon at px pixels, scaled by halves so that small sizes stay clean. */
function scaled(img, px) {
  let cur = img, w = 1024;
  while (w > px) {
    const next = Math.max(px, Math.ceil(w / 2)), c = createCanvas(next, next), k = c.getContext('2d');
    k.imageSmoothingQuality = 'high';
    k.drawImage(cur, 0, 0, next, next);
    cur = c; w = next;
  }
  if (cur === img) { cur = createCanvas(1024, 1024); cur.getContext('2d').drawImage(img, 0, 0); }
  return cur;
}
const uriOf = (img, px, jpeg) => (jpeg
  ? `data:image/jpeg;base64,${scaled(img, px).toBuffer('image/jpeg', 92).toString('base64')}`
  : `data:image/png;base64,${scaled(img, px).toBuffer('image/png').toString('base64')}`);
let id = 0;
/** The icon as a nested <svg>, with rounded corners unless round is 0. px is the size of the embedded image. */
function nestIcon(img, x, y, size, { px = Math.min(1024, Math.round(size * 2)), round = 0.2237, jpeg = false } = {}) {
  const k = `i${id++}`;
  return `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 100 100"><clipPath id="${k}"><rect width="100" height="100" rx="${round * 100}"/></clipPath><image clip-path="url(#${k})" width="100" height="100" href="${uriOf(img, px, jpeg)}"/></svg>`;
}

// --- Checks ---------------------------------------------------------------------------
function checks(cfg) {
  const { c } = cfg;
  return [
    ['mark on body', c.white, c.body, 4.5],
    ['body on background', c.body, c.mid, 3],
  ].map(([what, a, b, min]) => { const ratio = contrast(a, b); return { what, a, b, ratio, min, ok: ratio >= min }; });
}
const reg = loadFont(undefined, 400);
/** What the board needs to show an icon. */
const item = ({ cfg, img, mask }) => ({
  name: cfg.name, label: cfg.label, idea: cfg.idea, checks: checks(cfg),
  colours: [['mid', cfg.c.mid], ['deep', cfg.c.deep], ['body', cfg.c.body]],
  icon: (x, y, size) => nestIcon(img, x, y, size),
  favicon: (x, y, size) => nestIcon(img, x, y, size),
  mask: (x, y, size) => nestIcon(mask, x, y, size, { round: 0.5 }),
});
const boardPng = (items) => iconBoard(items.map(item));

// --- Commands -------------------------------------------------------------------------
async function build(cfg, out) {
  const { write, files } = createWriter(out);
  const t = cfg.text ?? {};
  const pal = { fg: t.fg ?? '#14110F', bg: t.bg ?? '#F6F5F2' };
  pal.dark = { fg: t.dark?.fg ?? pal.bg, bg: t.dark?.bg ?? pal.fg };
  const img = await render(cfg);
  const mask = await render(cfg, cfg.maskZoom ?? 1.25), social = await render(cfg, cfg.socialZoom ?? 1.12);
  const nestMark = (x, y, size) => nestIcon(img, x, y, size, { px: 1024, jpeg: true });
  const square = (im) => (px) => svgDoc(px, px, `<image width="${px}" height="${px}" href="${uriOf(im, px)}"/>`);
  const rounded = (px) => svgDoc(px, px, nestIcon(img, 0, 0, px, { px }));

  const lockup = (fg) => lockupSvg({ font: loadFont(cfg.font ? join(cfg.dir, cfg.font) : undefined, 600), name: cfg.name, fg, nestMark });
  write('svg/lockup.svg', lockup(pal.fg));
  write('svg/lockup-dark.svg', lockup(pal.dark.fg));
  write('icon-rounded.png', png(rounded(1024), 1024));
  write('favicon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${nestIcon(img, 0, 0, 100, { px: 128 })}</svg>`);
  write('favicon.ico', await pngToIco([16, 32, 48].map((px) => png(rounded(px), px))));
  writeAppIcons(write, { tile: square(img), mask: square(mask), social: square(social) });
  write('og-image.png', ogImage({ nameFont: loadFont(cfg.font ? join(cfg.dir, cfg.font) : undefined, 600), tagFont: reg, name: cfg.name, tagline: cfg.tagline, fg: pal.fg, bg: pal.bg, nestMark: (x, y, size) => nestIcon(img, x, y, size, { px: size }) })); // at its exact size, for smooth edges
  const themeColor = cfg.themeColor ?? cfg.c.mid;
  writeWebFiles(write, { name: cfg.name, themeColor, bg: pal.bg });
  write('preview.png', boardPng([{ cfg, img, mask }]));
  finish({ write, files, out, report: { name: cfg.name, style: 'soft', palette: cfg.palette, colours: cfg.c, text: pal, themeColor, out, contrast: checks(cfg), files } });
}

const [cmd, ...args] = process.argv.slice(2);
const usage = () => { console.error('usage: node soft.mjs board <out.png> <a.json> [...]\n       node soft.mjs build <icon.json> [--out <folder>]'); process.exit(2); };
try {
  if (cmd === 'board') {
    const [out, ...list] = args;
    if (!out || !list.length) usage();
    const items = [];
    for (const f of list) { const cfg = loadConfig(f); items.push({ cfg, img: await render(cfg), mask: await render(cfg, cfg.maskZoom ?? 1.25) }); }
    writeFileSync(out, boardPng(items));
    console.log(JSON.stringify({ board: resolve(out), icons: items.map((i) => i.cfg.label), contrastFailures: items.flatMap((i) => checks(i.cfg).filter((r) => !r.ok).map((r) => ({ icon: i.cfg.label, ...r }))) }, null, 2));
  } else if (cmd === 'build') {
    const file = args.find((a) => a.endsWith('.json')), o = args.indexOf('--out');
    if (!file) usage();
    const cfg = loadConfig(file);
    await build(cfg, resolve(o >= 0 ? args[o + 1] : join(cfg.dir, cfg.out ?? 'brand')));
  } else usage();
} finally {
  await browser?.close();
}
