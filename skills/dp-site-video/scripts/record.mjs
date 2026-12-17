#!/usr/bin/env node
/**
 * Records a website's animations as a video ready to post (on X, LinkedIn, a README): an MP4,
 * H.264, 60 frames a second, with a cursor that moves and clicks as a visitor's would, the
 * site shown in a macOS browser window on a wallpaper (or alone, filling the video).
 *
 *   node record.mjs <scene.mjs> [options]
 *
 *   --url <url>          the site (else the scene's own options.url)
 *   --out <file.mp4>     where the video goes (default: video-output/<scene name>.mp4, in the
 *                        current folder: the project's root, where git ignores it)
 *   --format <f>         16:9 (1920×1080, default), 1:1 (1080×1080) or 4:5 (1080×1350)
 *   --window <w>         dark (default), light, or none: the site alone, filling the video
 *   --wallpaper <a,b,c>  the wallpaper's colours, up to four (default: blue, teal, coral)
 *   --width <px>         the page's width as laid out (default 1728, a full-screen window on a
 *                        16-inch MacBook Pro; 1024 for 1:1 and 4:5)
 *   --draft              a draft to check before the final video: two thirds of the size,
 *                        30 fps, a fast encoder, and the sheet below; to <name>.draft.mp4
 *   --no-supersample     each frame drawn at the video's own pixels; by default a final video
 *                        is drawn at twice them and scaled down, as sharp as on a Retina
 *                        screen (about twice the time; a draft never is)
 *   --fps <n>            frames a second (default 60; 30 in a draft)
 *   --sheet              also writes <out>.sheet.png (nine frames) and counts sudden jumps
 *
 * A scene is a module: `export default async function (v) { … }` and, if it likes,
 * `export const options = { url, format, window, wallpaper, width, fps }` (the command
 * line wins). v's steps:
 *
 *   v.open(path, { skip })       opens a page, recorded from its first frame (skip: its first
 *                                seconds played, not recorded; rarely wanted)
 *   v.wait(seconds)              lets the page play
 *   v.moveTo(target, { duration, at })   glides the cursor to a selector or locator
 *   v.click()                    clicks where the cursor is (with a ring)
 *   v.scroll(y | target, { duration })  scrolls smoothly to a y or an element
 *   v.type(text, { perKey })     types into what has focus, a key at a time
 *   v.press(key)                 presses a key (Escape, Enter, ArrowRight…)
 *   v.page, v.locator(selector)  the Playwright page, for anything else
 *
 * Why frame by frame: a screen recording drops frames when the computer is busy, and the
 * page's animations run at their own speed regardless. Here the page's time stands still
 * between frames: Chrome's animation clock runs at speed 0 (every CSS animation and
 * transition waits) and Playwright's fake clock holds the timers and requestAnimationFrame.
 * Each frame moves both on by exactly 1/fps of a second, then takes a screenshot. The clock
 * is paused before the first page opens, so a page's entrance is recorded from its first
 * frame, however long the page takes to load. The video
 * is smooth however slow the screenshots, and the same every run. Requests still take real
 * time: after each step the recorder waits, time stopped, for what the page asked for.
 *
 * The window is drawn once, as a picture with a hole where the page goes, and ffmpeg lays
 * each frame of the site under it: a site's own headers often forbid framing it in a page.
 *
 * Needs ffmpeg (brew install ffmpeg) and Playwright's Chromium headless shell
 * (npx playwright-core install chromium-headless-shell, from this folder).
 */
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright-core';

const { values: flags, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    url: { type: 'string' },
    out: { type: 'string' },
    format: { type: 'string' },
    window: { type: 'string' },
    wallpaper: { type: 'string' },
    width: { type: 'string' },
    fps: { type: 'string' },
    draft: { type: 'boolean' },
    supersample: { type: 'boolean' },
    'no-supersample': { type: 'boolean' },
    sheet: { type: 'boolean' },
  },
});
if (!positionals[0]) {
  console.error('usage: node record.mjs <scene.mjs> [--url …] [--out …] [--format 16:9|1:1|4:5] [--window dark|light|none] [--draft] [--fps 60] [--sheet]');
  process.exit(1);
}
const scenePath = resolve(positionals[0]);
const scene = await import(pathToFileURL(scenePath).href);
if (typeof scene.default !== 'function') throw new Error(`${positionals[0]} has no default export (async function (v) { … })`);
const given = { ...(scene.options ?? {}), ...Object.fromEntries(Object.entries(flags).filter(([, value]) => value !== undefined)) };

