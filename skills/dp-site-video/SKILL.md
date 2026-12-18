---
name: dp-site-video
description: Record a website's animations as a smooth video to post on X, LinkedIn or a README. An MP4 at 60 fps, recorded frame by frame with the page's time held between frames, with a cursor that moves and clicks, the site shown in a macOS browser window on a wallpaper (or alone). Use when I ask for a video, a clip, a demo, a screen recording or a GIF-like recording of a website or its animations.
argument-hint: <url> [what to show] [16:9 | 1:1 | 4:5] [dark | light | no window]
---

# Record a website as a video

**Needs:** Node.js, `ffmpeg`. The first run also downloads Playwright's headless Chromium.

Input: `$ARGUMENTS`. The first word is the site's URL. Then, optionally: what the video shows (the steps: pages, clicks, animations), the format, and the window's look.

If no URL is given, ask for one.

## How it works

`scripts/record.mjs` drives the site in Chromium with Playwright and records it **frame by frame**. Between frames, the page's time stands still: Chrome's animation clock runs at speed 0, so CSS animations and transitions wait, and Playwright's fake clock, paused, holds the timers, `requestAnimationFrame` and WebGL. Each frame moves both on by exactly 1/fps of a second, then takes a screenshot. The video is smooth however slow the computer, and the same on every run. A screen recording drops frames and blurs; this does not.

Time is held from before the page opens, so the first frame is the page's first paint, and an entrance animation is recorded whole, from its very start, however long the page took to load.

ffmpeg turns the frames into an MP4 (H.264 High, 4:2:0, video colour range, index at the front). The macOS window (traffic lights, the domain in the address bar, a shadow, a wallpaper) is drawn once as a picture with a hole, and each frame of the site goes under it. The cursor is drawn into the page and makes real clicks, so hover states show.

What the video shows is a **scene**: a short module of steps. `scenes/example.mjs` is a starting point.

```js
export const options = { url: 'https://example.com', wallpaper: ['#3b5bf0', '#ef6a4f', '#4fb8c4'] };

export default async function (v) {
  await v.open('/');                  // a page, recorded from its first paint
  await v.wait(2);                    // the page plays (an entrance animation, say)
  await v.moveTo('[data-open]', { duration: 0.9 });  // the cursor glides there
  await v.click();
  await v.scroll('#pricing', { duration: 1.2 });
  await v.type('hello');              // into what has focus, a key at a time
  await v.press('Escape');
  await v.wait(1.5);
}
```

`v.page` is the Playwright page, for anything else, such as `v.page.locator('button', { hasText: 'Next' })`. A target for `moveTo` and `scroll` can be a selector or a locator.

## Rules

- **Nothing of this skill goes in the project's history.** The skill is mine, not the project's. Its scenes and videos live in `video-output/` at the project's root: scenes in `video-output/scenes/`, videos and contact sheets beside them. Git must ignore that folder: if the project's `.gitignore` does not list `video-output/`, add that one line and tell me. It is the only change this skill makes to a project. Do not use `videos/`: a site may keep its own videos there.
- **Do not post or upload the video anywhere.** Give me the path.
- **Watch what is on screen.** A video shows live data as it is. Before I post it, tell me anything that would embarrass me or should stay private: a low counter, personal data, a staging banner, an error.
- **Draft first, final on my OK.** Every recording starts as a draft (`--draft`). Show me the draft and change it until I say it is right. Only then render the final video, with the same scene and the same options, without `--draft`.
- **Check the video's frames before you show it.** Read the contact sheet: its first tile is the video's first frame, and its last tile is the last frame.
- **Do not install anything without asking.** The setup step names what is needed.

## Steps

### 0. Set up (every run, from the project's root)

```bash
S="${CLAUDE_SKILL_DIR}/scripts"
[ -d "$S/node_modules" ] || npm ci --prefix "$S"
which ffmpeg >/dev/null || echo "ffmpeg missing: brew install ffmpeg"
(cd "$S" && npx playwright-core install chromium-headless-shell)
mkdir -p video-output/scenes
git rev-parse --is-inside-work-tree >/dev/null 2>&1 && ! git check-ignore -q video-output/ && echo "git does not ignore video-output/"
```

The packages and the browser install only on the first run. The browser is the one that matches the skill's Playwright, and goes into Playwright's cache. Ask before you run `brew install ffmpeg`. If git does not ignore `video-output/`, add the line `video-output/` to the project's `.gitignore` (see the rules) before you record.

### 1. Agree the brief

