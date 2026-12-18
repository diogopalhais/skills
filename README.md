# Skills

[![check](https://github.com/diogopalhais/skills/actions/workflows/check.yml/badge.svg)](https://github.com/diogopalhais/skills/actions/workflows/check.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![Claude Code plugin](https://img.shields.io/badge/Claude_Code-plugin-D97757)](#install)

My skills for [Claude Code](https://docs.claude.com/en/docs/claude-code/skills). Each one teaches Claude a task I do often, and the rules for how I want it done.

A skill is a folder in `skills/` with a `SKILL.md`: what the skill is for, its rules, and its steps. Some also have a `scripts/` folder for the parts a script does better than a model, such as rendering images or recording frames. Claude loads a skill when a request matches its description, or when you type its name.

## The skills

Each skill has a status:

- ![Stable](https://img.shields.io/badge/status-stable-2ea44f) **Stable:** I use it on real work, and its steps no longer change much.
- ![Experimental](https://img.shields.io/badge/status-experimental-e3a008) **Experimental:** it works, but its output or its steps still change. Check its results closely.

The skills come in four plugins, one per category, so you can install only the ones you want.

### Code and pull requests (plugin `dp-code`)

| Skill | Status | What it does | Why use it | Needs |
|---|---|---|---|---|
| [`dp-task`](skills/dp-task/SKILL.md) | ![Stable](https://img.shields.io/badge/status-stable-2ea44f) | Takes a ticket from start to review: assesses it, plans it, implements it in stacked branches, opens the PRs and gets CI green. After my OK, it marks them ready, updates the ticket and announces them. | One request carries a ticket through every step, and it stops for your OK at the two points that matter: the plan and the announcement. It learns each project's tracker, tools and naming rules from the repo. | `gh`; a connector for the ticket tracker (such as Notion or Linear) unless the tickets are GitHub issues; the Slack connector to announce. Uses [OpenSpec](https://github.com/Fission-AI/OpenSpec) and `gh stack` when the repo does. |
| [`dp-review-pr`](skills/dp-review-pr/SKILL.md) | ![Stable](https://img.shields.io/badge/status-stable-2ea44f) | Reviews one pull request in depth and backs every finding with command output. After my OK, it posts the review and marks the Slack review request. | No guesses: each finding comes with the command that proves it, and "blocker" means proven breakage. It works in a throwaway worktree, so your own checkout is never touched. | `gh`; the Slack connector to mark the request |
| [`dp-outstanding-prs`](skills/dp-outstanding-prs/SKILL.md) | ![Stable](https://img.shields.io/badge/status-stable-2ea44f) | Lists every open PR, in any repo, that waits on me: to review, reply, fix or merge. | One GitHub query across all your repos, instead of checking each repo and notification. It says what each PR waits for and where to start. | `gh`, `jq` |

### Websites (plugin `dp-web`)

| Skill | Status | What it does | Why use it | Needs |
|---|---|---|---|---|
| [`dp-website-check`](skills/dp-website-check/SKILL.md) | ![Stable](https://img.shields.io/badge/status-stable-2ea44f) | Checks a website against the [specification.website](https://specification.website) checklist, reports what fails with evidence, then fixes it in the site's code and checks again. | A script checks the whole list, and each failure comes with evidence. You get fixes in your code, checked again, instead of a list of advice. | Node.js, `dig` |
| [`dp-site-video`](skills/dp-site-video/SKILL.md) | ![Experimental](https://img.shields.io/badge/status-experimental-e3a008) | Records a website's animations as a 60 fps video to post on X: frame by frame, with a cursor that clicks, in a macOS browser window. A quick draft first; the final video after my OK. | A screen recording drops frames and blurs. This holds the page's time between frames, so the video is smooth however slow the computer, and the same on every run. | Node.js, `ffmpeg` |

### Reading the web (plugin `dp-reading`)

| Skill | Status | What it does | Why use it | Needs |
|---|---|---|---|---|
| [`dp-x-post`](skills/dp-x-post/SKILL.md) | ![Stable](https://img.shields.io/badge/status-stable-2ea44f) | Reads an X post from a pasted link as plain text through [x.txt.mn](https://x.txt.mn/): author, date, likes, text and media links. On request, it also downloads the post's images. It only reads; it never posts. | X pages need a login and JavaScript, so Claude cannot read them with a normal web fetch. This gets the post in one call. | `curl` |

### Design (plugin `dp-design`)

| Skill | Status | What it does | Why use it | Needs |
|---|---|---|---|---|
| [`dp-logo`](skills/dp-logo/SKILL.md) | ![Experimental](https://img.shields.io/badge/status-experimental-e3a008) | Designs a minimal logo from [shapes.gallery](https://www.shapes.gallery/) shapes, compares three directions on one board, and exports every file a project needs: SVGs, favicons, app icons, an Open Graph image and a web manifest. | You compare directions side by side, then get every icon and image file in one step, with color contrast checked. | Node.js |
| [`dp-logo-hash`](skills/dp-logo-hash/SKILL.md) | ![Experimental](https://img.shields.io/badge/status-experimental-e3a008) | Makes a logo from a [hashvatar](https://www.hashvatar.com/), a background that is always the same for the same name, with a shapes.gallery shape on top. It exports the same files as `dp-logo`. | A project gets a distinct logo from its name alone, the same every time, with no color choices to make. | Node.js |

## What they have in common

- **Nothing leaves my computer without my OK.** No skill posts a review, sends a message, pushes, deploys or publishes until I confirm. The skill shows me what it will send first.
- **Every claim has evidence:** a command and its output, or a file and a line. A skill calls something a blocker only when it can show what breaks.
- **Each project sets its own rules.** The skills name no project. They read the repo's `AGENTS.md`, `CLAUDE.md` and lockfiles to learn its tools and rules, so one skill works across projects.
- **Plain English:** the answer first, then the details.

## Install

### As a plugin (to use the skills)

In Claude Code 2.1.275 or later, install a plugin in one step:

```text
/plugin install dp-code --marketplace diogopalhais/skills
```

Or add the marketplace once, then install the plugins you want:

```text
/plugin marketplace add diogopalhais/skills
/plugin install dp-code@dp-skills
/plugin install dp-web@dp-skills
/plugin install dp-reading@dp-skills
/plugin install dp-design@dp-skills
```

A skill from a plugin has the plugin's name in front of it, such as `/dp-code:dp-review-pr 123`. You seldom need to type it: Claude loads a skill on its own when your request matches its description.

The plugins have no version number, so they follow this repo's latest commit. To get new changes, run `/plugin marketplace update dp-skills`.

### As links to a clone (to change the skills)

Clone the repo, then link each skill into Claude Code's skills folder. A link, rather than a copy, means a `git pull` updates every skill, and your changes take effect at once.

```bash
git clone https://github.com/diogopalhais/skills.git ~/projects/skills
mkdir -p ~/.claude/skills
for skill in ~/projects/skills/skills/*/; do
  ln -s "${skill%/}" ~/.claude/skills/
done
```

To install one skill only, link only its folder. Linked skills keep their plain names, such as `/dp-review-pr 123`.

### What else to install

Skills with scripts install their own packages on first use (`npm ci` in their `scripts/` folder). `dp-site-video` also downloads Playwright's headless Chromium. Install the other tools in the tables yourself, such as `brew install ffmpeg jq`.

`dp-task` and `dp-review-pr` work best when the repo has an `AGENTS.md` or `CLAUDE.md` that names its ticket tracker, its Slack channel and its naming rules. Without one, they look at the repo itself and ask for what they cannot find. `dp-site-video` lays a page out 1728 px wide by default, as a full-screen window on my 16-inch MacBook Pro. Read a skill's `SKILL.md` before you use it, and change what does not fit you.

## Checks

Every push and pull request runs [these checks](.github/workflows/check.yml), and they run again every Monday to catch new vulnerabilities:

- **Skills, README and plugins:** each skill has valid front matter, a row in the README with a status badge, and a place in exactly one plugin. The plugin marketplace passes `claude plugin validate --strict`. No file names a work project, client or company: the names to block are kept in a repo secret, so the check never prints them.
- **Shell scripts:** `shellcheck` on every `.sh` file.
- **Package vulnerabilities:** `npm audit` on each skill's locked packages; it fails on a high or critical vulnerability.
- **Secret scan:** [gitleaks](https://github.com/gitleaks/gitleaks) on the new commits of each push and pull request, and on the whole git history every Monday.

The workflow follows GitHub's [security guidance](https://docs.github.com/en/actions/reference/security/secure-use): its token can only read, each action is pinned to a full commit SHA, and Dependabot keeps those pins current. To report a security problem, see [SECURITY.md](SECURITY.md).

Run the repo check locally with `node .github/scripts/check-repo.mjs`.

## Add a skill

1. Make a folder `skills/<name>/` with a `SKILL.md`. Its front matter needs a `name`, equal to the folder's name, and a `description`. The description says what the skill does and when to use it: Claude uses it to decide when to load the skill.
2. Put scripts in `skills/<name>/scripts/`, with exact versions in their `package.json`. Refer to them in `SKILL.md` as `${CLAUDE_SKILL_DIR}/scripts/...`, never with a full path.
3. Name no project, client or company in a skill. Read project details from the repo at run time.
4. Add the skill to a category table above, with the Experimental badge until it has run on real work, and add its folder to that category's plugin in `.claude-plugin/marketplace.json`.
5. Run `node .github/scripts/check-repo.mjs`, then link the folder into `~/.claude/skills/`.

## License

The skills and scripts in this repo are under the [MIT license](LICENSE). It does not cover the third-party material below.

## Third-party material

- **shapes.gallery** (`dp-logo`, `dp-logo-hash`): 72 SVG shapes by Monika Michalczyk. The site calls them free to copy but states no license. The scripts download them into a local cache and never commit them. Ask the author before you use a logo made from them commercially.
- **hashvatar** (`dp-logo-hash`): by Médhy Chabour, MIT license.
- **specification.website** (`dp-website-check`): the checklist by Joost de Valk. The skill reads it live on every run.
- **x.txt.mn** (`dp-x-post`): a public service that returns X posts as text. The skill calls it on every run.
