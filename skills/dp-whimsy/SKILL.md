---
name: dp-whimsy
description: Add small moments of delight to an existing product, such as microcopy, empty states, 404 pages, success messages and small motion or interaction ideas, that make people smile without trying too hard and stay on-brand. Proposes a numbered list first, and builds only the items I pick. Use when I ask to add whimsy, charm, personality or character, to make a product more fun, playful or delightful, to make people smile, to liven up empty states or the 404, or say a product feels sterile, corporate, boring or lifeless. Not for removing AI tells from copy or for writing new marketing copy.
argument-hint: [path, URL or surface] [subtle | playful | bold]
---

# Whimsy

**Needs:** nothing for the proposals. A browser for screenshots when the product runs locally.

## What this is for

The goal is a product that feels made by a person, in a few chosen places. Someone sees a 404, an empty list or a finished task, notices a small human touch, smiles, and continues with their work. That small reaction is the whole result.

Whimsy done badly is worse than none. A forced pun, an emoji on every button, or a spinner that says "Hang tight, magic is happening!" tells people the brand tries too hard, and that is the opposite of charm. So most of this work is restraint: decide which surfaces to leave alone, and propose five good moments instead of forty average ones.

Input: `$ARGUMENTS`. A path, URL or surface narrows the work to it. A level (`subtle`, `playful` or `bold`) skips the level sample in step 2.

## The order of work

1. Learn the voice and the stakes.
2. Set the level, with a short sample, unless I gave one.
3. Find the surfaces.
4. Write the numbered list.
5. Wait for my picks.
6. Build only the picked items.
7. Check them.

Change no file before step 5. Whimsy is a matter of taste, and it is my brand: a line you like may be wrong for it, and I decide before it ships.

## 1. Learn the voice and the stakes

### The voice

Look in this order:

1. A brand or voice document: search for `**/brand.md`, `.seo/brand.md`, `**/STYLE.md`, `**/voice*.md`, `.agents/product-marketing-context.md`, or a "Voice" or "Tone" section in `CLAUDE.md`, `AGENTS.md` or `README.md`. If one exists, follow it. Note any words it forbids and any tone it sets.
2. The existing copy. Read the real strings people see: buttons, headings, empty states, errors, toasts, emails. The product already has a voice. New lines must sound like the same writer in a good mood, not like a different writer.
3. For a URL or pasted copy instead of a repo, read what you were given the same way.

Run `gh pr list` in a repo, and note any open PR that changes the same copy or components.

### The stakes

A brand can carry only so much whimsy. The most common failure is the energy of a children's app on a finance dashboard. Place the product in one of three groups:

- **High:** consumer apps, products led by one founder or a small team, creative tools, games, anything made for fun. Whimsy can be part of the product's character.
- **Medium:** most SaaS, productivity tools, and business tools with a human side. Whimsy goes in the quiet places: empty states, the 404, an occasional success moment. The main workflow stays calm.
- **Low:** healthcare, finance, security, legal, and anything about money, grief, health or compliance. Whimsy goes only in the safest places, such as the 404 or one empty state, and stays very dry. When unsure, propose less.

### The levels

- **Subtle:** dry warmth and a light touch. Nothing announces itself as a joke. This is the default, and the right level for almost every medium or low product.
- **Playful:** clearly having fun, with some wordplay and some character. For high products, or when I ask for more.
- **Bold:** mascots, easter eggs, motion with personality. Only when the brand already has this character and I want it. Bold does not only make the words louder. It adds new kinds of idea that the other levels never propose: a mascot moment, a hidden easter egg, an animated detail.

Choose a recommended level from the stakes. Do not apply it yet: confirm it in step 2.

## 2. Set the level

Skip this step if I named a level.

Otherwise, choose one surface that shows the range well. An empty state or the 404 usually works best, because the stakes are low and everyone understands it. Write it three times, once per level, and keep it short:

```text
Sample: the empty project list (now: "No projects found.")

Subtle:  "No projects yet. Start one and it shows up here."
Playful: "No projects yet. This list is very tidy, and a little lonely."
Bold:    A small drawing of an empty desk; on hover a lamp switches on.
         "Nothing on the desk yet. Start a project."

Recommended: subtle. This is a team tool used all day, and the empty list is
seen often in the first week.
```

Then ask which level I want, and stop. This is one short exchange, not a deliverable.

## 3. Find the surfaces

Read the code or the pages; do not guess what a screen says. In a repo, search for the usual strings and components, for example:

```bash
rg -n -i "no .* (yet|found)|nothing (here|to)|empty|not found|404|success|saved|done|loading|placeholder=|toast\(" --glob '!**/node_modules/**'
```

Then sort each surface into one of three groups.

**Good places:** the stakes are low and the person has a moment to notice.

- Empty states, especially the first one a new person sees.
- The 404 page.
- The end of a finished task: the first project, an empty inbox, the 100th item.
- First-run moments in onboarding.
- Loading text for waits of more than about two seconds, if it names what is loading.
- Input placeholders and tooltips on secondary controls.
- The footer, the about page, the changelog, release notes.
- A message in the browser console for developers.
- For bold only: a keyboard easter egg, a changed tab title when the tab is in the background, a mascot.

