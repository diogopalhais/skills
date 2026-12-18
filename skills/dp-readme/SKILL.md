---
name: dp-readme
description: Write or improve a project's README so a visitor understands in seconds what the project does, how to install it and how to use it, with a short row of shieldcn badges, every command checked, and the page checked as GitHub renders it in light and dark themes. Use when I ask to write, rewrite, improve, tidy or review a README, to make a repo look good or ready to share or publish, or to add or fix README badges.
allowed-tools: Bash(${CLAUDE_SKILL_DIR}/scripts/check-readme.sh:*), Bash(node ${CLAUDE_SKILL_DIR}/scripts/preview.mjs:*)
---

# Write a project README

**Needs:** `gh` (signed in), `curl`, Node.js, and a Chromium for Playwright (`npx playwright-core install chromium` once) for the screenshots.

## What this is for

A visitor decides in a few seconds whether a project is for them. The README must say what the project does and for whom, show how to install and use it, and stop. Every command in it must work, and every badge must show real data. Details belong on other pages that the README links to.

## Steps

### 1. Learn the project from the repo

Read before you write. Do not guess a fact that a file can tell you.

- **What it is:** the current README, the package manifest (`package.json`, `pyproject.toml`, `Cargo.toml`, `go.mod` and so on), `gh repo view --json name,description,homepageUrl,visibility,licenseInfo,repositoryTopics`, and the docs folder.
- **How to install and run it:** the package manager from the lockfile, the scripts in the manifest, a `Makefile` or `justfile`, a `Dockerfile`, and the CI workflows. Whether the package is published (for example `npm view <name> version`).
- **What exists to link to:** `LICENSE`, `CONTRIBUTING.md`, `SECURITY.md`, `CHANGELOG.md`, a docs site, a demo, screenshots or a video.
- **Rules:** `AGENTS.md`, `CLAUDE.md` and the git log, for how the project names things and writes commit messages. Run `gh pr list` and note any open PR that changes the README.

If the README exists, keep what is accurate and the owner's voice. Change what is wrong, out of date, or in the way.

### 2. Decide the shape

Use this order, and omit any part the project does not need:

1. **Title and badges:** the project name, then one row of 3 to 5 badges (step 4).
2. **One or two sentences:** what it does and for whom. Answer first; no history, no "welcome".
3. **A picture,** only if one exists or the project is visual: a screenshot, a short video or a diagram. Do not make one up.
4. **Install:** the shortest working command for the common case.
5. **Usage:** the smallest example that does something real, with its output when that helps.
6. **More:** short list items that link out: docs, configuration, development, contributing, security, license, credits.

Keep it short. Prefer short lists to tables and long paragraphs. One line per item is often enough, because the details live on the linked page. A small project may need only parts 1, 2, 4 and 5.

### 3. Write it

- Plain English: short sentences, single verbs ("cancel", not "call off"), no idioms, no marketing words ("blazing", "powerful", "seamless").
- Say what the reader can do, not how the project was built, unless that is the point.
- Every command is one the reader can copy as it is. Run each one that is safe to run (install, build, test, a usage example) and fix the README, not the output, when they differ. Say which ones you could not run.
- No placeholders such as `your-name` or `TODO` in the final text. If a fact is missing, ask me.
- Relative links for files in the repo (`LICENSE`, `docs/setup.md`), so they work on forks and branches.
- Code blocks have a language (`bash`, `ts`, `text`).
- In a public repo, name no client, employer or internal system that the project does not already name in public.

### 4. Badges with shieldcn

Use [shieldcn](https://shieldcn.dev) for badges, not shields.io. If the `shieldcn-badges` skill is installed, load it for the full list of endpoints. Otherwise read <https://shieldcn.dev/docs/api-reference>.

**Choose 3 to 5 that a visitor cares about:**

- CI status: `/github/ci/{owner}/{repo}.svg?workflow={file}.yml`. Use the workflow's **file name**; its display name gives "not found".
- License: `/github/license/{owner}/{repo}.svg`.
- For a published package: its version (`/npm/{package}.svg`, `/pypi/{package}.svg` and so on), and downloads once they mean something.
- Last commit (`/github/last-commit/{owner}/{repo}.svg`) for a project people use as is, to show it is kept up.
- At most one brand badge, for the platform or tool the project is for, such as `/badge/Claude%20Code-plugin.svg?variant=branded&brand=claude`. The [showcase](https://shieldcn.dev/showcase) shows the `brand=` names and how they look.

Do not add badges with no meaning yet: stars on a new repo, downloads of an unpublished package, or a version that is never released.

**Style:**

- Dark badges: add `mode=dark` to every badge. Dark badges read well on GitHub's light and dark pages, so each badge needs only one image.
- `variant=secondary` for the plain badges, and `variant=branded&brand=<name>` only for the one brand badge.
- Status badges inside a list (such as stable and experimental) can be small, with a coloured dot: `/badge/stable.svg?size=xs&logo=ri:RiCircleFill&logoColor=2ea44f&variant=secondary&mode=dark`. Icon names from react-icons need their prefix: `ri:RiCircleFill`, not `ri:CircleFill`, which shows no icon.
- Put each badge in a link to the page it describes: CI to the workflow runs, license to `LICENSE`, the version to the package page.
- Write the badges as HTML on one line, `<a href="..."><img alt="CI status" src="https://shieldcn.dev/..."></a>`, with plain alt text.
- Only if I ask for separate light and dark badges: do not wrap a `<picture>` in a link, and do not put a link inside one either, because GitHub then never shows the dark image. Use two links instead, one with `#gh-dark-mode-only` at the end of its address and one with `#gh-light-mode-only`, each with its own image.

### 5. Check it

1. Check the badges and the links to files in the repo:

   ```bash
   ${CLAUDE_SKILL_DIR}/scripts/check-readme.sh README.md
   ```

   It asks shieldcn for each badge's data, so it finds a badge that looks fine but says "not found". It also checks other images and every relative link. Fix each `FAIL` line.

2. See the page as GitHub renders it, in both themes:

   ```bash
   node ${CLAUDE_SKILL_DIR}/scripts/preview.mjs README.md <scratch folder> <owner/repo>
   ```

   It sends the README to GitHub's Markdown API and takes light and dark screenshots. Read both images. Look for badges that wrap onto two lines, images that do not load, broken lists and long lines in code blocks. Relative images that are not pushed yet show as broken here; that is expected.

### 6. Hand it over

Show me the screenshots and a short list of what changed and what you could not check. Commit and push the way the repo works (a branch and a PR, or straight to main) only after I say so.

After the push, check the live page in both themes:

```bash
node ${CLAUDE_SKILL_DIR}/scripts/preview.mjs --live <owner/repo> <scratch folder>
```

## Rules

- The README describes only what the project does today. Do not describe plans as features.
- Do not invent numbers, users, benchmarks or quotes.
- Do not add a section only because other READMEs have one.
