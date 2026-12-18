---
name: dp-logo
description: Design a minimal logo for a project and export every file it needs, such as SVG masters, favicons, app and PWA icons, Open Graph image, social avatar, and web manifest. Two styles. Shapes compares three directions built from shapes.gallery shapes on one board. Hashvatar makes one logo from a deterministic hashvatar background (the same string always gives the same background) with a shape on top. Use when I ask for a logo, a mark, an app icon, or a favicon set for a project, or for a hash, hashvatar, generated, or deterministic logo or avatar.
argument-hint: "[project notes, or a string to hash]"
---

# Project logo

**Needs:** Node.js.

Input: `$ARGUMENTS`, notes about the project or a string to hash. Work in the current project folder.

## Choose the style first

| Style | What you get | Use it when |
|---|---|---|
| **Shapes** (the default) | Three directions built from shapes.gallery shapes, compared on one board. I choose one, we refine it, then it is exported. | I ask for a logo, a mark, an app icon or a favicon set. |
| **Hashvatar** | One logo: a [hashvatar](https://www.hashvatar.com/) background, which the same string always gives, with one shape on top. No directions to compare. | I ask for a hash, hashvatar, generated or deterministic logo or avatar, or give a string to hash, such as a wallet address, domain or username. |

When my request fits neither clearly, use shapes and say so in one line.

## What makes a good logo

Design sources agree on five principles ([Smashing Magazine](https://www.smashingmagazine.com/2009/08/vital-tips-for-effective-logo-design/), [Adobe](https://blog.adobe.com/en/publish/2018/02/16/logos-learn-separates-great-good), [GOV.UK Design102](https://design102.blog.gov.uk/2023/08/25/what-are-the-top-principles-for-great-logo-design/), [Vistaprint](https://www.vistaprint.com/hub/principles-of-logo-design)):

1. **Simple:** easy to recognize at a glance. Too simple is also a failure, because it becomes forgettable.
2. **Memorable:** one distinctive feature that people remember.
3. **Timeless:** built on what the project is, not on current trends.
4. **Versatile:** works from a 16px favicon to a billboard, and in one color.
5. **Appropriate:** fits what the project does and how it should feel.

For this skill, "minimal and modern" means these rules. Check every shapes direction against them:

- One idea, built from one or two shapes.
- Flat fills only: no gradients, shadows, outlines, 3D, or glass effects. (The hashvatar style's gradient background is the one exception.)
- One corner language: all round or all sharp.
- Negative space as the distinctive feature, when it can be.
- No text inside the mark. The name goes in the lockup, next to the mark.
- Optical balance over math: round shapes look smaller than square ones of the same size, so check the board by eye.
- It must read at 16px, in one color, on a dark background, and inside a circle crop.

## Shapes and their license

Both styles use [shapes.gallery](https://www.shapes.gallery/), 72 SVG shapes by Monika Michalczyk. The site calls them free to copy, but **it states no license**. So:
- `scripts/shapes.mjs` downloads them into a local cache (`~/.cache/dp-logo/shapes`), never into the skills repo or the project.
- In the shapes style, always change the shapes: combine two, cut one out of another, rotate, crop, or add an accent. Do not ship a shape unchanged.
- Tell me about the missing license in the final report. For commercial use, suggest asking the author.

## Steps for both styles

### 0. Set up (first use only)

```bash
S="${CLAUDE_SKILL_DIR}/scripts"
[ -d "$S/node_modules" ] || npm ci --prefix "$S"
node "$S/shapes.mjs"
```

`shapes.mjs` prints the cache folder and a numbered contact sheet of the shapes. Read the contact sheet image.

### 1. Read the project

Read the README, `package.json`, the site's CSS tokens or Tailwind theme, and any existing logo or favicon. Find:
- **Name**, exactly as it should appear.
- **What it does**, in one sentence, and its **feel**, in three words (for example calm, precise, warm).
- **Colors to keep**, if any.
- **Existing logo or favicon.** When the project has one, continue its idea.
- **Tagline** for the Open Graph image, if any.
- Hashvatar only: the **string to hash**. Use `$ARGUMENTS` when it is a string; otherwise the project name.

Use my notes from `$ARGUMENTS` first. In the shapes style, ask me for what you could not find, in one message. In the hashvatar style, ask only when you cannot find the name.

Then continue with the steps of the chosen style.

## Shapes style

### S1. Shortlist shapes

From the contact sheet, pick five or six shapes that connect to the project's name or purpose, and write one line on each connection.

### S2. Build three directions and compare them

Make three directions with **different ideas**, not three versions of one idea. Put the source files in `brand/source/` in the project.

**Mark file** (`brand/source/mark-a.svg`):
- A square `viewBox`, for example `0 0 256 256`, the same as the shapes.
- Fills use the color tokens `fill="FG"` and `fill="ACCENT"` only. No strokes (draw them as filled shapes), no text, no other colors.
- Copy shape paths from the cache files (`shape-<n>.svg`) and change them with `transform`, `fill-rule="evenodd"` cut-outs, or combinations.
- Let the mark reach the edges of the viewBox at its widest point, because the scripts add the padding. Nothing may extend past the viewBox, or it is clipped.

**Direction file** (`brand/source/a.json`):

```json
{
  "name": "Seen",
  "label": "A · Ring and pupil",
  "tagline": "Track what you watch",
  "mark": "mark-a.svg",
  "out": "..",
  "palette": {
    "fg": "#14110F", "bg": "#F4F1EA", "accent": "#E0441A",
    "dark": { "fg": "#F4F1EA", "bg": "#14110F", "accent": "#FF6A3D" }
  },
  "appIcon": { "tile": "#14110F", "fg": "#F4F1EA", "accent": "#E0441A" },
  "iconScale": 0.6
}
```

Only `name`, `mark`, `palette.fg` and `palette.bg` are required. `dark` defaults to the inverted colors. `appIcon` defaults to a tile in the accent color (or fg when there is no accent). `font` takes a TTF, OTF or WOFF path for the name; the default is Inter SemiBold.

**Palette rules:**
- Three roles: **fg** (the ink, a near-black or deep color), **bg** (the paper, an off-white), and at most one **accent**. Keep pure `#000` and `#fff` for the one-color versions only.
- Contrast for graphics must be at least 3:1 against its background (WCAG 1.4.11), and text needs 4.5:1. The scripts check this and mark failures.
- Give the dark mode its own values when the inverted colors do not work, especially a lighter accent.
- Base the palette on what the project does and the feel it needs, and say why in one line. If the project already has brand colors, start from them.

Render the board:

```bash
node "$S/board.mjs" brand/source/board.png brand/source/a.json brand/source/b.json brand/source/c.json
```

Read the board image and check it yourself before you show it to me:
- No mark is clipped at its edges.
- Each mark reads at 16px in both browser tabs.
- No contrast line is red. Fix the colors, not the threshold.
- The three directions look clearly different.

Then show me:
1. **Recommendation first:** which direction and why, in one or two sentences.
2. Each direction: the idea in one line, the shapes used and how they were changed, and the palette with its reason.
3. The board image path.

Wait for my choice.

### S3. Refine

Change only what I ask for. Do not resize, recolor or restyle other parts. After each round, render the board again with the chosen direction only, check it as in S2, and show it.

### S4. Export

```bash
node "$S/build.mjs" brand/source/<chosen>.json
```

Read `brand/preview.png` and `brand/og-image.png` and check them. Then report, as in "Report" below.

## Hashvatar style

This style makes **one** logo, not a set of directions to compare. You choose the background mode, the outline and the shape that fit the project, build the full set, check it, and report. Do not show alternatives or wait for a choice.

### What it is

The logo has two layers:

1. **Background: a hashvatar.** [Hashvatar](https://www.hashvatar.com/) ([source](https://github.com/medhychabour/hashvatar), MIT license, by Médhy Chabour) turns any string into an avatar. The same string always gives the same avatar, so the background comes from the project's identity. The string is lowercased and trimmed first, so `Seen` and `seen` give the same result.
2. **Logo: a shape.** One of the 72 shapes.gallery shapes, in one solid color, centered on the background.

The background has two modes:

| Mode | Look | Output | Fits |
|---|---|---|---|
| `gradient` | Soft radial blend of four colors | Raster image inside the SVG (rendered at 1024 px) | Consumer apps, warm or friendly feel, web3 identity |
| `dither` | Two-color Bayer halftone grid | True vector: each cell is a square in the SVG | Developer tools, technical or retro feel, print |

And three outlines (`container`), which cut the background:

| Outline | Use |
|---|---|
| `squircle` | The default. Reads as an app icon. |
| `circle` | Reads as an avatar or profile picture. |
| `square` | Shows the background edge to edge, for a flat or print look. |

### H1. Choose, then build

Choose with these rules, and write one line on each choice for the report:
- **Shape:** the one shape on the contact sheet that connects most clearly to the project's name, purpose or existing logo. Change it with `shapeTransform` (rotate or mirror) when that makes the connection clearer.
- **Mode:** `gradient` for a soft, warm or consumer feel. `dither` for a technical or retro feel, or when the logo must be pure vector.
- **Outline:** `squircle`, unless the project calls for a circle (a person or a profile) or a square.
- **Tones:** the project's brand colors, when it has them. Without tones, the hash picks the hue. Tones set only the color family; the hash still sets the lightness and the final colors, so the result can shift by up to 30 degrees of hue.
- **Do not search for a better string.** The string is the identity. To change the look, change the tones, the mode, or the outline.

Write `brand/source/logo.json`:

```json
{
  "name": "Seen",
  "hash": "seen",
  "mode": "gradient",
  "container": "squircle",
  "shape": 22,
  "tones": ["#E0441A"],
  "tagline": "Track what you watch",
  "palette": { "fg": "#14110F", "bg": "#F4F1EA", "dark": { "fg": "#F4F1EA", "bg": "#14110F" } },
  "out": ".."
}
```

Only `name` is required. The other fields:
- `hash`: defaults to `name`.
- `mode`: defaults to `gradient`.
- `container`: defaults to `squircle`.
- `shape`: a shapes.gallery number. Without it, the logo is the background alone.
- `shapeScale`: the shape's size in the outline, default `0.58`. Favicons use at least `0.7`, so the shape reads at 16 px.
- `shapeColor`: by default, the palette's `bg` or `fg`, whichever stands out more from the background under the shape. When neither reaches 3:1, the script uses white or near-black.
- `shapeTransform`: an SVG transform in the shape's 256 × 256 box, such as `"rotate(90 128 128)"` or `"translate(256 0) scale(-1 1)"` to mirror it.
- `tones`: hex colors only.
- `cells`: the dither grid size, default 20. Favicons use 8 cells at 16 px and 16 at 32 px.
- `palette`: `{ "fg", "bg", "dark": { "fg", "bg" } }` for the name, the backgrounds, and the shape color. The default is the darkest avatar color as text when it has 7:1 contrast, on off-white, and off-white on near-black for dark mode.
- `themeColor`: the browser bar color. Defaults to the main avatar color. For a dark-only site, set it to the site background.
- `faviconTile`: `true` or `false` to override the automatic favicon tile (see below).
- `font`: a TTF, OTF or WOFF file for the name. The default is Inter SemiBold.

Build:

```bash
node "$S/hash.mjs" brand/source/logo.json
```

### H2. Check

Read `brand/preview.png`, and check:
- The shape reads at 16 px in both browser tabs.
- No line in the contrast list is red. The script checks:
  - the shape against the background under it (3:1 for 90% of those pixels)
  - the name text (4.5:1)
  - the color at the outline's edge against each background (3:1)
- **Dark browser tab:** when the outline's edge is below 3:1 on a dark tab, the script adds a rounded off-white tile behind the favicon automatically. `favicon.svg` shows the tile in dark mode only. `favicon.ico` always has the tile, because it cannot follow the theme.
- **"mark edge on dark background" is low:** this affects `svg/lockup-dark.svg` only. Fix it once with lighter `tones` or `palette.dark.bg`. If it is still low, keep it and say in the report that the dark lockup needs a lighter background.

Fix at most one round, build again, and check again. Then read `brand/og-image.png`, and report.

## Files

With `"out": ".."`, the files go to `brand/`:

| File | Size | Use |
|---|---|---|
| `svg/mark.svg` | vector | The mark in color |
| `svg/mark-dark.svg` | vector | Shapes style only: the mark for dark backgrounds |
| `svg/mark-black.svg`, `svg/mark-white.svg` | vector | One color, for print, stamps and overlays. In the hashvatar style: the outline with the shape cut out. |
| `svg/lockup.svg`, `svg/lockup-dark.svg` | vector | Mark and name side by side, for light and dark backgrounds |
| `favicon.svg` | vector | Browser tab icon |
| `favicon.ico` | 16, 32, 48 | Fallback for older browsers |
| `apple-touch-icon.png` | 180 | iOS home screen (opaque; iOS rounds the corners) |
| `icon-192.png`, `icon-512.png` | 192, 512 | PWA icons |
| `icon-mask.png` | 512 | Android maskable icon; the mark stays inside the safe circle |
| `app-icon-1024.png` | 1024 | App Store master (opaque, square corners) |
| `og-image.png` | 1200×630 | Link previews on social sites and chat apps |
| `social-avatar.png` | 400 | Profile picture; works inside a circle crop |
| `manifest.webmanifest`, `head.html` | text | The web manifest and the `<head>` tags |
| `preview.png`, `report.json` | | The check board and the contrast results |

In the hashvatar style, app icons, the maskable icon and the social avatar show the background edge to edge, because the platform crops them, with the shape on top.

## Report

The answer first: "The logo set is in `brand/`," with the file count. Then:
- Shapes style: the shapes used and how they were changed. Hashvatar style: the string, shape, mode, outline and tones, with one line on why each fits.
- The `head.html` snippet, and where the files go in this project (for example `public/`). Name any existing files they would replace. Do not copy the files or edit the site unless I ask.
- The notes below that apply:
  - **Shape license:** shapes.gallery states no license; the site calls the shapes free to copy. Suggest asking the author, Monika Michalczyk, before commercial use.
  - **Background license** (hashvatar): MIT, so the background can be used commercially.
  - **Gradient SVGs hold a raster image** (hashvatar, `gradient`): `svg/mark.svg` and the lockups embed a 1024 px JPEG under the vector shape. They are sharp up to about 1024 px, not at any size. For print or very large use, choose `dither`.
  - **Version** (hashvatar): the background comes from hashvatar 0.1.2, pinned in `scripts/package.json`. A newer version can change the background for the same string, so update it on purpose and build the logo again.