**Careful places:** the meaning comes first, and the line stays dry and short.

- Errors where the person did nothing wrong and lost nothing: offline, rate limits, a slow server.
- The 500 page. It is not the 404: something broke, so say so plainly first.

**Leave alone:** propose nothing here, even at bold.

- Money, payments, invoices, refunds.
- Deleting things, data loss, and errors where the person lost work.
- Security: passwords, two-factor codes, permissions, account locks, security emails.
- Legal, privacy, consent and compliance text.
- Health, grief, and account suspension or cancellation.
- Form labels, primary buttons and navigation. People must know what they do at a glance.
- Text for screen readers: alt text, `aria-label`, live-region messages. People who use a screen reader need the meaning, not the joke.
- Anything a person sees many times a day, such as a "Saved" toast in an editor. A joke is tiring by the third time.

## 4. Write the ideas

Each idea must pass all of these:

- **Meaning first.** The plain message stays clear in the first few words. The whimsy comes after it, and never replaces it. A 404 still says that the page does not exist and gives a way back.
- **Specific to this product.** Use the product's own nouns and situations. A line that would fit any app is filler.
- **Short.** One small turn of phrase, not a paragraph.
- **At the right moment.** After the person finishes something or reaches a dead end, not in the middle of a task.
- **Rare.** At most one whimsical moment per screen. When every place has one, none stands out.
- **Fine on the 20th view.** If a line wears out, show it only the first time, rotate a small set, or move it to a place people rarely see.
- **Works in other languages.** If the product is translated, prefer humour from the situation over wordplay, which does not translate.
- **Kind.** No sarcasm at the person. No jokes about groups of people, bodies, age or mental health, and no violent words ("crazy", "insane", "kill").

Avoid these, because they read as forced:

- "Oops!", "Whoops", "Uh oh", "Yay", "Woohoo".
- Several exclamation marks, or an emoji as the joke.
- "Magic", "ninja", "rockstar", "wizard", "awesome sauce".
- Pop culture, memes and current events. They date fast and many people miss them.
- Self-mocking jokes about bugs, such as "our hamsters fell off the wheel", when the person is blocked.

For motion and interaction ideas:

- Small, short, and once. It never blocks input or delays the task.
- It respects `prefers-reduced-motion`: the same moment works with no motion.
- Sound is off unless the product already uses sound.
- An easter egg is hidden, harmless and found only by someone who looks for it. It never touches data, and it is easy to remove.
- No new dependency for one effect. A confetti library for one moment is too much; propose CSS or a few lines of code, or say the cost.

Some pairs to calibrate against:

| Surface | Forced | Better |
| --- | --- | --- |
| Loading | "Hang tight, magic is happening! ✨" | "Loading your 1,204 photos…" |
| Editor save toast | "Woohoo! 🎉 Saved!" | "Saved." Leave it alone. |
| Server error | "Oopsie! Our hamsters fell off the wheel." | "We can't reach the server. Your changes are kept on this device and sync when it's back." |
| 404 | "Uh oh, you broke the internet!" | "This page doesn't exist. Maybe it moved, or the link has a typo." Then, at playful: "We checked behind the sofa too." |
| First project created | "You're a rockstar! 🚀" | "Your first project. Good start." |

## 5. The numbered list

Show the list in the chat, at the chosen level. Use this format for each item:

```markdown
### 1. First empty state on the dashboard · copy · subtle
Where: `src/features/projects/EmptyState.tsx:18`
Now: "No projects found."
Proposed: "No projects yet. Start one and it shows up here."
Why: the first screen every new person sees; the current line reads like a search with no results.
Cost: one string.
```

- **Types:** copy, motion, interaction, illustration, easter egg.
- **Cost:** one string, a small component change, a new asset, or a new dependency.
- **Order:** best value first. Mark the two or three you would build if I pick only a few.
- **Length:** 5 to 12 items. Fewer is fine for a low-stakes product, and is often better.

After the list, add **Left alone on purpose**: a short list of surfaces you chose not to touch, each with one reason. It shows the restraint, and I can ask for one anyway.

End with one line: reply with the numbers to build, for example "1, 3 and 4". Then stop.

## 6. Build the picked items

- Build only the items I picked, as written in the list. If something has to change while you build, tell me what and why.
- This is interface work, so load `dp-taste` and follow its rules. For motion, use the values in its motion rules.
- Put strings where the project keeps them. If the product has translation files, add the new line to the source language. Do not translate jokes word for word: in other languages, add the plain meaning and tell me which languages still need a writer.
- Decorative drawings get `alt=""` or `aria-hidden="true"`. Accessible names and live-region text stay plain.
- Rotating lines pick one per session or per day, not per render, so the text does not flicker or shift the layout, and tests stay stable.
- Update tests and snapshots that check the old strings.

## 7. Check

1. Run the project's typecheck, lint and tests.
2. If a dev server runs, look at each changed surface in a browser: at desktop width, at 320px, and in dark mode if the product has one. For motion, check it also with reduced motion on.
3. Read each new line once more as a person who is in a hurry or annoyed. If it does not work for that person, remove it or make it plainer.
4. Report what changed, with `file:line` and screenshot paths, and say what you could not check.