From my message, and in one question for anything missing:
- **Steps:** which pages, clicks and animations, in order. If I name none, suggest a tour of the site's best animation: its entrance, one interaction, one change of state.
- **Format:** 16:9 (1920×1080; the default, and best on X's timeline), 1:1 (1080×1080) or 4:5 (1080×1350; tallest on a phone).
- **Window:** dark (default), light (for a light site), or none (`--window none`: the site fills the video).
- **Length:** X allows 2 minutes 20 seconds. Under 30 seconds works best.

### 2. Find the targets

Open the page and find a stable selector for each step: a `data-*` attribute, an `aria-label`, an id, or a role and its text. Avoid styling classes that a build renames. If the site's code is here, read it. Otherwise list the candidates with a quick Playwright script.

Note what each step sets off and how long it runs (a transition's duration, a page turn, a popover). The waits in the scene come from these.

### 3. Write the scene

- **Where:** `video-output/scenes/<name>.mjs`, at the project's root (or in the current folder, when there is no project). Look there first: scenes from earlier runs can be reused or changed. Put what several scenes share (URL, wallpaper, helper steps) in a `site.mjs` beside them, and import it with `./site.mjs`.
- **Entrances:** record them whole. The first frame is the page before its entrance (often just its background), so the video shows the whole animation, not its middle. Hold the end for a moment after the last part of the entrance has finished. Use `open(path, { skip })` only when I ask to cut the start.
- **Pace:** cursor moves of 0.4 to 1.1 seconds; after a click, wait for its animation to finish and then about half a second more; at the end, hold the last state for 1 to 1.5 seconds.
- **Popovers and menus** that stay open after a choice: close them (`v.press('Escape')`), as a visitor would.

### 4. Record a draft, check it, and show it

```bash
node "$S/record.mjs" video-output/scenes/<name>.mjs --draft
```

A draft has the same layout, steps and timing as the final video, so what I approve is what the final shows. It is faster because it is smaller and simpler to make: two thirds of the size (1280×720 for 16:9), 30 fps, JPEG frames at quality 85, and a fast encoder (x264 `veryfast`, CRF 20). A 5-second entrance takes about 8 seconds as a draft, and about 80 seconds as a final video. It goes to `video-output/<name>.draft.mp4`, so a final video is never overwritten, and it always writes the contact sheet.

Options: `--url` (else the scene's `options.url`; use the dev server to record work in progress), `--out`, `--format 16:9|1:1|4:5`, `--window dark|light|none`, `--wallpaper "#a,#b,#c"`, `--width` (the page's layout width), `--no-supersample`, `--fps`, `--sheet`.

The defaults show a site as I see it in my browser:
- **Width:** a 1728 px page for 16:9, as wide as a full-screen window on my 16-inch MacBook Pro. For 1:1 and 4:5 it is 1024. A narrower page (`--width 1280`) makes the text bigger in the video, for readers on a phone.
- **Supersampling:** each frame of a final video is drawn at twice the pixels and scaled down, so text and edges are as sharp as on a Retina screen. It takes about twice the time. A draft never supersamples, so it stays fast. `--no-supersample` turns it off for a final video.

The recorder is a headless Chromium: the same engine as Chrome, Arc or Helium, but its WebGL runs in software (SwiftShader) and its colours are sRGB, not Display P3. A site on a P3 screen looks a little more vivid than any video of it on X.

The contact sheet (`<video>.sheet.png`) holds nine frames, from the first to the last, and the script counts sudden jumps between frames. Then:
- Read the sheet. Is the first frame from before the animation? Is every step there, in the window, with nothing cut off? Does the last frame hold the final state?
- Expect 0 jumps. A jump is a cut, a flash or a missing state. A real cut, such as a page load, also counts, so look at where it is before you change anything.

Show me the draft: its path (`open video-output/<name>.draft.mp4`) and what it shows, step by step. Change the scene and record a new draft until I say it is right.

### 5. On my OK, render the final video and report

Run the same command without `--draft`: 1920×1080 (for 16:9), 60 fps, supersampled, JPEG frames at quality 94, x264 `slow`, CRF 17. A 5-second entrance takes about 80 seconds. Add `--sheet` and check it as in step 4. Then report:
- **The answer:** the video's path and how to open it (`open <path>`).
- **Its facts:** length, size, resolution, fps, and that it fits X's limits (H.264 MP4, at most 2:20 and 512 MB).
- **What it shows**, step by step, in a line each.
- **Anything to check before posting** (the rules above).
- **How to make it again:** the exact command.