const FORMATS = { '16:9': { width: 1920, height: 1080 }, '1:1': { width: 1080, height: 1080 }, '4:5': { width: 1080, height: 1350 } };
const format = given.format ?? '16:9';
const VIDEO = FORMATS[format];
if (!VIDEO) throw new Error(`no format ${format}: ${Object.keys(FORMATS).join(', ')}`);
const WINDOW_LOOK = given.window ?? 'dark';
const FRAMED = WINDOW_LOOK !== 'none';
// A draft: the same layout and animation as the final video, drawn at two thirds of its
// size (a screenshot costs about its pixels), at 30 fps and encoded fast: about two and a
// half times quicker, and sharp enough to judge the timing and the framing
const DRAFT = Boolean(given.draft);
const SIZE = DRAFT ? 2 / 3 : 1;
const FPS = Number(given.fps ?? (DRAFT ? 30 : 60));
const SHEET = Boolean(given.sheet ?? DRAFT);
// Pixels drawn per pixel of the video (2: drawn as on a Retina screen, then scaled down;
// a draft never is, to stay quick)
const DENSITY = (given.supersample ?? !given['no-supersample']) && !DRAFT ? 2 : 1;
if (!given.url) throw new Error('no URL: pass --url, or export options.url from the scene');
const BASE = String(given.url).replace(/\/$/, '');
const HOST = new URL(BASE).host;
const OUT = resolve(given.out ?? join('video-output', `${basename(scenePath).replace(/\.m?js$/, '')}${DRAFT ? '.draft' : ''}.mp4`));
const WALLPAPER = (Array.isArray(given.wallpaper) ? given.wallpaper : String(given.wallpaper ?? '#3b5bf0,#4fb8c4,#ef6a4f').split(',')).map((c) => c.trim());

// The window: its content box (where the page is drawn) centred in the video, under a 52px
// title bar, a twelfth of the video's width clear at the sides and a seventeenth of its
// height above and below (16:9: a 1600×900 page; 1:1: 900×900; 4:5: 900×1140)
const BAR = 52;
const RADIUS = 12;
const side = Math.round(VIDEO.width / 12);
const end = Math.round(VIDEO.height / 17);
const content = FRAMED
  ? { width: VIDEO.width - 2 * side, height: VIDEO.height - 2 * end - BAR }
  : { width: VIDEO.width, height: VIDEO.height };
// (even sizes: the encoder needs them)
content.width -= content.width % 2;
content.height -= content.height % 2;
content.x = (VIDEO.width - content.width) / 2;
content.y = FRAMED ? (VIDEO.height - content.height - BAR) / 2 + BAR : 0;
// The page is laid out at its own width and drawn scaled to fill the content box
const layoutWidth = Number(given.width ?? (format === '16:9' ? 1728 : 1024));
const SCALE = content.width / layoutWidth;
const VIEWPORT = { width: layoutWidth, height: Math.round(content.height / SCALE) };
// The video's own pixels (a draft's are fewer): the whole frame, and the page's box,
// rounded outwards (the window's edge covers the spare pixel)
const OUTPUT = { width: Math.round(VIDEO.width * SIZE), height: Math.round(VIDEO.height * SIZE) };
const pageBox = {
  x: Math.floor(content.x * SIZE),
  y: Math.floor(content.y * SIZE),
};
pageBox.width = Math.ceil((content.x + content.width) * SIZE) - pageBox.x;
pageBox.height = Math.ceil((content.y + content.height) * SIZE) - pageBox.y;

// Requests that may never finish (analytics beacons), not waited for
const BEACONS = /cloudflareinsights|google-analytics|googletagmanager|plausible\.io|segment\.(io|com)|hotjar|clarity\.ms|doubleclick/;
// Dev servers' own overlays, taken out of the picture
const DEV_OVERLAYS = ['astro-dev-toolbar', 'nextjs-portal', 'vite-error-overlay', '#__next-build-watcher'];

