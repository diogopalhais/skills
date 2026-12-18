# Skills

My skills for [Claude Code](https://docs.claude.com/en/docs/claude-code/skills). Each one teaches Claude a task I do often, such as reviewing a pull request, checking a website, or recording a video of one, and how I want it done.

A skill is a folder in `skills/` with a `SKILL.md`: what the skill is for, its rules, and its steps. Some also have a `scripts/` folder for the parts a script does better than a model: rendering images, auditing a site, recording frames. Claude reads the skill when a request matches its description, or when I type its name, such as `/dp-review-pr 123`.

## The skills

Each skill has a status:

- **Stable:** I use it on real work, and its steps no longer change much.
- **Experimental:** it works, but its output or its steps still change. Check its results closely.

### Code and pull requests

| Skill | Status | What it does | Needs |
|---|---|---|---|
| [`dp-task`](skills/dp-task/SKILL.md) | Stable | Takes a ticket from start to review: assesses it, plans it, implements it in stacked branches, opens the PRs and gets CI green. After my OK, it marks them ready, updates the ticket and announces them. It learns the ticket tracker, package manager, plan format and naming rules from the repo. | `gh`; a connector for the ticket tracker (such as Notion or Linear) unless the tickets are GitHub issues; the Slack connector to announce. Uses [OpenSpec](https://github.com/Fission-AI/OpenSpec) and `gh stack` when the repo does. |
| [`dp-review-pr`](skills/dp-review-pr/SKILL.md) | Stable | Reviews one pull request in depth, in its own worktree, and backs every finding with command output. After my OK, it posts the review and marks the Slack review request. | `gh`; the Slack connector to mark the request |
| [`dp-outstanding-prs`](skills/dp-outstanding-prs/SKILL.md) | Stable | Lists every open PR, in any repo, that waits on me: to review, reply, fix or merge. | `gh`, `jq` |

### Websites

| Skill | Status | What it does | Needs |
|---|---|---|---|
| [`dp-website-check`](skills/dp-website-check/SKILL.md) | Stable | Checks a website against the [specification.website](https://specification.website) checklist, reports what fails with evidence, then fixes it in the site's code and checks again. | Node.js, `dig` |
| [`dp-site-video`](skills/dp-site-video/SKILL.md) | Experimental | Records a website's animations as a smooth 60 fps video to post on X: frame by frame, with a cursor that clicks, in a macOS browser window. A quick draft first; the final video after my OK. | Node.js, `ffmpeg` |

### Reading the web

| Skill | Status | What it does | Needs |
|---|---|---|---|
| [`dp-x-post`](skills/dp-x-post/SKILL.md) | Stable | Reads an X post I paste as plain text through [x.txt.mn](https://x.txt.mn/): author, date, likes, text and media links. It only reads; it never posts. | `curl` |

### Design

| Skill | Status | What it does | Needs |
|---|---|---|---|
| [`dp-logo`](skills/dp-logo/SKILL.md) | Experimental | Designs a minimal logo from [shapes.gallery](https://www.shapes.gallery/) shapes, compares three directions on one board, and exports every file a project needs: SVGs, favicons, app icons, an Open Graph image and a web manifest. | Node.js |
| [`dp-logo-hash`](skills/dp-logo-hash/SKILL.md) | Experimental | Makes a logo from a [hashvatar](https://www.hashvatar.com/), a background that is always the same for the same name, with a shapes.gallery shape on top. It exports the same files as `dp-logo`. | Node.js |

## What they have in common

- **Nothing leaves my computer without my OK.** No skill posts a review, sends a message, pushes, deploys or publishes until I confirm. The skill shows me what it will send first.
- **Every claim has evidence:** a command and its output, or a file and a line. A skill calls something a blocker only when it can show what breaks.
- **Each project sets its own rules.** The skills name no project. They read the repo's `AGENTS.md`, `CLAUDE.md` and lockfiles to learn its tools and rules, so one skill works across projects.
- **Plain English:** the answer first, then the details.

## Install

Clone the repo, then link each skill into Claude Code's skills folder. A link, rather than a copy, means a `git pull` updates every skill.

```bash
git clone https://github.com/diogopalhais/skills.git ~/projects/skills
mkdir -p ~/.claude/skills
for skill in ~/projects/skills/skills/*/; do
  ln -s "${skill%/}" ~/.claude/skills/
done
```

To install one skill only, link only its folder.

Skills with scripts install their own packages on first use (`npm ci` in their `scripts/` folder). `dp-site-video` also downloads Playwright's headless Chromium. Install the other tools in the tables yourself, such as `brew install ffmpeg jq`.

`dp-task` and `dp-review-pr` work best when the repo has an `AGENTS.md` or `CLAUDE.md` that names its ticket tracker, its Slack channel and its naming rules. Without one, they look at the repo itself and ask for what they cannot find. `dp-site-video` lays a page out 1728 px wide by default, as a full-screen window on my 16-inch MacBook Pro. Read a skill's `SKILL.md` before you use it, and change what does not fit you.

## Add a skill

1. Make a folder `skills/<name>/` with a `SKILL.md`. Its front matter needs a `name` and a `description`. The description says what the skill does and when to use it: Claude uses it to decide when to load the skill.
2. Put scripts in `skills/<name>/scripts/`, with exact versions in their `package.json`. Refer to them in `SKILL.md` as `${CLAUDE_SKILL_DIR}/scripts/...`, never with a full path.
3. Name no project, client or company in a skill. Read project details from the repo at run time.
4. Add the skill to a category table above, as Experimental until it has run on real work.
5. Link the folder into `~/.claude/skills/`.

## License

The skills and scripts in this repo are under the [MIT license](LICENSE). It does not cover the third-party material below.

## Third-party material

- **shapes.gallery** (`dp-logo`, `dp-logo-hash`): 72 SVG shapes by Monika Michalczyk. The site calls them free to copy but states no license. The scripts download them into a local cache and never commit them. Ask the author before you use a logo made from them commercially.
- **hashvatar** (`dp-logo-hash`): by Médhy Chabour, MIT license.
- **specification.website** (`dp-website-check`): the checklist by Joost de Valk. The skill reads it live on every run.
- **x.txt.mn** (`dp-x-post`): a public service that returns X posts as text. The skill calls it on every run.
