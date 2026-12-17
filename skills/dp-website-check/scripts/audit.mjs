#!/usr/bin/env node
/**
 * Audit a website from the outside against the checks of specification.website that a script
 * can test: the HTML head, response headers, well-known files, agent readiness, DNS, and how
 * errors answer. Checks that need a person or a browser (contrast, keyboard use, Core Web
 * Vitals, consent) are listed as "manual".
 *
 *   node audit.mjs <url> [--pages N] [--json out.json]
 *
 * <url> can be a live site or a local preview (http://localhost:4321). DNS and HTTPS checks
 * are skipped for localhost. --pages: how many extra pages from the sitemap to check for the
 * per-page items (default 3).
 *
 * Each result: { id, category, level, title, status, evidence }, status one of
 * pass | fail | warn | manual | n/a. Exit code 0 always; read the statuses.
 */
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { parseHTML } from 'linkedom';

const args = process.argv.slice(2);
const target = args.find((a) => !a.startsWith('--'));
if (!target) {
  console.error('Usage: node audit.mjs <url> [--pages N] [--json out.json]');
  process.exit(2);
}
const option = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : fallback;
};
const extraPages = Number(option('pages', 3));
const jsonOut = option('json', null);

const base = new URL(target.includes('://') ? target : `https://${target}`);
const local = ['localhost', '127.0.0.1', '::1'].includes(base.hostname);
const UA = 'Mozilla/5.0 (compatible; website-check/1.0)';
const results = [];
const add = (category, level, title, status, evidence = '') => results.push({ category, level, title, status, evidence });

async function get(url, init = {}) {
  const started = Date.now();
  try {
    const response = await fetch(url, { redirect: 'manual', ...init, headers: { 'user-agent': UA, ...(init.headers ?? {}) } });
    const body = init.method === 'HEAD' ? '' : await response.text();
    return { status: response.status, headers: response.headers, body, url: String(url), ms: Date.now() - started };
  } catch (error) {
    return { status: 0, headers: new Headers(), body: '', url: String(url), error: error.message };
  }
}

/** Follows redirects by hand, keeping the chain */
async function follow(url, init = {}) {
  const chain = [];
  let current = String(url);
  for (let i = 0; i < 10; i++) {
    const response = await get(current, init);
    chain.push(`${response.status} ${current}`);
    const location = response.headers.get('location');
    if (response.status >= 300 && response.status < 400 && location) {
      current = new URL(location, current).toString();
      continue;
    }
    return { ...response, chain };
  }
  return { status: 0, headers: new Headers(), body: '', url: current, chain, error: 'too many redirects' };
}