/** The window and wallpaper as one picture, the page's place a hole in it */
function windowHtml() {
  const { x, y, width, height } = content;
  const light = WINDOW_LOOK === 'light';
  const hole = `M0 0H${VIDEO.width}V${VIDEO.height}H0Z M${x} ${y}H${x + width}V${y + height - RADIUS}A${RADIUS} ${RADIUS} 0 0 1 ${x + width - RADIUS} ${y + height}H${x + RADIUS}A${RADIUS} ${RADIUS} 0 0 1 ${x} ${y + height - RADIUS}Z`;
  const mask = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${VIDEO.width}' height='${VIDEO.height}'><path fill-rule='evenodd' d='${hole}'/></svg>`)}")`;
  const spots = ['12% 18%', '88% 86%', '80% 8%', '20% 96%'];
  const glow = WALLPAPER.slice(0, 4)
    .map((colour, i) => `radial-gradient(${Math.round(VIDEO.width * 0.47)}px ${Math.round(VIDEO.height * 0.6)}px at ${spots[i]}, color-mix(in srgb, ${colour} ${i < 2 ? 70 : 50}%, transparent), transparent 70%)`)
    .join(', ');
  const lights = ['#ff5f57', '#febc2e', '#28c840'].map((colour) => `<i style="background:${colour}"></i>`).join('');
  return `<!doctype html><html><head><style>
    html, body { margin: 0; background: transparent; width: ${VIDEO.width}px; height: ${VIDEO.height}px; overflow: hidden; font-family: system-ui, -apple-system, sans-serif; }
    .wall { position: absolute; inset: 0; mask: ${mask}; -webkit-mask: ${mask}; background: ${glow}, ${light ? '#dfe3ea' : '#0b0a11'}; }
    .shadow { position: absolute; left: ${x}px; top: ${y - BAR}px; width: ${width}px; height: ${height + BAR}px; border-radius: ${RADIUS}px;
      box-shadow: 0 0 0 1px ${light ? 'rgb(0 0 0 / 0.12)' : 'rgb(255 255 255 / 0.14)'}, 0 30px 90px rgb(0 0 0 / ${light ? 0.3 : 0.55}), 0 10px 30px rgb(0 0 0 / ${light ? 0.18 : 0.35}); }
    .bar { position: absolute; left: ${x}px; top: ${y - BAR}px; width: ${width}px; height: ${BAR}px; box-sizing: border-box;
      border-radius: ${RADIUS}px ${RADIUS}px 0 0; background: ${light ? '#f4f4f6' : '#232327'}; border-bottom: 1px solid ${light ? '#d4d4d8' : '#0c0c0e'};
      display: flex; align-items: center; padding: 0 20px; color: ${light ? '#6e6e73' : '#a1a1a6'}; }
    .lights { display: flex; gap: 9px; } .lights i { width: 13px; height: 13px; border-radius: 50%; display: block; box-shadow: inset 0 0 0 0.5px rgb(0 0 0 / 0.25); }
    .arrows { display: flex; gap: 22px; margin-left: 30px; font-size: 22px; line-height: 1; } .arrows span:last-child { opacity: 0.35; }
    .address { position: absolute; left: 50%; translate: -50% 0; width: min(560px, 46%); height: 32px; border-radius: 9px; background: ${light ? '#e4e4e8' : '#353539'};
      display: flex; align-items: center; justify-content: center; gap: 7px; color: ${light ? '#1d1d1f' : '#e8e8ed'}; font-size: 15px; letter-spacing: 0.01em; }
    .address svg { width: 11px; height: 13px; opacity: 0.7; }
  </style></head><body>
    <div class="wall"></div>
    <div class="shadow"></div>
    <div class="bar">
      <div class="lights">${lights}</div>
      <div class="arrows"><span>‹</span><span>›</span></div>
      <div class="address"><svg viewBox="0 0 11 13"><path d="M2.5 5.5V4a3 3 0 0 1 6 0v1.5" fill="none" stroke="currentColor" stroke-width="1.5"/><rect x="0.5" y="5.5" width="10" height="7" rx="1.6" fill="currentColor"/></svg>${HOST}</div>
    </div>
  </body></html>`;
}

