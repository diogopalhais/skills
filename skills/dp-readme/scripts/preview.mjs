// Screenshot a README as GitHub renders it, in the light and the dark theme.
//
//   node preview.mjs README.md <out folder> [owner/repo]   render a local file through GitHub's Markdown API
//   node preview.mjs --live <owner/repo> <out folder>      screenshot the live repo page
//
// Writes readme-light.png and readme-dark.png to the out folder and prints their paths.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const live = args[0] === '--live';
const [source, outArg, repo] = live ? [args[1], args[2]] : args;
if (!source || !outArg) {
  console.error('usage: node preview.mjs README.md <out folder> [owner/repo]\n       node preview.mjs --live <owner/repo> <out folder>');
  process.exit(2);
}
const out = resolve(outArg);
mkdirSync(out, { recursive: true });

const CSS = 'https://cdnjs.cloudflare.com/ajax/libs/github-markdown-css/5.8.1';
const themes = [
  { name: 'light', css: 'github-markdown-light', bg: '#ffffff' },
  { name: 'dark', css: 'github-markdown-dark', bg: '#0d1117' },
];

let body = '';
if (!live) {
  // mode "markdown" renders the way GitHub shows a README file ("gfm" turns single line breaks into <br>).
  const request = { text: readFileSync(source, 'utf8'), mode: 'markdown', ...(repo ? { context: repo } : {}) };
  body = execFileSync('gh', ['api', 'markdown', '--input', '-'], { input: JSON.stringify(request), encoding: 'utf8', timeout: 60_000 });
}

const browser = await chromium.launch();
try {
  for (const theme of themes) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, colorScheme: theme.name, deviceScaleFactor: 2 });
    let selector;
    if (live) {
      await page.goto(`https://github.com/${source}?preview=${Date.now()}`, { waitUntil: 'networkidle', timeout: 60_000 });
      selector = 'article.markdown-body';
    } else {
      const file = resolve(out, `readme-${theme.name}.html`);
      writeFileSync(file, `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="${CSS}/${theme.css}.min.css"><style>body{margin:0;background:${theme.bg}}.markdown-body{box-sizing:border-box;max-width:880px;margin:0 auto;padding:32px}</style></head><body><article class="markdown-body">${body}</article></body></html>`);
      await page.goto(`file://${file}`, { waitUntil: 'networkidle', timeout: 60_000 });
      selector = 'body';
    }
    const element = await page.$(selector);
    if (!element) throw new Error(`no README found on the page (${selector})`);
    const png = resolve(out, `readme-${theme.name}.png`);
    await element.screenshot({ path: png });
    const broken = await page.$$eval(`${selector} img`, (imgs) => imgs.filter((i) => i.complete && i.naturalWidth === 0 && getComputedStyle(i).display !== 'none').map((i) => i.alt || i.src));
    console.log(png);
    if (broken.length) console.log(`  images that did not load (${theme.name}): ${broken.join(', ')}`);
    await page.close();
  }
} finally {
  await browser.close();
}
