---
name: dp-name
description: Brainstorm names for a project, product, website, CLI, library or dev tool. The names are whimsical and oblique, not literal descriptions of what the thing does, the way Apple has nothing to do with computers and Bun has nothing to do with JavaScript. Uses lenses such as mascots, themed worlds, hidden puns, dev folklore and memes, foreign words and coined words, tests each name (say it, type it, search it, age it), and checks npm, PyPI, crates, Homebrew, GitHub and domains for the shortlist. Use whenever I ask to name or rename something, want name ideas, a brand name, a package or binary name, a repo name or a domain idea, or say a name feels boring, generic or too on-the-nose.
argument-hint: "[what it is, in a sentence] [calm | playful | weird]"
---

# Naming

**Needs:** nothing for the ideas. `curl`, plus `whois` or `dig`, for the availability check.

Input: `$ARGUMENTS`, a description of the thing to name, and an optional level of weirdness.

## What a good name does

A good name is not a description. A description tells you what the product does today. A name gives the product something to grow into, something people remember, and a small story they can retell. Apple does not say "computer". Slack does not say "chat". Bun does not say "JavaScript runtime". Each one is short, easy to say, and opens a door to a feeling or a story, and the product fills in the meaning over time.

So the job is to find names that sit **one or two steps away** from the function: close enough that the link clicks once someone hears the story, far enough that the name still fits when the product changes. A name zero steps away ("FastDeploy", "JSONValidator") is a label, and it ages with the technology. A name five steps away is random, and nobody remembers why it was chosen.

Whimsy is welcome, but it must be the kind that survives a second look. A wink that people enjoy explaining (Selenium is the cure for Mercury poisoning) is good. A joke that needs the meme of this month is not.

Read `references/gallery.md` before you generate. It lists real names grouped by lens, with the story behind each one, and the anti-patterns to avoid. Use it to calibrate the level, never as a source of names to copy.

## The order of work

1. Get the brief.
2. Map the angles.
3. Generate wide, without showing me.
4. Cut with the tests.
5. Show the shortlist and wait for my reaction.
6. Go deeper on what I liked.
7. Check availability for my favourites.

## 1. Get the brief

You need five things. Take them from my message, the repo (README, package.json, the code) or the conversation. Ask only for what is missing, in one short message, and skip any question whose answer you can infer.

- **What it is**, in one sentence.
- **The feeling** it should give: calm, fast, sharp, cozy, playful, serious, strange. If I gave a level (`calm`, `playful` or `weird`), use it as the weirdness setting.
- **Where the name lives**: a CLI binary that people type all day, an npm or PyPI package, a company, a website, an internal project. This sets the length and spelling limits.
- **The secret**: one true, odd, specific detail. Who made it, why, where, what it replaced, an inside joke, a pet, a habit. The best names often come from a detail like this (Hadoop was a child's toy elephant, Bun was a friend's bunny). Ask for it directly, because people rarely offer it.
- **Limits**: words, languages or themes to avoid, names already rejected, a sibling product whose style it should match.

## 2. Map the angles

Before any names, write a short private list of 10 to 15 associations that are **not** the function. Pull from:

- The feeling the user has when it works (relief, speed, quiet, control).
- The moment of use (the morning, the deploy, the 2 a.m. incident).
- What the mechanism resembles in the physical world (a sieve, a courier, a loom, a tide).
- What it replaces or removes (the pain, the chore, the old tool).
- The opposite of what it is, for irony.
- The audience's culture: dev folklore, games, science, kitchens, sports, nature.
- The secret from the brief.

This map is what keeps the names oblique. If an association is a synonym of the function, it does not belong here.

## 3. Generate wide

Generate 60 to 100 raw names across at least seven of the lenses below. Do not show this raw list. Its purpose is to get past the first, obvious ideas, which are the ones every other team also had.

| Lens | Idea | Examples |
|---|---|---|
| **Feeling, not function** | Name the state the user ends up in. | Linear, Slack, Notion, Tailwind |
| **Mascot or creature** | An animal or character that gives the brand a face and a logo. | Bun, Deno, PostHog, Hadoop, Docker's whale |
| **Themed world** | A name that brings a whole vocabulary for commands, features and docs. | Homebrew (formula, cask, tap, cellar), Charm (Bubble Tea, Lip Gloss, Glamour) |
| **Category in disguise** | The category is hidden inside a pun or a blend. | Ghostty (ghost + tty), Lodash (the `_`), Heroku (hero + haiku), Deno (node, reversed) |
| **Culture wink** | A reference from literature, myth, science or comedy that rewards the curious. | Python, Kafka, Cassandra, Selenium, Babel, Jenkins |
| **Foreign word** | A word for the quality, in another language. | Vite (French, "quick"), Hono (Japanese, "flame"), Kubernetes (Greek, "helmsman") |
| **Odd, specific object** | A plain thing that has no business being a tech brand. | Apple, Stripe, Caddy, Raft, Fig |
| **Dev folklore and memes** | Evergreen jokes every developer knows. | rubber duck, yak shaving, bikeshed, 418 I'm a teapot, "it's always DNS" |
| **Coined word** | An invented word that is easy to say and empty enough to own. | Vercel, Zapier, Figma |
| **Irony** | The opposite of what it is. | lazygit, Discord, a sloth for a fast tool |
| **Sound and verb** | A short sound or action word that feels like the product. | Zap, Hum, Warp, Zed |
| **Tiny CLI** | Two to four letters that are fast to type. | uv, bun, zed, fzf |

