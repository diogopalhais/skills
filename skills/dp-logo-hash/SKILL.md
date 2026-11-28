---
name: dp-logo-hash
description: Make a project logo from a deterministic hashvatar avatar (hashvatar.com). The project name, or another string, always gives the same avatar. Choose one style (gradient or dither) and one shape (circle, squircle, square, or a shapes.gallery shape), then export every format the project needs, such as SVG masters, favicons, app and PWA icons, Open Graph image, social avatar, and web manifest. Use when I ask for a hash, hashvatar, generated, or deterministic logo or avatar for a project.
argument-hint: "[string to hash, or project notes]"
---

# Logo from a hashvatar

Input: `$ARGUMENTS`, the string to hash or notes about the project. Work in the current project folder.

This skill makes **one** logo, not a set of directions to compare. You choose the style and the shape that fit the project, build the full set, check it, and report. Do not show alternatives or wait for a choice.

## What it is

[Hashvatar](https://www.hashvatar.com/) ([source](https://github.com/medhychabour/hashvatar), MIT license, by Médhy Chabour) turns any string into an avatar. The same string always gives the same avatar, so the logo comes from the project's identity instead of from a design choice. The string is lowercased and trimmed first, so `Seen` and `seen` give the same result.

It has two styles:

| Style | Look | Output | Fits |
|---|---|---|---|
| `gradient` | Soft radial blend of four colors | Raster image inside the SVG (rendered at 1024 px) | Consumer apps, warm or friendly feel, web3 identity |
| `dither` | Two-color Bayer halftone grid | True vector: each cell is a square in the SVG | Developer tools, technical or retro feel, crisp small sizes, print |

And these shapes, which cut the avatar:

| Shape | Use |
|---|---|
| `circle` | The default for `gradient`. Reads as an avatar or profile picture. |
| `squircle` | App-like products. Also the safe choice when the mark fades on dark tabs. |
| `square` | The default for `dither`. Shows the pixel grid at its clearest. |
| a number, such as `2` | A [shapes.gallery](https://www.shapes.gallery/) shape filled with the avatar, when the project's name or purpose connects to a shape. |

## Steps

### 0. Set up the scripts (first use only)

```bash
[ -d "${CLAUDE_SKILL_DIR}/scripts/node_modules" ] || npm ci --prefix "${CLAUDE_SKILL_DIR}/scripts"
```

### 1. Read the project

Read the README, `package.json`, the site's CSS tokens or Tailwind theme, and any existing logo or favicon. Find:
- **Name**, exactly as it should appear.
- **String to hash.** Use `$ARGUMENTS` when it is a string; otherwise the project name. A wallet address, domain or username also works when that is the project's identity.
- **What it does** and its **feel**, which decide the style and the shape.
- **Brand colors**, if any. They become `tones`.
- **Tagline** for the Open Graph image, if any.

Ask me only when you cannot find the name.

### 2. Choose, then build

Choose with these rules, and write one line on each choice for the report:
- **Style:** `gradient` for a soft, warm or consumer feel. `dither` for a technical or retro feel, or when the mark must be pure vector.
- **Shape:** the default for the style, unless the project calls for another one. For a shapes.gallery shape, run `node ~/.claude/skills/dp-logo/scripts/shapes.mjs`, read the contact sheet, and pick the number. The shapes.gallery license note below then applies.
- **Tones:** the project's brand colors, when it has them. Without tones, the hash picks the hue. Tones only set hue families; the hash still sets lightness and the final colors.
- **Do not search for a better string.** The string is the identity. To change the look, change tones, style or shape.

Write `brand/source/logo.json`:

```json
{
  "name": "Seen",
  "hash": "seen",
  "mode": "gradient",
  "shape": "circle",
  "tones": ["#E0441A"],
  "tagline": "Track what you watch",
  "out": ".."
}
```

Only `name` is required. The other fields:
- `hash`: defaults to `name`.
- `mode`: defaults to `gradient`.
- `shape`: defaults to `circle` for gradient, `square` for dither.
- `tones`: hex colors only.
- `cells`: the dither grid size, default 20. Favicons use 8 cells at 16 px and 16 at 32 px.
- `palette`: `{ "fg", "bg", "dark": { "fg", "bg" } }` for the name and the backgrounds. The default is the darkest avatar color as text, when it has 7:1 contrast, on off-white, and off-white on near-black for dark mode.
- `appIcon.tile`: the tile color behind a shapes.gallery shape.
- `faviconTile`: `true` or `false` to override the automatic favicon tile (see below).
- `font`: a TTF, OTF or WOFF file for the name. The default is Inter SemiBold.

Build:

```bash
node "${CLAUDE_SKILL_DIR}/scripts/build.mjs" brand/source/logo.json
```

### 3. Check

Read `brand/preview.png`, and check:
- The mark reads at 16 px in both browser tabs.
- No line in the contrast list is red. The script checks the name text (4.5:1) and the color at the mark's edge (3:1) against each background.
- **Dark browser tab:** when the mark edge is below 3:1 on a dark tab, the script adds a rounded off-white tile behind the favicon automatically. `favicon.svg` shows the tile in dark mode only. `favicon.ico` always has the tile, because it cannot follow the theme.
- **"mark edge on dark background" is low:** this affects `svg/lockup-dark.svg` only. Fix it once with lighter `tones` or `palette.dark.bg`. If it is still low, keep it and say in the report that the dark lockup needs a lighter background.

Fix at most one round, build again, and check again. Then read `brand/og-image.png`.

### 4. Report

The answer first: "The logo set is in `brand/`," with the file count. Then:
- The string, style, shape and tones, with one line on why each fits.
- The `head.html` snippet, and where the files go in this project (for example `public/`). Do not copy the files or edit the site unless I ask.
- The notes below that apply.

## Files

With `"out": ".."`, the files go to `brand/`:

| File | Size | Use |
|---|---|---|
| `svg/mark.svg` | vector | The mark in color, on any background |
| `svg/mark-black.svg`, `svg/mark-white.svg` | vector | One color. Gradient: the shape's outline. Dither: the halftone cells |
| `svg/lockup.svg`, `svg/lockup-dark.svg` | vector | Mark and name side by side, for light and dark backgrounds |
| `favicon.svg` | vector | Browser tab icon |
| `favicon.ico` | 16, 32, 48 | Fallback for older browsers |
| `apple-touch-icon.png` | 180 | iOS home screen |
| `icon-192.png`, `icon-512.png` | 192, 512 | PWA icons |
| `icon-mask.png` | 512 | Android maskable icon |
| `app-icon-1024.png` | 1024 | App Store master |
| `og-image.png` | 1200×630 | Link previews on social sites and chat apps |
| `social-avatar.png` | 400 | Profile picture |
| `manifest.webmanifest`, `head.html` | text | The web manifest and the `<head>` tags |
| `preview.png`, `report.json` | | The check board and the contrast results |

App icons, the maskable icon and the social avatar show the avatar edge to edge for `circle`, `squircle` and `square`, because the platform crops them. With a shapes.gallery shape, they show the shape on a tile, so its outline stays visible.

## Notes for the report

- **Gradient SVGs hold a raster image.** `svg/mark.svg` and the lockups embed a 1024 px JPEG cut by a vector shape. They are sharp up to about 1024 px, not at any size. For print or very large use, choose `dither`.
- **License:** hashvatar is MIT, so the avatar can be used commercially. A shapes.gallery shape states no license: the site calls the shapes free to copy. When the logo uses one, say so, and suggest asking the author, Monika Michalczyk, before commercial use.
- **Version:** the avatar comes from hashvatar 0.1.2, pinned in `scripts/package.json`. A newer version can change the avatar for the same string, so update it on purpose and build the logo again.
