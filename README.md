# Skills

<a href="https://github.com/diogopalhais/skills/actions/workflows/check.yml"><img alt="CI status" src="https://shieldcn.dev/github/ci/diogopalhais/skills.svg?workflow=check.yml&variant=secondary&mode=dark"></a> <a href="LICENSE"><img alt="license" src="https://shieldcn.dev/github/license/diogopalhais/skills.svg?variant=secondary&mode=dark"></a> <a href="https://github.com/diogopalhais/skills/commits/main"><img alt="last commit" src="https://shieldcn.dev/github/last-commit/diogopalhais/skills.svg?variant=secondary&mode=dark"></a> <a href="#install"><img alt="Claude Code plugin" src="https://shieldcn.dev/badge/Claude%20Code-plugin.svg?variant=branded&brand=claude&mode=dark"></a>

[Claude Code](https://docs.claude.com/en/docs/claude-code/skills) skills for tasks I do often, with the rules for how I want them done. They ask before they post or send anything, and they back each claim with evidence.

<img alt="stable" src="https://shieldcn.dev/badge/stable.svg?size=xs&logo=ri:RiCircleFill&logoColor=2ea44f&variant=secondary&mode=dark"> used on real work · <img alt="experimental" src="https://shieldcn.dev/badge/experimental.svg?size=xs&logo=ri:RiCircleFill&logoColor=d4a72c&variant=secondary&mode=dark"> works, but still changes

### Day-to-day dev work

- [**dp-task**](skills/dp-task/SKILL.md) <img alt="stable" src="https://shieldcn.dev/badge/stable.svg?size=xs&logo=ri:RiCircleFill&logoColor=2ea44f&variant=secondary&mode=dark"> Takes a ticket from plan to green PRs, and stops for your OK before anything is announced.
- [**dp-review-pr**](skills/dp-review-pr/SKILL.md) <img alt="stable" src="https://shieldcn.dev/badge/stable.svg?size=xs&logo=ri:RiCircleFill&logoColor=2ea44f&variant=secondary&mode=dark"> Reviews a pull request, and proves each finding with command output.
- [**dp-outstanding-prs**](skills/dp-outstanding-prs/SKILL.md) <img alt="stable" src="https://shieldcn.dev/badge/stable.svg?size=xs&logo=ri:RiCircleFill&logoColor=2ea44f&variant=secondary&mode=dark"> Lists the open PRs, in any repo, that wait on you.
- [**dp-taste**](skills/dp-taste/SKILL.md) <img alt="experimental" src="https://shieldcn.dev/badge/experimental.svg?size=xs&logo=ri:RiCircleFill&logoColor=d4a72c&variant=secondary&mode=dark"> Rules for how interfaces look, move and behave, applied while building and checked in reviews. You add rules over time.
- [**dp-readme**](skills/dp-readme/SKILL.md) <img alt="experimental" src="https://shieldcn.dev/badge/experimental.svg?size=xs&logo=ri:RiCircleFill&logoColor=d4a72c&variant=secondary&mode=dark"> Writes a project README that is short and correct, with shieldcn badges, and checks it as GitHub shows it.
- [**dp-whimsy**](skills/dp-whimsy/SKILL.md) <img alt="experimental" src="https://shieldcn.dev/badge/experimental.svg?size=xs&logo=ri:RiCircleFill&logoColor=d4a72c&variant=secondary&mode=dark"> Proposes small moments of delight for a product, such as empty states, a 404 or a success line, and builds only the ones you pick.

### Small tools for the agent

- [**dp-x-post**](skills/dp-x-post/SKILL.md) <img alt="stable" src="https://shieldcn.dev/badge/stable.svg?size=xs&logo=ri:RiCircleFill&logoColor=2ea44f&variant=secondary&mode=dark"> Reads an X post from a pasted link as plain text.

### Branding and media

- [**dp-site-video**](skills/dp-site-video/SKILL.md) <img alt="experimental" src="https://shieldcn.dev/badge/experimental.svg?size=xs&logo=ri:RiCircleFill&logoColor=d4a72c&variant=secondary&mode=dark"> Records a website's animations as a smooth 60 fps video.
- [**dp-logo**](skills/dp-logo/SKILL.md) <img alt="experimental" src="https://shieldcn.dev/badge/experimental.svg?size=xs&logo=ri:RiCircleFill&logoColor=d4a72c&variant=secondary&mode=dark"> Designs a logo from shapes, a hashvatar, flat blocks on a grid like a Japanese character, or a soft matte 3D icon, and exports every icon a project needs.
- [**dp-name**](skills/dp-name/SKILL.md) <img alt="experimental" src="https://shieldcn.dev/badge/experimental.svg?size=xs&logo=ri:RiCircleFill&logoColor=d4a72c&variant=secondary&mode=dark"> Brainstorms oblique, whimsical names for a project or dev tool, tests each one, and checks registries and domains for your favourites.

### Website and app audits

- [**dp-website-check**](skills/dp-website-check/SKILL.md) <img alt="stable" src="https://shieldcn.dev/badge/stable.svg?size=xs&logo=ri:RiCircleFill&logoColor=2ea44f&variant=secondary&mode=dark"> Checks a site against a full checklist, then fixes what fails.

## Install

Each section above is a plugin: `dp-dev`, `dp-tools`, `dp-media` and `dp-audit`.

```text
/plugin marketplace add diogopalhais/skills
/plugin install dp-dev@dp-skills
```

Or clone the repo and link the skills, to change them:

```bash
git clone https://github.com/diogopalhais/skills.git ~/projects/skills
for skill in ~/projects/skills/skills/*/; do ln -s "${skill%/}" ~/.claude/skills/; done
```

Some skills need `gh`, `jq`, Node.js or `ffmpeg`. Each skill's page says which, and what else to know.

## More

- **Checks:** every push runs [CI](.github/workflows/check.yml): skill format, plugin manifest, shellcheck, npm audit and a secret scan.
- **Security:** report problems privately, as [SECURITY.md](SECURITY.md) explains.
- **Adding a skill:** see [CONTRIBUTING.md](CONTRIBUTING.md).
- **License:** [MIT](LICENSE), for the skills and scripts. It does not cover the third-party material below.
- **Third-party material:**
  - [shapes.gallery](https://www.shapes.gallery/) shapes by Monika Michalczyk (`dp-logo`). No license is stated, so they stay in a local cache. Ask the author before commercial use.
  - [hashvatar](https://www.hashvatar.com/) by Médhy Chabour (`dp-logo`), MIT license.
  - [Nippon Colors](https://nipponcolors.com/) (`dp-logo`): the names and values of a few traditional Japanese colours.
  - The [specification.website](https://specification.website) checklist by Joost de Valk (`dp-website-check`).
  - [x.txt.mn](https://x.txt.mn/), a public service that returns X posts as text (`dp-x-post`).
  - [Short lessons in UI taste](https://www.ashishgogula.in/taste) by Ashish Gogula (`dp-taste`). The rules restate its lessons in my own words and credit each one by number.