For each themed-world candidate, invent three sub-names (a command, a feature, a plan tier) to test that the world has room. If you cannot find three, the world is too small.

Memes: use dev folklore that has lasted ten years or more. Slang of the current year ("cooked", "skill issue", "vibe") dates within a year or two. If a name leans on a meme, it must still work for someone who has never seen that meme.

## 4. Cut with the tests

Drop every name that fails one of these tests. Keep notes on the near-misses, because a small change can save them.

1. **Say it.** One way to pronounce it. Read it aloud once, and it should not need a second try.
2. **Hear it.** Someone who hears it in a call can type it without asking how to spell it. Amazon was nearly "Cadabra", until a lawyer heard "cadaver".
3. **Type it.** For a CLI: short (two to six letters is best), lowercase, no hyphens, no keys that need Shift, and no awkward runs on one finger. Check it does not collide with a common Unix command (`test`, `make`, `find`) or a binary that is already popular.
4. **Search it.** A plain English word drowns in search results unless the space is distinctive. Go had to become "golang" for search. A coined or unusual word is easier.
5. **Age it.** It still fits in ten years, and still fits if the product moves to an adjacent use. It contains no tech of the moment (`.js`, `AI`, `GPT`, `agent`, `copilot`, `crypto`, `cloud`), no version numbers and no partner platform names. Slack started inside a game studio, ZEIT renamed to Vercel, and 6to5 became Babel the moment it did more than translate ES6 to ES5.
6. **Translate it.** No bad meaning in Portuguese, Spanish, French, German, Italian, Japanese or Mandarin, as far as you know. Say when you are unsure.
7. **Stand alone.** It is not a famous brand, a well-known tool in the same space, or a word that a big company defends as a trademark. Firefox was named Phoenix, then Firebird, before it found a name that did not clash.
8. **Not on the tired list.** See the anti-patterns in `references/gallery.md` (Nexus, Nova, Flux, Forge, Spark, Pulse, Bolt, Atlas, Zeus, anything ending in `-ify` or `-ly`, dropped vowels).

## 5. Show the shortlist

Show 12 to 15 names from at least five lenses, then stop and wait for my reaction. Use this format:

```
**Top 3**
1. **Name**: why it is the strongest, in one line.
2. ...
3. ...

| Name | Lens | The story (why it fits, without being literal) | Looks like | Risk |
|---|---|---|---|---|
| Kiln | Odd object | Raw clay goes in, something hard and finished comes out. | `kiln build` | kiln.dev is likely taken |
| ... | | | | |

**Wildcards**: two or three names that break the brief on purpose, each with one line on why.
```

Rules for the shortlist:

- The story is one sentence that someone could repeat at a meetup. If the story needs two sentences, the link is too far.
- The "Looks like" column shows the name where it will live: `$ name init` for a CLI, `npm i name` for a package, `name.dev` for a site, or a sentence in a tweet for a company.
- Put the most literal names last, or omit them. I asked for oblique.
- Do not check availability yet. Checking 15 names is slow, and the list will change after my reaction.

## 6. Go deeper

When I react ("more like Kiln", "less cute", "I like the theatre world"), do not reshuffle the whole list. Take the lens and angle behind the names I liked and generate 10 to 15 new names close to them: variations, neighbours in the same world, the same idea in another language, a shorter form. Say which name each new batch grows from.

Two or three rounds are normal. If I reject a whole round, ask one question about what felt wrong before you generate again.

## 7. Check availability

When I have 3 to 8 favourites, check them with the script:

```bash
${CLAUDE_SKILL_DIR}/scripts/check-names.sh name1 name2 name3
```

It checks npm, PyPI, crates.io, Homebrew, a GitHub user or org, a local binary with the same name, and the domains `.com`, `.dev`, `.sh`, `.so`, `.app` and `.io`. Pass `--tlds com,dev,run` to change the domains. Domain results come from DNS and `whois`, so "free" means "probably free". Say so, and tell me to confirm at a registrar before I rely on it.

Then also search the web for "<name> developer tool" and "<name> app" to find products with the same name that the registries do not show.

Report one line per name: what is free, what is taken, and a fallback for each taken item. Good fallbacks keep the name and change the wrapper:

- Domain: a different TLD (`.dev`, `.sh`, `.run`, `.build`, `.tools`), or a prefix or suffix (`get`, `use`, `try`, `hq`).
- npm: a scope (`@name/cli`).
- GitHub: `name-dev`, `namehq`, `name-sh`.
- A binary that collides: a two or three letter alias.

Never treat a taken `.com` as fatal for a dev tool. Bun, Deno, Vite and Zed all live without the bare `.com` or on another TLD.
