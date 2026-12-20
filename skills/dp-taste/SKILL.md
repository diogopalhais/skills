---
name: dp-taste
description: My rules for how interfaces look, move and behave (layout, type, colour, motion, interaction, forms), with exact values, to apply while building and to check in reviews. Use every time you build, change, style, animate or review the interface of a website, web app or app, even for one component or a CSS change. Also use when I ask to add, change or remove a taste or design rule, or paste a source of rules to add.
argument-hint: [review <path or url> | add <rule or source>]
---

# Taste

**Needs:** nothing to apply the rules. For reviews of a running app, a browser for screenshots when one is available.

The files in `rules/` say how I want interfaces built. Use them in three ways: apply them while you build, check them in reviews, and add to them when I ask. Without them, an interface ends up with library defaults: equal spacing, centre-aligned icons, opacity hovers and slow ease-in motion.

Input: `$ARGUMENTS`. `review <path or url>` reviews that code or page. `add <rule or source>` adds rules. With no input, apply the rules to the UI work in progress.

## Which rule wins

1. A decision I make in the conversation.
2. The project's design system: its tokens, its components and the rules in its AGENTS.md or CLAUDE.md. When it conflicts with a rule here, follow the project and mention the conflict once.
3. The rules here.
4. Library and browser defaults.

The values are starting points for interface text of 13 to 16px. Scale them with the design and keep the ratios.

## Rule files

Read the files that match the work. A change to a button needs `layout.md` and `interaction.md`, not all six files. A review or a new screen needs all of them.

- [rules/layout.md](rules/layout.md): spacing, radii, alignment, hit areas, layout shift, phone edges
- [rules/typography.md](rules/typography.md): tracking, line height and length, wrapping, numbers, punctuation
- [rules/colour.md](rules/colour.md): greys, accents, contrast, shadows, dark mode, defaults to replace
- [rules/motion.md](rules/motion.md): durations, easing, springs, entrances and exits, reduced motion
- [rules/interaction.md](rules/interaction.md): hover, press, focus, keyboard, drag, sound
- [rules/forms-and-states.md](rules/forms-and-states.md): labels, errors, submitting, loading, empty states, undo

## Building

- Read the matching rule files before you write UI code, and apply the rules without listing them.
- Mention a rule only when it explains a choice that looks odd, such as a 3px optical offset or a missing animation.
- Before you report the work done, look at it in a browser if a dev server runs: at desktop width, at 320px, and in dark mode if the product has one.
- Before you report motion done, watch it at 25% speed in the DevTools Animations panel.

## Reviewing

- Give the verdict first: how many findings at each level.
- For each finding, give the rule's name and file, where the problem is (`file:line` or a screenshot), what is wrong and the fix.
- Report only what you can show in the code or on screen. Do not list rules that pass, and do not report a rule that the project's design system overrides.
- Use two levels:
  - **fix:** it fails people, such as contrast, hit areas, keyboard use, labels, colour alone, layout shift or reduced motion.
  - **polish:** everything else.

## Adding, changing or removing a rule

Do this when I say "add a rule" or "new taste rule", or when I paste a source to learn from. Also offer it, without writing anything, when I correct an interface choice in a way that would apply to other work.

1. **Read the source.** If it is a URL, read the page. Write each rule in your own words, in plain English. Do not copy the source's text.
2. **Look for the same rule.** Search the rule files for its key words (`grep -ri`). If a rule already covers it, add the new value, exception or source to that rule instead of writing a second one. If it conflicts with a rule, show me both and ask which one stays.
3. **Place it.** Put it in the matching file, next to related rules, in the format below.
4. **Ask when there are many.** For more than three rules from one source, show me the list first. Write a single rule that I dictated without asking.
5. **Credit it.** Add a new source to the sources list below.
6. **Commit it.** Commit to the repo this skill is linked from (`git -C "${CLAUDE_SKILL_DIR}" ...`), on main, with a message that names the rule. Do not push unless I ask.

To change or remove a rule, edit it in place and commit the same way.

## Rule format

```markdown
### Rule name
The rule in one or two sentences, with the values and the code that applies it.

Except: when it does not apply, and what to do then. (Only when there is a real exception.)

Source: AG 14, own
```

## Sources

- **AG n:** lesson n of Ashish Gogula's "Short lessons in UI taste", https://www.ashishgogula.in/taste. Each lesson has an interactive demo that compares two versions.
- **own:** added from practice and accepted by me. An "Except" line marked "own" next to an AG source is an exception I added to that lesson.
- **EK:** Emil Kowalski, from "Why your UI feels cheap" (Icons on Craft).