// The cursor: an arrow, white with a dark edge, and a ring where it clicks; drawn by the page
// (so it's in every screenshot) and moved by the recorder, never by CSS
const ARROW = `<svg width="26" height="26" viewBox="0 0 26 26" style="display:block;filter:drop-shadow(0 2px 3px rgb(0 0 0 / 0.45))"><path d="M3 2 L3 21 L8 16.5 L11.5 24 L15 22.5 L11.6 15.2 L18 15.2 Z" fill="#fff" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/></svg>`;

function addCursor(page, x, y) {
  return page.evaluate(
    ({ html, x, y }) => {
      document.getElementById('video-cursor')?.remove();
      const layer = document.createElement('div');
      layer.id = 'video-cursor';
      layer.style.cssText = 'position:fixed;inset:0;z-index:2147483647;pointer-events:none';
      layer.innerHTML = `<div data-ring style="position:absolute;width:40px;height:40px;margin:-20px 0 0 -20px;border-radius:50%;border:2px solid #fff;opacity:0"></div><div data-arrow style="position:absolute;margin:-3px 0 0 -3px">${html}</div>`;
      document.documentElement.append(layer);
      window.__cursor = (x, y, ring) => {
        layer.querySelector('[data-arrow]').style.translate = `${x}px ${y}px`;
        const circle = layer.querySelector('[data-ring]');
        circle.style.translate = `${ring?.x ?? x}px ${ring?.y ?? y}px`;
        circle.style.opacity = ring ? String(0.8 * (1 - ring.t)) : '0';
        circle.style.scale = ring ? String(0.4 + ring.t * 0.9) : '1';
      };
      window.__cursor(x, y);
    },
    { html: ARROW, x, y },
  );
}

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

let ffmpeg;

