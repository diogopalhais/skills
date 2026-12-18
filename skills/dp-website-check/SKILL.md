---
name: dp-website-check
description: Check a website against the specification.website checklist (foundations, SEO, accessibility, security, well-known URIs, agent readiness, performance, privacy, resilience, internationalisation), report what fails with evidence, then fix it in the site's code and check again. Use when I ask to check, audit, validate or fix a website, or to make a site "agent ready" or "spec compliant".
argument-hint: <url> [project folder] [focus: categories or items]
---

# Check and fix a website

**Needs:** Node.js; `dig` for the DNS checks (without it, those checks are marked manual).

Input: `$ARGUMENTS`. The first word is the site's URL. Then, optionally, the folder of the site's code (default: the current folder, if it is that site's repo) and focus notes (categories or items to check first, or only).

If no URL is given, ask for one.

## The checklist

The checks come from [specification.website](https://specification.website), a platform-neutral checklist of what a website should do, by Joost de Valk. Each item has a level: **Required**, **Recommended**, **Optional**, or **Avoid** (do not do this). Each item has its own page with the reasons and how to do it.

Do not work from memory of the checklist: it changes. Read the current one in every run (step 2).

## Rules

These rules come from earlier runs. Follow every one.

- **Nothing outside the code changes before my OK.** Do not deploy, push, merge, change DNS, or change a hosting dashboard until I confirm the plan. Code changes in the project folder are fine.
- **Never claim what is not true.** Some items only apply to some sites. Do not add an API catalog to a site with no public API, DNS-AID records without an AI agent to point to, a cookie banner without cookies, or an Agent Skills index without skills. Mark the item "n/a" and say why in one line.
- **Prove every finding.** Every fail needs evidence: the audit line, or a command and its output. The audit's HTML checks are heuristics: before you report one, confirm it in the page's markup (for example, an "empty" link can hold an svg with an aria-label).
- **Blocker means proven breakage.** Required items that fail are "fix". Recommended items are "should fix". Optional items are "could do". Do not raise a level because an item sounds important.
- **Fix at the right layer.** Find out where each fix belongs before you write it: the HTML and its head are in the code; response headers belong to the host. Some hosts cannot set headers at all (GitHub Pages), so they need a layer in front (a Cloudflare Transform Rule or Worker). Others use a config file: `_headers` (Netlify, Cloudflare Pages), `vercel.json` (Vercel), the server config (nginx, Apache).
- **Check after every fix.** Build the site, run its own checks (tests, typecheck), then run the audit again against a local preview. After a deploy, run it against the live site.
- **Do not install packages while the site's dev server runs.** It breaks the server's prepared packages. Stop the server, install, clear its cache (for Vite: `node_modules/.vite`), and start it again.
- **Write in plain English.** Lead with the verdict. Use single verbs, not phrasal verbs, and no idioms. Report problems and doubts; do not list every check that passed.

## Steps

### 0. Set up the script (first use only)

```bash
[ -d "${CLAUDE_SKILL_DIR}/scripts/node_modules" ] || npm ci --prefix "${CLAUDE_SKILL_DIR}/scripts"
```

### 1. Learn the site

- **The code:** is the project folder the code of this site? Check the git remote and the configured site URL (for example `site` in `astro.config.*`, `baseURL` in Hugo, `url` in `_config.yml`). If there is no code, the run ends at the report.
- **Open work:** run `gh pr list` and note open PRs that touch the same files.
- **The host:** read the response headers once (`curl -sI <url>`): `server`, `cf-ray` (Cloudflare), `x-github-request-id` (GitHub Pages), `x-vercel-id`, `x-nf-request-id` (Netlify), `fly-request-id`. This decides where header fixes go.
- **What the site is:** a personal site, a blog, a shop, an app, docs? Does it have a public API, forms, accounts, cookies, more than one language? This decides which items apply.

### 2. Read the current checklist

```bash
curl -s https://specification.website/checklist.md -o "$TMPDIR/spec-checklist.md"
```

Read it. It lists every item by category with its level and a link to its page. When you need the details of an item (what passes, how to fix it), read its page as Markdown: replace the address's last `/` with `.md` (`/spec/foundations/doctype/` becomes `/spec/foundations/doctype.md`), or send `Accept: text/markdown`. Its search also helps: `https://specification.website/.well-known/search?q=<words>`.

### 3. Run the audit

```bash
node "${CLAUDE_SKILL_DIR}/scripts/audit.mjs" <url> --pages 3 --json "$TMPDIR/website-check.json"
```

It checks about 55 items from outside the site: the HTML head, the headers, the well-known files, agent readiness, DNS (with `dig`), compression and caching, and how unknown addresses answer. It checks the homepage and a few pages from the sitemap. Each line has a status:

- `✓` pass, `✗` fail, `!` warn (works, but short of the item), `?` manual (needs a browser or a person), `–` n/a.

Then cover what the script cannot:
- **Checklist items it does not test:** go through the checklist from step 2. For each item that applies to this site and is not in the audit, check it by hand (curl, or the page's source).
- **Browser items** (contrast, keyboard use, visible focus, reduced motion, touch targets, Core Web Vitals): if a browser is available (Playwright, or the built-in browser), check them on the homepage and one inner page. Tab through the page and watch the focus; emulate `prefers-reduced-motion`; measure with Lighthouse if it is installed. If no browser is available, list them as manual.

### 4. Report

Show me, in this order:

1. **Verdict:** one or two sentences: how the site stands and the most important fixes.
2. **To fix:** a table of every fail and warning, Required first, then Avoid, then Recommended, then Optional. Columns: item, level, evidence (short), the fix, where it goes (code, host, DNS, dashboard). Link each item to its page on specification.website.
3. **Not applicable:** each item marked n/a, with the reason in one line.
4. **Manual:** what still needs a person, and how to check it.

Ask which fixes to make. Suggest a default: every Required and Recommended fix that lives in the code.

### 5. Fix

- Make the fixes I chose, in the project folder. Follow the site's own conventions: its framework, its components, its comment style.
- **Code fixes** (head tags, markup, files in the public folder such as `robots.txt`, `llms.txt` or `.well-known/security.txt`): write them, then build and run the site's checks.
- **Host fixes** (headers, redirects): write them where the host reads them (a config file, a Worker in the repo). If the change is only possible in a dashboard, give me the exact steps instead.
- **DNS fixes** (CAA, DNSSEC): give me the exact records and where to add them. Do not change DNS yourself.
- Run the audit against a local preview of the built site and compare it with the first run. Report what changed: item by item, before and after.

### 6. Ship (after my OK)

- Commit with a message that says what changed and why. Push or open a PR as I ask.
- After the deploy, run the audit against the live site again, and confirm each fix there. Report the counts before and after.
- List what is left: dashboard steps, DNS records, and manual checks.
