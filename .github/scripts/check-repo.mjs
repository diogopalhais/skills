// Checks that the repo is consistent. Runs in CI and locally:
//
//   node .github/scripts/check-repo.mjs
//
// - every skill has a SKILL.md whose front matter has a name equal to its folder and a description
// - every skill is in a README list with a stable or experimental badge, has a **Needs:** line,
//   and is in exactly one plugin of the marketplace
// - every plugin's skill paths exist, and every script in a skill's scripts/ is executable
// - no tracked file holds a blocked name (a work project, client or company). The names come from
//   the BLOCKED_NAMES environment variable (comma-separated), a repo secret in CI, because the CI
//   log of a public repo is public too. A match prints the file and line, never the name.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const errors = [];
const fail = (msg) => errors.push(msg);

// --- Skills -------------------------------------------------------------------------------
const skills = readdirSync('skills').filter((d) => statSync(join('skills', d)).isDirectory()).sort();
for (const dir of skills) {
  const file = join('skills', dir, 'SKILL.md');
  if (!existsSync(file)) { fail(`${dir}: no SKILL.md`); continue; }
  const m = readFileSync(file, 'utf8').match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) { fail(`${file}: no front matter`); continue; }
  const field = (k) => m[1].match(new RegExp(`^${k}:\\s*(.+)$`, 'm'))?.[1].trim();
  const name = field('name');
  const description = field('description');
  if (name !== dir) fail(`${file}: name is "${name}", but the folder is "${dir}"`);
  if (!/^[a-z0-9-]{1,64}$/.test(name ?? '')) fail(`${file}: the name must be lowercase letters, digits and hyphens`);
  if (!description) fail(`${file}: no description`);
  else if (description.length > 1024) fail(`${file}: the description has ${description.length} characters (at most 1024)`);

  const scripts = join('skills', dir, 'scripts');
  if (existsSync(scripts)) {
    for (const s of readdirSync(scripts).filter((f) => f.endsWith('.sh'))) {
      if (!(statSync(join(scripts, s)).mode & 0o111)) fail(`${join(scripts, s)}: not executable (chmod +x)`);
    }
  }
}

// --- README --------------------------------------------------------------------------------
const readme = readFileSync('README.md', 'utf8');
for (const dir of skills) {
  const item = readme.split('\n').find((l) => l.startsWith('- ') && l.includes(`(skills/${dir}/SKILL.md)`));
  if (!item) fail(`README.md: ${dir} is not in a skills list`);
  else if (!/shieldcn\.dev\/badge\/(stable|experimental)\.svg/.test(item)) fail(`README.md: the line for ${dir} has no stable or experimental badge`);
}

// --- Skill pages ----------------------------------------------------------------------------
for (const dir of skills) {
  const file = join('skills', dir, 'SKILL.md');
  if (existsSync(file) && !/^\*\*Needs:\*\* /m.test(readFileSync(file, 'utf8'))) fail(`${file}: no **Needs:** line`);
}

// --- Marketplace -----------------------------------------------------------------------------
const market = JSON.parse(readFileSync('.claude-plugin/marketplace.json', 'utf8'));
const seen = new Map();
for (const plugin of market.plugins ?? []) {
  for (const path of plugin.skills ?? []) {
    const dir = path.replace(/^\.\/skills\//, '').replace(/\/$/, '');
    if (!existsSync(join('skills', dir, 'SKILL.md'))) fail(`marketplace.json: ${plugin.name} lists ${path}, which has no SKILL.md`);
    seen.set(dir, [...(seen.get(dir) ?? []), plugin.name]);
  }
}
for (const dir of skills) {
  const plugins = seen.get(dir) ?? [];
  if (plugins.length !== 1) fail(`marketplace.json: ${dir} is in ${plugins.length} plugins (${plugins.join(', ') || 'none'}); it must be in exactly one`);
}

// --- Blocked names ----------------------------------------------------------------------------
const blocked = (process.env.BLOCKED_NAMES ?? '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
if (blocked.length === 0) {
  console.log('note: BLOCKED_NAMES is not set, so the blocked-name check was skipped');
} else {
  const files = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean);
  for (const f of files) {
    if (f.endsWith('package-lock.json') || !existsSync(f)) continue;
    const text = readFileSync(f);
    if (text.includes(0)) continue; // binary
    text.toString('utf8').split('\n').forEach((line, i) => {
      const lower = line.toLowerCase();
      if (blocked.some((b) => lower.includes(b))) fail(`${f}:${i + 1}: holds a blocked name`);
    });
  }
}

if (errors.length) {
  console.error(`${errors.length} problem(s):\n${errors.map((e) => `- ${e}`).join('\n')}`);
  process.exit(1);
}
console.log(`ok: ${skills.length} skills, ${market.plugins.length} plugins${blocked.length ? `, ${blocked.length} blocked names checked` : ''}`);
