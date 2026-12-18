# Adding a skill

1. Make a folder `skills/<name>/` with a `SKILL.md`. Its front matter needs a `name`, equal to the folder's name, and a `description` that says what the skill does and when to use it. Claude uses the description to decide when to load the skill.
2. Under the title, add a **Needs:** line with the tools and connectors the skill uses.
3. Put scripts in `skills/<name>/scripts/`, with exact versions in their `package.json`. Refer to them in `SKILL.md` as `${CLAUDE_SKILL_DIR}/scripts/...`, never with a full path, and never reach into another skill's folder.
4. Name no project, client or company in a skill. Read project details from the repo at run time.
5. Add the skill to a section of the README, with the experimental badge until it has run on real work, and add its folder to that section's plugin in `.claude-plugin/marketplace.json`.
6. Run `node .github/scripts/check-repo.mjs`. CI runs it too, with the names to block.
