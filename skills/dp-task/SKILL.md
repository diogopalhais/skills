---
name: dp-task
description: Take a ticket from start to review. Assess it, plan it, implement it in stacked branches, verify every layer, open the PRs, get CI green, and after my OK mark them ready, update the ticket, and announce them. It learns the project's ticket tracker, tools and rules from the repo. Use when I ask to start, work on, continue, or ship a ticket, given its code (such as ABC-12) or its URL.
argument-hint: <ticket code | ticket URL> [notes]
---

# Work a ticket from start to review

**Needs:** `gh`; a connector for the ticket tracker (such as Notion or Linear), unless the tickets are GitHub issues; the Slack connector to announce. It uses [OpenSpec](https://github.com/Fission-AI/OpenSpec) and `gh stack` when the repo does.

Input: `$ARGUMENTS`. The first word is the ticket: a code such as `ABC-12`, or a link to the ticket. Any other words are notes from me; follow them.

## Rules

These rules come from earlier task sessions. Follow every one.

- **Work in the current project folder.** If the current folder is not a git repo, stop and ask which project folder to use.
- **Learn the project from the repo, not from memory.** Step 1 finds the ticket tracker, the chat channel, the tools and the naming rules. Use what it finds in every later step. Never carry a tool or rule over from another project.
- **Two stops for my OK:** after the assessment (step 3), and before anything is announced (step 9). Between them, work without stopping, unless a new design decision comes up. Then stop and ask, and give your recommendation first.
- **Prove every claim.** Before you say this work conflicts with or duplicates another PR or planned change, read both diffs. Matching file names prove nothing.
- **Do not lose my work.** If the working tree has uncommitted changes, stop and ask. Never run `git stash`. Never force-push, except through the project's stack tool on a stack I own, when the repo's rules allow it. Never merge.
- **Verify every layer.** After any change to a branch in a stack, rebase every branch above it, then run lint, typecheck and tests on every branch before you push any of them.
- **No AI attribution.** No `Co-Authored-By` trailer and no "Generated with Claude" line in commits, PR bodies, or messages.
- **Write in plain English:** the answer first, single verbs instead of phrasal verbs, no idioms. This applies to the plan, PR descriptions, ticket comments, and chat messages.

## Steps

### 1. Learn the project, then load the ticket

1. Read `AGENTS.md`, `CLAUDE.md` and `CONTRIBUTING.md` at the repo root, when they exist. Then look at the repo itself, and write down this project profile:

   | Item | Where to find it | When nothing names it |
   |---|---|---|
   | Ticket tracker (Notion database, Linear, Jira, GitHub Issues) | The repo's rules files | Use GitHub Issues if the ticket is a GitHub issue link. Otherwise ask me. |
   | Status names for "in progress" and "in review" | The tracker's status field | Use the closest status, and tell me which one. |
   | Chat channel for review requests | The repo's rules files | Ask me in step 9. |
   | Package manager | The lockfile: `pnpm-lock.yaml`, `package-lock.json`, `yarn.lock`, `bun.lock` | Use the commands the README gives. |
   | Lint, typecheck and test commands | `package.json` scripts, a `Makefile`, or the rules files | Say which checks the repo does not have. |
   | Plan format | An `openspec/` folder means OpenSpec | Write the plan as a task list in the first PR's body. |
   | Stack tool for stacked branches, such as `gh stack` | The rules files | Use plain branches, each one based on the branch below it. |
   | Release notes | A `.changeset/` folder means changesets | No release notes. |
   | Branch, commit and PR title rules | The rules files, then `git log` and recent PR titles | Follow the pattern of the last 20 commits and PRs. |

   Show me the profile in the assessment (step 3), so I can correct it.

2. Find the ticket in the tracker. When ticket titles start with a code, such as `ABC-12 - <title>`, match the code followed by its separator (for example `Name LIKE 'ABC-12 - %'`), so that `ABC-1` does not match `ABC-12`. If you find no match or more than one, ask me.
3. Read the full ticket and its comments. Note its status and assignee.

### 2. Check for earlier work on this ticket

The ticket may already be in progress from an earlier session. Look for:
- open or merged PRs with the code in the title: `gh pr list --state all --search "<code> in:title"`
- local and remote branches for it: `git branch -a`
- a plan for it: with OpenSpec, `openspec list`, then `openspec show <change>` and its `tasks.md` checkboxes; otherwise the task list in an existing PR body

If earlier work exists, say what is done, then continue from the first step that is not finished. Do not redo finished steps.

### 3. Assess, then stop for my OK

1. Run `git fetch origin` and `gh pr list` (open PRs). With OpenSpec, also run `openspec list` (changes in progress).
2. Read the code the ticket touches. For each open PR or planned change that touches the same area, read its diff or its tasks before you decide whether it is related.
3. Show me the assessment:
   - **Recommendation first:** the approach in one or two sentences.
   - **Requirements:** each requirement from the ticket, numbered (R1, R2, …), and how the approach meets it. Say plainly if the approach does not fully meet one.
   - **Current behavior:** what the code does today, with `file:line` references.
   - **Related work:** open PRs and planned changes that overlap, with the evidence. Say "none found" when that is true.
   - **Options**, only when there is a real choice: each one with its cost, with the recommended one first.
   - **Stack plan:** the branches, one per layer, in order (for example contracts, then backend, then client, then UI). Use one branch when the work is small.
   - **Project profile:** the table from step 1, in short.
   - **Questions:** decisions only I can make.
4. Wait for my answer.

After my OK, set the ticket's status to its "in progress" status and assign it to me, if it is not already.

### 4. Write the plan

Skip this step only for a small fix (one package, no behavior change across packages), and say why you skipped it.

**With OpenSpec:**
1. Follow the repo's OpenSpec workflow: `openspec instructions` lists the artifacts and their rules.
2. Write the change under `openspec/changes/<change-name>/`: proposal, design (when there are choices), spec deltas, and `tasks.md`. Map every ticket requirement to at least one task, and group the tasks by stack layer.
3. Run `openspec validate <change-name> --strict` and fix every error.
4. Commit it with an `openspec:` commit on the first branch of the stack.

**Without OpenSpec:** write the tasks as a checklist, grouped by stack layer, with every ticket requirement mapped to at least one task. It goes into the first PR's body in step 7. Do not add a planning tool the repo does not use.

### 5. Implement

1. Create the branches from the latest default branch, with the repo's branch naming rule. Use the stack tool for more than one branch.
2. Work through the tasks in order. Tick each task when it is done and tested. Commit in small commits that follow the repo's commit style.
3. When the repo uses changesets and a published package changes, add a changeset.
4. When you change user-facing text, search the end-to-end tests for that text first, because those tests often find elements by exact text.
5. If a task needs a decision the assessment did not cover, stop and ask.

### 6. Verify every layer

For each branch in the stack, from the bottom up, run the repo's own commands from the project profile:
- lint
- typecheck and tests for each package the branch touches
- the end-to-end tests when the branch changes a user flow they cover, with a timeout

Show a table: branch, check, pass or fail. Fix failures on the branch that caused them, rebase the branches above it, and run the table again. Push only when every cell passes.

### 7. Open draft PRs

1. Push and open one draft PR per branch (the stack tool, or `gh pr create --draft` for one branch). Each PR targets the branch below it.
2. Title: the repo's PR title rule. Without one, use Conventional Commits with a scope and the ticket code, for example `feat(api): add session expiry (ABC-12)`.
3. Body, in this order:
   - What the PR does and why, in two or three sentences, with a link to the ticket.
   - What changed, as a short list.
   - How it was tested: the commands and their results.
   - What is not covered yet, if anything.
   - **DevOps requests**, when the change needs new secrets, environment values, or infrastructure. Write them in the PR body, not in chat drafts.
   - The task checklist, without OpenSpec (first PR only).
   - The position in the stack, for stacked PRs.

### 8. Get CI green

1. Watch the checks with a timeout: `gh pr checks <n> --watch`.
2. When a check fails, read the log (`gh run view <run-id> --log-failed`). Find the cause, fix it on the branch that caused it, run step 6 again on every layer, and push.
3. Check that each PR still merges cleanly into its base (`gh pr view <n> --json mergeable,mergeStateStatus`). Fix conflicts before you report the PRs as ready.
4. If the same check fails three times for the same reason, stop and ask me.

### 9. Prepare the handoff, then stop for my OK

Show me:
- **Answer line:** for example "3 PRs are green and ready for review."
- **PR table:** number (linked), title, CI, mergeable.
- **Ticket:** the status change to its "in review" status, and a comment that lists the PRs.
- **Reviewers:** whom to request. Propose the people who reviewed this area recently.
- **Chat draft** for the project's channel. Match my earlier posts: mention the reviewers (in Slack, with `<@USER_ID>`), ask the question first, then give one line per PR on what it does and why. For one PR: "<@USER_ID> could you review <link|#N>? <what and why>." For a stack, use one bullet per PR, from the bottom up, and say that they merge in that order. Read my last few posts in that channel to match the tone. If the project has no channel, say so and skip the draft.

Wait for my OK. I may edit any part.

### 10. Hand off

After my OK:
1. Mark the PRs ready (`gh pr ready <n>`) and request the reviewers (`gh pr edit <n> --add-reviewer <login>`).
2. Set the ticket's status to "in review" and add the comment that lists the PRs.
3. Post the chat message. If a skill for formatting messages for that chat tool is installed, load it first.
4. Report: the PRs with links, the ticket update, the chat message link, and anything left open, such as DevOps requests or follow-up tickets.
