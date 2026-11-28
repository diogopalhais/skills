---
name: dp-logo-hash
description: Make a project logo from a deterministic hashvatar avatar (hashvatar.com) as the background, with a shapes.gallery shape on top as the logo. The project name, or another string, always gives the same background. Choose one style (gradient or dither), one outline, and one shape, then export every format the project needs, such as SVG masters, favicons, app and PWA icons, Open Graph image, social avatar, and web manifest. Use when I ask for a hash, hashvatar, generated, or deterministic logo or avatar for a project.
argument-hint: "[string to hash, or project notes]"
---

# Logo from a hashvatar and a shape

Input: `$ARGUMENTS`, the string to hash or notes about the project. Work in the current project folder.

This skill makes **one** logo, not a set of directions to compare. You choose the style, the outline and the shape that fit the project, build the full set, check it, and report. Do not show alternatives or wait for a choice.

## What it is

The logo has two layers:

1. **Background: a hashvatar.** [Hashvatar](https://www.hashvatar.com/) ([source](https://github.com/medhychabour/hashvatar), MIT license, by Médhy Chabour) turns any string into an avatar. The same string always gives the same avatar, so the background comes from the project's identity. The string is lowercased and trimmed first, so `Seen` and `seen` give the same result.
2. **Logo: a shape.** One of the 72 [shapes.gallery](https://www.shapes.gallery/) shapes, in one solid color, centered on the background.

The background has two styles:

| Style | Look | Output | Fits |
|---|---|---|---|
| `gradient` | Soft radial blend of four colors | Raster image inside the SVG (rendered at 1024 px) | Consumer apps, warm or friendly feel, web3 identity |
| `dither` | Two-color Bayer halftone grid | True vector: each cell is a square in the SVG | Developer tools, technical or retro feel, print |

And three outlines (`container`), which cut the background:

| Outline | Use |
|---|---|
| `squircle` | The default. Reads as an app icon. |
| `circle` | Reads as an avatar or profile picture. |
| `square` | Shows the background edge to edge, for a flat or print look. |

## Steps

### 0. Set up the scripts (first use only)

```bash
[ -d "${CLAUDE_SKILL_DIR}/scripts/node_modules" ] || npm ci --prefix "${CLAUDE_SKILL_DIR}/scripts"
```

The shapes come from the `dp-logo` skill's cache. Get them and the numbered contact sheet with:

```bash
node ~/.claude/skills/dp-logo/scripts/shapes.mjs
```

### 1. Read the project

Read the README, `package.json`, the site's CSS tokens or Tailwind theme, and any existing logo or favicon. Find:
- **Name**, exactly as it should appear.
- **String to hash.** Use `$ARGUMENTS` when it is a string; otherwise the project name. A wallet address, domain or username also works when that is the project's identity.
- **What it does** and its **feel**, which decide the style and the shape.
- **Brand colors**, if any. They become `tones` and the `palette`.
- **Existing logo or favicon.** When the project has one, pick a shape that continues its idea.
- **Tagline** for the Open Graph image, if any.

Ask me only when you cannot find the name.

### 2. Choose, then build

Choose with these rules, and write one line on each choice for the report:
- **Shape:** read the contact sheet and pick the one shape that connects most clearly to the project's name, purpose or existing logo. Change it with `shapeTransform` (rotate or mirror) when that makes the connection clearer.
- **Style:** `gradient` for a soft, warm or consumer feel. `dither` for a technical or retro feel, or when the logo must be pure vector.
- **Outline:** `squircle`, unless the project calls for a circle (a person or a profile) or a square.
- **Tones:** the project's brand colors, when it has them. Without tones, the hash picks the hue. Tones set only the color family; the hash still sets the lightness and the final colors, so the result can shift by up to 30 degrees of hue.
- **Do not search for a better string.** The string is the identity. To change the look, change the tones, the style, or the outline.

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
node "${CLAUDE_SKILL_DIR}/scripts/build.mjs" brand/source/logo.json
```

### 3. Check

Read `brand/preview.png`, and check:
- The shape reads at 16 px in both browser tabs.
- No line in the contrast list is red. The script checks:
  - the shape against the background under it (3:1 for 90% of those pixels)
  - the name text (4.5:1)
  - the color at the outline's edge against each background (3:1)
- **Dark browser tab:** when the outline's edge is below 3:1 on a dark tab, the script adds a rounded off-white tile behind the favicon automatically. `favicon.svg` shows the tile in dark mode only. `favicon.ico` always has the tile, because it cannot follow the theme.
- **"mark edge on dark background" is low:** this affects `svg/lockup-dark.svg` only. Fix it once with lighter `tones` or `palette.dark.bg`. If it is still low, keep it and say in the report that the dark lockup needs a lighter background.

Fix at most one round, build again, and check again. Then read `brand/og-image.png`.

### 4. Report

The answer first: "The logo set is in `brand/`," with the file count. Then:
- The string, shape, style, outline and tones, with one line on why each fits.
- The `head.html` snippet, and where the files go in this project (for example `public/`). Name any existing files they would replace. Do not copy the files or edit the site unless I ask.
- The notes below that apply.

## Files

With `"out": ".."`, the files go to `brand/`:

| File | Size | Use |
|---|---|---|
| `svg/mark.svg` | vector | The logo in color, on any background |
| `svg/mark-black.svg`, `svg/mark-white.svg` | vector | One color: the outline with the shape cut out |
| `svg/lockup.svg`, `svg/lockup-dark.svg` | vector | Logo and name side by side, for light and dark backgrounds |
| `favicon.svg` | vector | Browser tab icon |
| `favicon.ico` | 16, 32, 48 | Fallback for older browsers |
| `apple-touch-icon.png` | 180 | iOS home screen |
| `icon-192.png`, `icon-512.png` | 192, 512 | PWA icons |
| `icon-mask.png` | 512 | Android maskable icon; the shape stays inside the safe circle |
| `app-icon-1024.png` | 1024 | App Store master |
| `og-image.png` | 1200×630 | Link previews on social sites and chat apps |
| `social-avatar.png` | 400 | Profile picture; works inside a circle crop |
| `manifest.webmanifest`, `head.html` | text | The web manifest and the `<head>` tags |
| `preview.png`, `report.json` | | The check board and the contrast results |

App icons, the maskable icon and the social avatar show the background edge to edge, because the platform crops them, with the shape on top.

## Notes for the report

- **Shape license:** shapes.gallery states no license; the site calls the shapes free to copy. Say so, and suggest asking the author, Monika Michalczyk, before commercial use.
- **Background license:** hashvatar is MIT, so the background can be used commercially.
- **Gradient SVGs hold a raster image.** With `gradient`, `svg/mark.svg` and the lockups embed a 1024 px JPEG under the vector shape. They are sharp up to about 1024 px, not at any size. For print or very large use, choose `dither`.
- **Version:** the background comes from hashvatar 0.1.2, pinned in `scripts/package.json`. A newer version can change the background for the same string, so update it on purpose and build the logo again.