async function record() {
  const browser = await chromium.launch();
  const scratch = mkdtempSync(join(tmpdir(), 'site-video-'));
  const windowFile = join(scratch, 'window.png');
  if (FRAMED) {
    const drawing = await browser.newPage({ viewport: VIDEO, deviceScaleFactor: SIZE });
    await drawing.setContent(windowHtml());
    await drawing.screenshot({ path: windowFile, omitBackground: true });
    await drawing.close();
  }

  // Each frame a screenshot of the site, under the window if there is one; then H.264 (High),
  // 4:2:0, the index first (plays as it loads), the screenshots' full colour range scaled to
  // video's, as players expect
  const filter = FRAMED
    ? `[0:v]scale=${pageBox.width}:${pageBox.height}:flags=lanczos,format=rgba,pad=${OUTPUT.width}:${OUTPUT.height}:${pageBox.x}:${pageBox.y}:color=black[site];[1:v]format=rgba[window];[site][window]overlay=0:0:eof_action=repeat,scale=out_range=tv,format=yuv420p`
    : `scale=${OUTPUT.width}:${OUTPUT.height}:flags=lanczos:in_range=pc:out_range=tv,format=yuv420p`;
  mkdirSync(dirname(OUT), { recursive: true });
  ffmpeg = spawn(
    'ffmpeg',
    ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-',
      // (the window is one picture: the overlay shows it under every frame)
      ...(FRAMED ? ['-i', windowFile, '-filter_complex', filter] : ['-vf', filter]),
      '-color_range', 'tv', '-c:v', 'libx264', ...(DRAFT ? ['-preset', 'veryfast', '-crf', '20'] : ['-preset', 'slow', '-crf', '17']),
      '-profile:v', 'high', '-movflags', '+faststart', OUT],
    { stdio: ['pipe', 'inherit', 'inherit'] },
  );
  ffmpeg.on('error', () => {
    console.error('ffmpeg is missing: brew install ffmpeg');
    process.exit(1);
  });
  const done = new Promise((ok, fail) => ffmpeg.on('close', (code) => (code ? fail(new Error(`ffmpeg exited ${code}`)) : ok())));

  const context = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: SCALE * SIZE * DENSITY, reducedMotion: 'no-preference' });
  const page = await context.newPage();
  const pending = new Set();
  page.on('request', (r) => !BEACONS.test(r.url()) && pending.add(r));
  for (const event of ['requestfinished', 'requestfailed']) page.on(event, (r) => pending.delete(r));

  // Time stands still: the page's timers (fake clock) and its animations (speed 0)
  // (installed, the fake clock still runs in real time: paused, the page's time moves only
  // with the frames, from before it opens, so its entrance is recorded from the start)
  await page.clock.install();
  await page.clock.pauseAt(Date.now() + 1000);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Animation.enable');
  await cdp.send('Animation.setPlaybackRate', { playbackRate: 0 });

  let ticks = 0;
  let frames = 0;
  let cursor = { x: VIEWPORT.width * 0.62, y: VIEWPORT.height * 0.82 };
  let ring = null;

  /** Waits, time stopped, for the requests still out (six seconds at most) */
  async function settle() {
    for (let waited = 0; pending.size && waited < 6000; waited += 50) await new Promise((r) => setTimeout(r, 50));
  }

  /** One frame: time on by 1/fps of a second, the cursor drawn, a screenshot (kept, or not) */
  async function frame({ keep = true } = {}) {
    const step = Math.round(((ticks + 1) * 1000) / FPS) - Math.round((ticks * 1000) / FPS);
    ticks++;
    await page.clock.runFor(step);
    await page.evaluate((ms) => {
      // (one the page paused stays paused; one driven by scrolling is the scroll's)
      for (const animation of document.getAnimations()) {
        if (animation.playState === 'running' && animation.timeline === document.timeline) animation.currentTime = (animation.currentTime ?? 0) + ms;
      }
    }, step);
    if (ring) ring.t = Math.min(1, ring.t + step / 350);
    await page.evaluate(({ x, y, ring }) => window.__cursor?.(x, y, ring && ring.t < 1 ? ring : null), { ...cursor, ring });
    // (taken either way, so the page draws as it would for a kept one)
    const shoot = () => page.screenshot({ type: 'jpeg', quality: DRAFT ? 85 : 94 });
    let image = await shoot();
    if (!keep) return;
    // Chrome draws a page in tiles, and on a heavy frame (a large page scaling, at a final
    // video's size) a screenshot can catch some not drawn yet: a dark patch for one frame.
    // With the page's time held, nothing else changes between two screenshots, so two alike
    // mean every tile is drawn (at most six tries)
    for (let tries = 0; tries < 5; tries++) {
      const again = await shoot();
      if (again.equals(image)) break;
      image = again;
    }
    if (!ffmpeg.stdin.write(image)) await new Promise((r) => ffmpeg.stdin.once('drain', r));
    frames++;
    if (frames % FPS === 0) process.stdout.write(`\r${frames / FPS}s recorded`);
  }

  const locate = (target) => (typeof target === 'string' ? page.locator(target).first() : target);

  const v = {
    page,
    locator: (selector) => page.locator(selector),
    /** A page, opened; its time held until the first frame, so an entrance is recorded whole
        (skip: its first seconds played but left out of the video) */
    async open(path = '/', { skip = 0 } = {}) {
      await page.goto(new URL(path, `${BASE}/`).toString(), { waitUntil: 'load' });
      await settle();
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate((selectors) => selectors.forEach((s) => document.querySelector(s)?.remove()), DEV_OVERLAYS);
      await addCursor(page, cursor.x, cursor.y);
      await page.mouse.move(cursor.x, cursor.y);
      for (let i = Math.round(skip * FPS); i > 0; i--) await frame({ keep: false });
    },
    async wait(seconds) {
      await settle();
      for (let i = Math.round(seconds * FPS); i > 0; i--) await frame();
    },
    /** The cursor glides to an element (its middle, or `at`: a point in it, as fractions), on a gentle curve */
    async moveTo(target, { duration = 0.9, at = [0.5, 0.5] } = {}) {
      const box = await locate(target).boundingBox();
      if (!box) throw new Error(`nothing on screen to move to: ${target}`);
      const from = { ...cursor };
      const to = { x: box.x + box.width * at[0], y: box.y + box.height * at[1] };
      const bow = { x: -(to.y - from.y) * 0.12, y: (to.x - from.x) * 0.12 };
      const count = Math.max(1, Math.round(duration * FPS));
      for (let i = 1; i <= count; i++) {
        const t = ease(i / count);
        const arc = Math.sin(Math.PI * t);
        cursor = { x: from.x + (to.x - from.x) * t + bow.x * arc, y: from.y + (to.y - from.y) * t + bow.y * arc };
        await page.mouse.move(cursor.x, cursor.y);
        await frame();
      }
    },
    async click() {
      await page.mouse.down();
      await frame();
      await page.mouse.up();
      ring = { x: cursor.x, y: cursor.y, t: 0 };
      await settle();
      await frame();
    },
    /** Scrolls smoothly to a y (px) or to an element (its top a fifth of the way down) */
    async scroll(target, { duration = 1.2 } = {}) {
      const from = await page.evaluate(() => scrollY);
      const to = typeof target === 'number' ? target : await locate(target).evaluate((el) => el.getBoundingClientRect().top + scrollY - innerHeight / 5);
      const count = Math.max(1, Math.round(duration * FPS));
      for (let i = 1; i <= count; i++) {
        await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), from + (to - from) * ease(i / count));
        await frame();
      }
    },
    async type(text, { perKey = 0.07 } = {}) {
      for (const key of text) {
        await page.keyboard.type(key);
        for (let i = Math.max(1, Math.round(perKey * FPS)); i > 0; i--) await frame();
      }
    },
    async press(key) {
      await page.keyboard.press(key);
      await settle();
      await frame();
    },
  };

  await scene.default(v);
  ffmpeg.stdin.end();
  await done;
  await browser.close();
  rmSync(scratch, { recursive: true, force: true });
  console.log(`\r${OUT}: ${(frames / FPS).toFixed(1)}s, ${frames} frames, ${OUTPUT.width}×${OUTPUT.height} at ${FPS} fps${FRAMED ? `, in a ${WINDOW_LOOK} browser window` : ''}${DENSITY > 1 ? ', supersampled' : ''}${DRAFT ? ' (a draft)' : ''}`);
  if (SHEET) sheet();
}