const run = (cmd, cmdArgs) => {
  try {
    return execFileSync(cmd, cmdArgs, { encoding: 'utf8', timeout: 15000, stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return null;
  }
};

const short = (text, n = 140) => (text.length > n ? `${text.slice(0, n - 1)}…` : text);
const has = (value) => value !== null && value !== undefined && value !== '';

// ---------- The homepage ----------
const home = await follow(base);
if (!home.status) {
  console.error(`Could not reach ${base}: ${home.error}`);
  process.exit(1);
}
const origin = new URL(home.url).origin;
const { document: doc } = parseHTML(home.body);
const head = (selector) => doc.querySelector(selector);
const meta = (name) => head(`meta[name="${name}" i]`)?.getAttribute('content') ?? null;
const prop = (name) => head(`meta[property="${name}" i]`)?.getAttribute('content') ?? null;
const header = (name) => home.headers.get(name);

// ---------- Foundations ----------
add('Foundations', 'Required', 'Doctype', /^\s*<!doctype html>/i.test(home.body) ? 'pass' : 'fail', short(home.body.slice(0, 40)));
const lang = doc.documentElement?.getAttribute('lang');
add('Foundations', 'Required', 'lang attribute on <html>', has(lang) ? 'pass' : 'fail', lang ? `lang="${lang}"` : 'missing');
const charset = head('meta[charset]')?.getAttribute('charset') ?? (/charset=([\w-]+)/i.exec(header('content-type') ?? '')?.[1] ?? null);
add('Foundations', 'Required', 'Character encoding', charset?.toLowerCase() === 'utf-8' ? 'pass' : charset ? 'warn' : 'fail', charset ?? 'none declared');
const viewport = meta('viewport');
add('Foundations', 'Required', 'Viewport meta', viewport?.includes('width=device-width') ? (/user-scalable\s*=\s*no|maximum-scale\s*=\s*1(\.0)?\b/.test(viewport) ? 'warn' : 'pass') : 'fail', viewport ?? 'missing (zoom blocked is a warning)');
const title = doc.querySelector('title')?.textContent.trim();
add('Foundations', 'Required', 'Title element', title ? 'pass' : 'fail', title ? `"${short(title, 80)}" (${title.length} chars)` : 'missing');
const description = meta('description');
add('Foundations', 'Recommended', 'Meta description', description ? (description.length > 170 ? 'warn' : 'pass') : 'fail', description ? `${description.length} chars` : 'missing');
const canonical = head('link[rel="canonical"]')?.getAttribute('href');
add('Foundations', 'Recommended', 'Canonical URL', canonical ? (new URL(canonical, home.url).origin === origin ? 'pass' : 'warn') : 'fail', canonical ?? 'missing');
const icon = head('link[rel~="icon"]')?.getAttribute('href');
const iconOk = icon ? (await get(new URL(icon, home.url), { method: 'HEAD' })).status === 200 : (await get(`${origin}/favicon.ico`, { method: 'HEAD' })).status === 200;
add('Foundations', 'Recommended', 'Favicon and app icons', iconOk ? (head('link[rel="apple-touch-icon"]') ? 'pass' : 'warn') : 'fail', `${icon ?? '/favicon.ico'}${head('link[rel="apple-touch-icon"]') ? ', apple-touch-icon' : ', no apple-touch-icon'}`);
add('Foundations', 'Recommended', 'theme-color', meta('theme-color') ? 'pass' : 'warn', meta('theme-color') ?? 'missing');
add('Foundations', 'Recommended', 'color-scheme', meta('color-scheme') ? 'pass' : 'warn', meta('color-scheme') ?? 'missing (meta name="color-scheme")');
const og = ['og:title', 'og:description', 'og:image', 'og:url', 'og:type'].filter((p) => !prop(p));
let ogImage = 'n/a';
if (prop('og:image')) {
  const image = await get(new URL(prop('og:image'), home.url), { method: 'HEAD' });
  ogImage = `${image.status} ${image.headers.get('content-type') ?? ''}`;
  if (image.status !== 200) og.push('og:image does not load');
  if (!/^https?:\/\//.test(prop('og:image'))) og.push('og:image is not absolute');
}
add('Foundations', 'Recommended', 'Open Graph', og.length ? 'fail' : 'pass', og.length ? `missing or wrong: ${og.join(', ')}` : `image ${ogImage}`);
const feed = head('link[rel="alternate"][type*="rss"], link[rel="alternate"][type*="atom"], link[rel="alternate"][type*="feed+json"]');
add('Foundations', 'Recommended', 'Feed discovery', feed ? 'pass' : 'manual', feed ? feed.getAttribute('href') : 'no feed linked: needed only if the site publishes posts');

// ---------- SEO ----------
const robotsMeta = meta('robots') ?? '';
const xRobots = header('x-robots-tag') ?? '';
add('SEO', 'Required', 'Meta robots and X-Robots-Tag', /noindex/i.test(`${robotsMeta} ${xRobots}`) ? 'warn' : 'pass', `${robotsMeta || 'no meta robots'}; ${xRobots || 'no X-Robots-Tag'} (noindex on the homepage is a warning)`);
const robots = await get(`${origin}/robots.txt`);
const robotsOk = robots.status === 200 && !/<html/i.test(robots.body);
const sitemapLines = robotsOk ? [...robots.body.matchAll(/^\s*sitemap:\s*(\S+)/gim)].map((m) => m[1]) : [];
add('SEO', 'Recommended', 'robots.txt', robotsOk ? (sitemapLines.length ? 'pass' : 'warn') : 'fail', robotsOk ? (sitemapLines.length ? `lists ${sitemapLines.length} sitemap(s)` : 'no Sitemap: line') : `status ${robots.status}`);
const sitemapUrls = sitemapLines.length ? sitemapLines : [`${origin}/sitemap.xml`, `${origin}/sitemap-index.xml`];
let pageUrls = [];
let sitemapFound = null;
for (const url of sitemapUrls) {
  const sitemap = await get(url);
  if (sitemap.status !== 200 || !/<(urlset|sitemapindex)/.test(sitemap.body)) continue;
  sitemapFound = url;
  let locs = [...sitemap.body.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]);
  if (/<sitemapindex/.test(sitemap.body) && locs[0]) {
    const child = await get(locs[0]);
    locs = [...child.body.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]);
  }
  pageUrls = locs;
  break;
}
add('SEO', 'Recommended', 'XML sitemap', sitemapFound ? 'pass' : 'fail', sitemapFound ? `${sitemapFound}: ${pageUrls.length} URLs` : 'none found');
const ld = [...doc.querySelectorAll('script[type="application/ld+json"]')];
const ldTypes = [];
let ldBroken = 0;
for (const script of ld) {
  try {
    const data = JSON.parse(script.textContent);
    for (const item of [data, ...(data['@graph'] ?? [])].flat()) if (item?.['@type']) ldTypes.push(item['@type']);
  } catch {
    ldBroken++;
  }
}
add('SEO', 'Recommended', 'Structured data (JSON-LD)', ld.length && !ldBroken ? 'pass' : ldBroken ? 'fail' : 'warn', ld.length ? `${ldTypes.flat().join(', ') || 'no @type'}${ldBroken ? `; ${ldBroken} block(s) not valid JSON` : ''}` : 'none (Person or Organization and WebSite help on a homepage)');
const missing = await follow(`${origin}/this-page-should-not-exist-${Date.now()}/`);
add('SEO', 'Avoid', 'Soft 404s', missing.status === 404 ? 'pass' : 'fail', `an unknown address answers ${missing.status}`);

// ---------- Security ----------
if (!local) {
  const plain = await get(`http://${base.host}/`);
  const toHttps = plain.status >= 300 && plain.status < 400 && (plain.headers.get('location') ?? '').startsWith('https://');
  add('Security', 'Required', 'HTTPS and TLS', home.url.startsWith('https://') && toHttps ? 'pass' : 'fail', `http:// answers ${plain.status}${toHttps ? ` → ${plain.headers.get('location')}` : ' (no redirect to https)'}`);
  add('SEO', 'Required', 'Redirects', toHttps && [301, 308].includes(plain.status) ? 'pass' : toHttps ? 'warn' : 'fail', `http → https is a ${plain.status}${[301, 308].includes(plain.status) ? '' : ' (use 301 or 308)'}; homepage chain: ${home.chain.join(' → ')}`);
  const hsts = header('strict-transport-security');
  const maxAge = Number(/max-age=(\d+)/i.exec(hsts ?? '')?.[1] ?? 0);
  add('Security', 'Required', 'HSTS', maxAge >= 15552000 ? 'pass' : hsts ? 'warn' : 'fail', hsts ?? 'missing');
}
add('Security', 'Required', 'X-Content-Type-Options', header('x-content-type-options')?.toLowerCase() === 'nosniff' ? 'pass' : 'fail', header('x-content-type-options') ?? 'missing');
const csp = header('content-security-policy') ?? '';
const framing = /frame-ancestors/i.test(csp) || /^(deny|sameorigin)$/i.test(header('x-frame-options') ?? '');
add('Security', 'Required', 'Clickjacking protection', framing ? 'pass' : 'fail', /frame-ancestors/i.test(csp) ? 'CSP frame-ancestors' : header('x-frame-options') ? `X-Frame-Options: ${header('x-frame-options')}` : 'no frame-ancestors or X-Frame-Options');
const cookies = home.headers.getSetCookie?.() ?? [];
const weakCookies = cookies.filter((c) => !/;\s*secure/i.test(c) || !/;\s*samesite/i.test(c));
add('Security', 'Required', 'Cookie attributes', !cookies.length ? 'n/a' : weakCookies.length ? 'fail' : 'pass', cookies.length ? `${cookies.length} cookie(s), ${weakCookies.length} without Secure or SameSite` : 'no cookies set');
add('Security', 'Recommended', 'Content Security Policy', csp ? 'pass' : header('content-security-policy-report-only') ? 'warn' : 'fail', csp ? short(csp) : 'missing');
add('Security', 'Recommended', 'Referrer-Policy', header('referrer-policy') ? 'pass' : head('meta[name="referrer"]') ? 'pass' : 'fail', header('referrer-policy') ?? meta('referrer') ?? 'missing');
add('Security', 'Recommended', 'Permissions-Policy', header('permissions-policy') ? 'pass' : 'warn', header('permissions-policy') ?? 'missing');
add('Security', 'Avoid', 'X-XSS-Protection', header('x-xss-protection') && header('x-xss-protection') !== '0' ? 'fail' : 'pass', header('x-xss-protection') ?? 'not sent');
const insecure = [...doc.querySelectorAll('[src^="http://"], link[href^="http://"][rel="stylesheet"]')].map((el) => el.getAttribute('src') ?? el.getAttribute('href'));
add('Security', 'Recommended', 'Mixed content', insecure.length ? 'fail' : 'pass', insecure.length ? short(insecure.join(', ')) : 'none on the homepage');
const crossScripts = [...doc.querySelectorAll('script[src], link[rel="stylesheet"][href]')].filter((el) => {
  const url = new URL(el.getAttribute('src') ?? el.getAttribute('href'), home.url);
  return url.origin !== origin;
});
const noSri = crossScripts.filter((el) => !el.hasAttribute('integrity'));
add('Security', 'Recommended', 'Subresource Integrity', !crossScripts.length ? 'n/a' : noSri.length ? 'warn' : 'pass', crossScripts.length ? `${noSri.length} of ${crossScripts.length} cross-origin scripts or styles without integrity: ${short(noSri.map((el) => new URL(el.getAttribute('src') ?? el.getAttribute('href'), home.url).host).join(', '), 100)}` : 'no cross-origin scripts or styles');
const securityTxt = await get(`${origin}/.well-known/security.txt`);
const secOk = securityTxt.status === 200 && /^contact:/im.test(securityTxt.body);
const expires = /^expires:\s*(.+)$/im.exec(securityTxt.body)?.[1];
add('Security', 'Recommended', 'security.txt', secOk ? (expires && new Date(expires) > new Date() ? 'pass' : 'warn') : 'fail', secOk ? `Contact set; Expires ${expires ?? 'missing'}` : `status ${securityTxt.status}`);
if (!local) {
  const host = base.hostname.replace(/^www\./, '');
  const caa = run('dig', ['+short', 'CAA', host]);
  add('Security', 'Recommended', 'DNS CAA records', caa === null ? 'manual' : caa ? 'pass' : 'warn', caa === null ? 'dig not available' : caa ? short(caa.replace(/\n/g, '; ')) : 'none');
  const ds = run('dig', ['+short', 'DS', host]);
  add('Security', 'Optional', 'DNSSEC', ds === null ? 'manual' : ds ? 'pass' : 'warn', ds === null ? 'dig not available' : ds ? 'DS record found' : 'no DS record: the zone is not signed');
}

// ---------- Accessibility (what the HTML alone shows) ----------
const imgs = [...doc.querySelectorAll('main img, body img')];
const noAlt = [...new Set(imgs.filter((img) => !img.hasAttribute('alt')).map((img) => img.getAttribute('src')))];
add('Accessibility', 'Required', 'Image alt text', noAlt.length ? 'fail' : 'pass', noAlt.length ? `${noAlt.length} img without alt: ${short(noAlt.join(', '), 100)}` : `${imgs.length} images, all with alt`);
// A name from its words, its own label, or a labelled picture inside it (img alt, an svg with
// role="img" and aria-label, or an svg <title>)
const nameOf = (el) =>
  Boolean(
    el.textContent.replace(/[\s\u2060\u200b]/g, '') ||
      el.getAttribute('aria-label') ||
      el.getAttribute('aria-labelledby') ||
      el.getAttribute('title') ||
      el.querySelector('img[alt]:not([alt=""]), [role="img"][aria-label], svg[aria-label], svg > title'),
  );
const emptyLinks = [...doc.querySelectorAll('a[href]')].filter((a) => !nameOf(a) && a.getAttribute('aria-hidden') !== 'true');
const emptyButtons = [...doc.querySelectorAll('button')].filter((b) => !nameOf(b));
add('Accessibility', 'Avoid', 'Empty links and buttons', emptyLinks.length + emptyButtons.length ? 'fail' : 'pass', `${emptyLinks.length} links and ${emptyButtons.length} buttons with no name${emptyLinks.length ? `: ${short(emptyLinks.map((a) => a.getAttribute('href')).join(', '), 90)}` : ''}`);
const firstLink = doc.querySelector('body a[href]');
add('Accessibility', 'Required', 'Skip links', firstLink?.getAttribute('href')?.startsWith('#') ? 'pass' : 'warn', firstLink ? `first link: ${firstLink.getAttribute('href')}` : 'no links');
const landmarks = ['main', 'header, [role="banner"]', 'nav, [role="navigation"]', 'footer, [role="contentinfo"]'].filter((s) => doc.querySelector(s));
add('Accessibility', 'Required', 'Semantic HTML and landmarks', doc.querySelectorAll('main').length === 1 ? 'pass' : 'fail', `${doc.querySelectorAll('main').length} <main>; landmarks: ${landmarks.map((s) => s.split(',')[0]).join(', ') || 'none'}`);
const fields = [...doc.querySelectorAll('input:not([type="hidden"]):not([type="submit"]):not([type="button"]), select, textarea')];
const unlabelled = fields.filter((f) => !(f.id && doc.querySelector(`label[for="${f.id}"]`)) && !f.closest('label') && !f.getAttribute('aria-label') && !f.getAttribute('aria-labelledby'));
add('Accessibility', 'Required', 'Form labels', !fields.length ? 'n/a' : unlabelled.length ? 'fail' : 'pass', fields.length ? `${unlabelled.length} of ${fields.length} fields without a label` : 'no form fields');
for (const title of ['Colour contrast', 'Keyboard navigation', 'Visible focus indicators', 'Reduced motion', 'Touch target size']) add('Accessibility', 'Required', title, 'manual', 'needs a browser: check with the keyboard, DevTools, or axe');

// Heading order on the homepage and a few pages
async function headings(html) {
  const { document } = parseHTML(html);
  const levels = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map((h) => Number(h.tagName[1]));
  const skips = levels.filter((level, i) => i > 0 && level > levels[i - 1] + 1).length;
  return { h1: levels.filter((l) => l === 1).length, skips, document };
}
const sample = [home.url, ...pageUrls.filter((u) => u.replace(/\/$/, '') !== home.url.replace(/\/$/, '')).slice(0, extraPages)];
const headingNotes = [];
const pageNotes = [];
for (const url of sample) {
  const page = url === home.url ? home : await follow(url);
  const { h1, skips, document } = await headings(page.body);
  const path = new URL(url).pathname;
  if (h1 !== 1 || skips) headingNotes.push(`${path}: ${h1} h1, ${skips} skipped level(s)`);
  const issues = [];
  if (!document.querySelector('title')?.textContent.trim()) issues.push('no title');
  if (!document.querySelector('meta[name="description"]')) issues.push('no description');
  if (!document.querySelector('link[rel="canonical"]')) issues.push('no canonical');
  if (page.status !== 200) issues.push(`status ${page.status}`);
  if (issues.length) pageNotes.push(`${path}: ${issues.join(', ')}`);
}
add('SEO', 'Required', 'Heading hierarchy', headingNotes.length ? 'warn' : 'pass', headingNotes.length ? short(headingNotes.join('; '), 200) : `one h1 and no skipped levels on ${sample.length} page(s)`);
add('Foundations', 'Required', 'Every page has a title, description and canonical', pageNotes.length ? 'fail' : 'pass', pageNotes.length ? short(pageNotes.join('; '), 200) : `${sample.length} page(s) checked`);

// ---------- Agent readiness ----------
const llms = await get(`${origin}/llms.txt`);
add('Agent Readiness', 'Recommended', '/llms.txt', llms.status === 200 && /^#\s/m.test(llms.body) && !/<html/i.test(llms.body) ? 'pass' : 'fail', llms.status === 200 ? `${llms.body.length} chars` : `status ${llms.status}`);
const md = await get(home.url, { headers: { accept: 'text/markdown' } });
const mdType = md.headers.get('content-type') ?? '';
add('Agent Readiness', 'Recommended', 'Per-page Markdown', mdType.startsWith('text/markdown') ? (/accept/i.test(md.headers.get('vary') ?? '') ? 'pass' : 'warn') : 'fail', `Accept: text/markdown answers ${mdType || md.status}${md.headers.get('vary') ? `; Vary: ${md.headers.get('vary')}` : '; no Vary'}`);
const link = header('link');
add('Agent Readiness', 'Recommended', 'HTTP Link headers', link ? (/rel="?(api-catalog|service-desc|service-doc|describedby)/i.test(link) ? 'pass' : 'warn') : 'fail', link ? short(link, 160) : 'no Link header on the homepage');
const aiBots = ['GPTBot', 'ClaudeBot', 'Google-Extended', 'PerplexityBot', 'CCBot'].filter((bot) => new RegExp(`user-agent:\\s*${bot}`, 'i').test(robots.body));
add('Agent Readiness', 'Recommended', 'robots.txt for AI crawlers', !robotsOk ? 'fail' : aiBots.length || /content-signal/i.test(robots.body) ? 'pass' : 'warn', robotsOk ? `${aiBots.length ? `rules for ${aiBots.join(', ')}` : 'no AI crawler rules'}${/content-signal/i.test(robots.body) ? '; Content-Signal set' : ''}` : 'no robots.txt');
const skills = await get(`${origin}/.well-known/agent-skills/index.json`);
add('Agent Readiness', 'Recommended', 'Agent Skills discovery', skills.status === 200 ? 'pass' : 'n/a', skills.status === 200 ? 'index.json found' : 'none: only worth adding if the site offers skills for agents');
const catalog = await get(`${origin}/.well-known/api-catalog`, { method: 'HEAD' });
add('Well-Known URIs', 'Recommended', 'api-catalog', catalog.status === 200 ? 'pass' : 'n/a', catalog.status === 200 ? 'found' : 'none: only for sites with a public API');

// ---------- Performance ----------
const compressed = await get(home.url, { headers: { 'accept-encoding': 'br, gzip' }, method: 'HEAD' });
const encoding = compressed.headers.get('content-encoding');
add('Performance', 'Required', 'Compression', encoding ? 'pass' : local ? 'manual' : 'fail', encoding ?? 'HTML sent uncompressed');
add('Performance', 'Required', 'Cache-Control', header('cache-control') ? 'pass' : 'warn', `HTML: ${header('cache-control') ?? 'none'}`);
const asset = [...doc.querySelectorAll('script[src], link[rel="stylesheet"][href]')].map((el) => new URL(el.getAttribute('src') ?? el.getAttribute('href'), home.url)).find((u) => u.origin === origin);
if (asset) {
  const a = await get(asset, { method: 'HEAD' });
  const cc = a.headers.get('cache-control') ?? 'none';
  const maxAge = Number(/max-age=(\d+)/.exec(cc)?.[1] ?? 0);
  add('Performance', 'Required', 'Long cache on static assets', /immutable/.test(cc) || maxAge >= 2592000 ? 'pass' : 'warn', `${asset.pathname}: ${cc}`);
}
const unsized = [...doc.querySelectorAll('img')].filter((img) => !img.getAttribute('width') || !img.getAttribute('height'));
add('Performance', 'Required', 'Image dimensions (layout shift)', unsized.length ? 'warn' : 'pass', unsized.length ? `${unsized.length} img without width and height` : 'all images sized');
if (!local) {
  const version = run('curl', ['-sI', '--http2', '-o', '/dev/null', '-w', '%{http_version}', '--max-time', '15', home.url]);
  add('Performance', 'Recommended', 'HTTP/2 and HTTP/3', version === null ? 'manual' : Number(version) >= 2 ? 'pass' : 'warn', version === null ? 'curl not available' : `HTTP/${version}${/h3/.test(header('alt-svc') ?? '') ? ', HTTP/3 offered (Alt-Svc)' : ''}`);
}
add('Performance', 'Required', 'Core Web Vitals', 'manual', 'needs field data or a browser: PageSpeed Insights or Lighthouse');

// ---------- Resilience ----------
const notFoundBody = parseHTML(missing.body).document;
add('Resilience', 'Required', 'Custom error pages', missing.status === 404 && notFoundBody.querySelector('a[href="/"], a[href="./"], a[href^="' + origin + '"]') ? 'pass' : missing.status === 404 ? 'warn' : 'fail', missing.status === 404 ? 'a 404 page answers unknown addresses' : `unknown addresses answer ${missing.status}`);
const manifest = head('link[rel="manifest"]');
add('Resilience', 'Recommended', 'Web app manifest', manifest ? 'pass' : 'warn', manifest?.getAttribute('href') ?? 'none linked');
if (!local) {
  const aaaa = run('dig', ['+short', 'AAAA', base.hostname]);
  add('Resilience', 'Recommended', 'IPv6 reachability', aaaa === null ? 'manual' : aaaa ? 'pass' : 'warn', aaaa === null ? 'dig not available' : aaaa ? short(aaaa.replace(/\n/g, ', '), 80) : 'no AAAA record');
}

// ---------- Privacy ----------
const thirdParty = [...new Set([...doc.querySelectorAll('script[src]')].map((s) => new URL(s.getAttribute('src'), home.url)).filter((u) => u.origin !== origin).map((u) => u.host))];
add('Privacy', 'Recommended', 'Third-party scripts', thirdParty.length ? 'warn' : 'pass', thirdParty.length ? `loads scripts from ${thirdParty.join(', ')}` : 'none');
const privacyLink = [...doc.querySelectorAll('a[href]')].some((a) => /privacy/i.test(`${a.textContent} ${a.getAttribute('href')}`));
add('Privacy', 'Required', 'Privacy policy', privacyLink ? 'pass' : 'manual', privacyLink ? 'linked from the homepage' : 'none linked: needed when the site collects personal data or sets tracking cookies');

// ---------- Output ----------
const order = { Required: 0, Recommended: 1, Optional: 2, Avoid: 0 };
const mark = { pass: '✓', fail: '✗', warn: '!', manual: '?', 'n/a': '–' };
const counts = results.reduce((acc, r) => ((acc[r.status] = (acc[r.status] ?? 0) + 1), acc), {});
console.log(`Website check: ${home.url}  (${new Date().toISOString().slice(0, 10)})`);
console.log(`pass ${counts.pass ?? 0} · fail ${counts.fail ?? 0} · warn ${counts.warn ?? 0} · manual ${counts.manual ?? 0} · n/a ${counts['n/a'] ?? 0}\n`);
for (const category of [...new Set(results.map((r) => r.category))]) {
  console.log(`## ${category}`);
  for (const r of results.filter((x) => x.category === category).sort((a, b) => order[a.level] - order[b.level])) {
    console.log(`${mark[r.status]} [${r.level}] ${r.title}: ${r.evidence}`);
  }
  console.log('');
}
if (jsonOut) writeFileSync(jsonOut, JSON.stringify({ url: home.url, date: new Date().toISOString(), results }, null, 2));