/** Nine frames in a grid (<out>.sheet.png), the first and the last among them, and how many
    frames jump (a cut, a flash, a gap) */
function sheet() {
  const length = Number(spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', OUT]).stdout.toString());
  const times = Array.from({ length: 9 }, (_, i) => (i * Math.max(0, length - 2 / FPS)) / 8);
  const file = OUT.replace(/\.mp4$/, '.sheet.png');
  const inputs = times.flatMap((t) => ['-ss', t.toFixed(2), '-i', OUT]);
  const tiles = times.map((_, i) => `[${i}:v]trim=end_frame=1,scale=640:-2[t${i}]`).join(';');
  spawnSync('ffmpeg', ['-v', 'error', '-y', ...inputs, '-filter_complex', `${tiles};${times.map((_, i) => `[t${i}]`).join('')}xstack=inputs=9:layout=0_0|w0_0|w0+w1_0|0_h0|w0_h0|w0+w1_h0|0_h0+h3|w0_h0+h3|w0+w1_h0+h3`, '-frames:v', '1', file]);
  const scores = spawnSync('ffmpeg', ['-v', 'error', '-i', OUT, '-vf', "select='gt(scene,0)',metadata=print:file=-", '-f', 'null', '-']).stdout.toString();
  const jumps = [...scores.matchAll(/scene_score=([\d.]+)/g)].filter(([, score]) => Number(score) > 0.25).length;
  console.log(`${file}: nine frames; ${jumps} sudden ${jumps === 1 ? 'jump' : 'jumps'} between frames`);
}

record().catch((error) => {
  // (ffmpeg stopped, so it doesn't add an error of its own about an empty video)
  ffmpeg?.kill('SIGKILL');
  console.error(`\n${error.message.split('\n')[0]}`);
  process.exit(1);
});
