# Build blood.kevin-mok.com, the home page for Kevin's Blood projects

This is a living document. Keep `Progress`, `Surprises & Discoveries`, `Decision Log` and `Outcomes & Retrospective` current. It is self-contained: a worker needs this file and the files its card names.

## Purpose / Big Picture

Blood is a pre-alpha compiled language (https://blood-lang.org, source https://github.com/anomalyco/blood). Kevin has eight public projects written in it and no page that shows them together. After this work, https://blood.kevin-mok.com shows all eight in the red-on-black printed look of blood-lang.org. Like that site, it demonstrates each thing instead of describing it: a visitor adds terminal tiles, repairs a broken paste, or drops a phone connection.

## Progress

- [x] (2026-12-26) Research, live-site capture, font and test-harness checks, this plan.
- [x] (2026-12-26) Fluid background prototype in `plans/fluid-prototype/`, captured and timed.
- [ ] `page-content`
- [ ] `page-style`
- [ ] `page-demos`
- [ ] `fluid-background`
- [ ] `visual-review`
- [ ] `publish` (ask user first)

## Scope

Eight projects, in page order: brash, bitty, banger, bvid, bssh, bring, bmoi, bond. The order puts the strongest interactive demos first and the unfinished viewer last.

| Left out | Why |
|---|---|
| blooddisk | A fork of TibixDev/blooddisk, so it is not Kevin's project |
| bls | No GitHub repo exists yet (API returned 404). Add a section once it is public |
| vid-backend-blood, Fondly, ranger-tui | A backend experiment with no README; the other two are not written in Blood |

Also not built: a CMS, live GitHub API calls, analytics, a contact form, sound, a light theme.

## Design

**Name.** The wordmark reads BLOODWORK: work done in Blood. It is not BLOOD alone, so the page cannot pass for the official site. The footer says so in words.

**Colour.** Ground `#0a0a0a`, surface `#131211`, rule `#343230`, red `#ea2a43` (stamps, bars), bright red `#ff4258` (links and small red text), ink `#f4f2ee`, body grey `#a8a5a0`. Blood's own `#dc1f3a` gives about 4.05:1 with the ground, under the 4.5:1 minimum for small text, so the red here is slightly lighter.

**Type.** Anton for the wordmark only. OpenMono Kinky 400 for text, OpenMono Brand 700 for stamps, OpenMono Cond 500 for section headings. All are SIL OFL fonts, copied with their licence files. Text is `clamp(15px, 14px + 0.25vw, 17px)`, line height 1.65.

**The one bold element: the fluid.** Behind the whole page, a dim pool of red particles drifts on its own and is dragged around by the pointer. It is blood-lang.org's own simulation, a Blood program compiled to WebAssembly, so the page's background is itself Blood running. To keep it from looking gory it is drawn as fine separate dots at 38% opacity, without the original's glossy surface, highlights or splash. Everything else stays quiet: no entrance animations, cards, gradients or shadows.

**Layout.** Left aligned. Desktop is a 260px rail (name, one sentence, link) beside the demo. Phone is one column.

    desktop                                   phone
    (drop) BLOODWORK                          (drop) BLOODWORK
    lead with stamped links                   lead

    BRASH       [PASTED] [REPAIRED]           BRASH
    sentence    demo                          sentence
    source                                    source
                                              [PASTED] [REPAIRED]
    BITTY       tiles + bars                  demo

**Kept from blood-lang.org because the brief asks for it:** near-black ground, monospace text, uppercase stamps and tabs, wobbly ink edges, hatched bars.

## Prior art

| Source | Licence | Borrow | Avoid |
|---|---|---|---|
| `~/coding/blood/site` | MIT, Copyright (c) 2026 Anomaly | Drop path, two SVG ink filters, stamp and tab styling, `wasm-bin/airlock.wasm` (66 kB, 24 kB gzipped, no imports) and the drawing approach in `Finale.tsx` | Its React build, spring engine, glossy fluid film, sound, and moon/airlock art |
| `~/coding/blood/site/vendor/landing-base/public/fonts` | SIL OFL 1.1 | Four woff2 files plus licence text | The other font files |

## Context and Orientation

The repo is `/home/kevin/coding/blood-home`, new and local, with no remote. The site is plain HTML, CSS and one JavaScript file: no framework, package.json or build step. Final tree:

    index.html  style.css  app.js  background.js  fluid.wasm  README.md  THIRD-PARTY.md
    fonts/      anton.woff2 openmono-kinky-400.woff2 openmono-brand-700.woff2
                openmono-cond-500.woff2 anton-OFL.txt OpenMono-OFL.txt
    img/        banger-code.png banger-image.png banger-window.png bvid.png
                bssh.png bring-chat.png bring-wide.png bond.png
    tests/      browser.mjs content.test.mjs style.test.mjs demos.test.mjs
                background.test.mjs
    plans/blood-home.md plans/fluid-prototype/

Tests need Node 22 and Google Chrome. They borrow Playwright from the sibling checkout `/home/kevin/coding/portfolio-site`; `PLAYWRIGHT_FROM` overrides that path. This harness was run on 2026-12-26 with one stub test and passed in 0.76 s. `node --test` runs test files in parallel.

## Shards

| Card | Branch | Owned files | Depends on | Done-check |
|---|---|---|---|---|
| `page-content` | `main` | `index.html`, `README.md`, `THIRD-PARTY.md`, `fonts/`, `img/`, `tests/browser.mjs`, `tests/content.test.mjs` | none | `node --test tests/content.test.mjs` |
| `page-style` | `page-style` | `style.css`, `tests/style.test.mjs` | `page-content` | `node --test tests/style.test.mjs` |
| `page-demos` | `page-demos` | `app.js`, `tests/demos.test.mjs` | `page-content` | `node --test tests/demos.test.mjs` |
| `fluid-background` | `fluid-background` | `background.js`, `fluid.wasm`, `tests/background.test.mjs` | `page-content` | `node --test tests/background.test.mjs` |
| `visual-review` | `main` | any file above | all three | `node --test tests/*.test.mjs` |
| `publish` | `main` | none | `visual-review`, user approval | `curl` checks in the card |

`page-style`, `page-demos` and `fluid-background` run at the same time in worktrees under `.worktrees/`. They share no file. The orchestrator reads each diff, reruns its done-check, then merges.

Launch command per card (not run yet):

    opencode run -m 'opendesign/deepseek-v4.1-flash-eco' "Read plans/blood-home.md. Do card <ID> only. Report status, files, commands with exit codes, risks."

## Markup contract

`page-content` writes this markup; the other cards rely on it and never edit `index.html`.

- `<main>` holds `<header id="top">` then eight `<section class="project" id="SLUG">`. Each section holds `<div class="rail">` (an `h2`, one or more `p`, `<a class="source">`) and `<div class="body">`.
- Stamp: `<a class="stamp" href="#SLUG">` or `<span class="stamp">`.
- Tabs: `<div data-tabs>` holding `<div role="tablist" aria-label="...">` of `<button role="tab" id="t-X" aria-controls="p-X">`, followed by `<div role="tabpanel" id="p-X" aria-labelledby="t-X">`. The HTML has no `hidden` attribute, so every panel is readable without JavaScript.
- Bar: `<div class="bar" style="--part:NN%"><i></i></div>`, always preceded by its numbers as text.
- Buttons that need JavaScript carry `data-act="NAME"`. Demo roots carry `data-demo="tiles"`, `data-demo="session"` or `data-demo="sync"`. Changing status text sits in `<p role="status">`.
- `<head>` loads `style.css` and `<script type="module" src="app.js"></script>`.
- The first element in `<body>` is `<canvas id="fluid" aria-hidden="true"></canvas>`. The last is this script, where a failure leaves the plain ground:

      <script type="module">
      import { startFluid } from './background.js'
      startFluid(document.querySelector('#fluid')).catch(() => {})
      </script>

## Card `page-content`

**Goal:** `index.html` reads as a complete, correct page with neither CSS nor JavaScript.

**Files:** as in the shard table. **Forbidden:** `style.css`, `app.js`, `background.js`, `fluid.wasm`, everything outside this repo.

**Steps**

1. Copy assets:

       B=~/coding/blood/site/vendor/landing-base/public/fonts
       mkdir -p fonts img tests
       cp $B/{anton,openmono-kinky-400,openmono-brand-700,openmono-cond-500}.woff2 $B/{anton-OFL,OpenMono-OFL}.txt fonts/
       cp ~/coding/ranger-blood/assets/code-preview.png img/banger-code.png
       cp ~/coding/ranger-blood/assets/image-preview.png img/banger-image.png
       cp ~/coding/ranger-blood/assets/window-grid.png img/banger-window.png
       cp ~/coding/bvid/assets/bvid-terminal-and-window.png img/bvid.png
       cp ~/coding/bssh/assets/bssh-reattach-same-pid.png img/bssh.png
       cp ~/coding/bring/assets/bring-phone-chat.png img/bring-chat.png
       cp ~/coding/bring/assets/bring-phone-wide.png img/bring-wide.png
       cp ~/coding/bond/assets/spike-bc7-larger.png img/bond.png

2. Write `tests/browser.mjs`:

       import { createServer } from 'node:http'
       import { readFile } from 'node:fs/promises'
       import { createRequire } from 'node:module'
       import { extname, join, normalize } from 'node:path'
       import { fileURLToPath } from 'node:url'

       const root = fileURLToPath(new URL('..', import.meta.url))
       // Borrow the sibling checkout's Playwright so this site keeps zero dependencies.
       const from = process.env.PLAYWRIGHT_FROM ?? '/home/kevin/coding/portfolio-site/package.json'
       const { chromium } = createRequire(from)('@playwright/test')
       const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.wasm': 'application/wasm' }

       export async function open(options = {}) {
         const server = createServer(async (req, res) => {
           const path = normalize(new URL(req.url, 'http://x').pathname)
           try {
             const body = await readFile(join(root, path === '/' ? 'index.html' : path))
             res.writeHead(200, { 'content-type': types[extname(path)] ?? 'text/html' }).end(body)
           } catch { res.writeHead(404).end() }
         })
         await new Promise(done => server.listen(0, '127.0.0.1', done))
         const browser = await chromium.launch({ channel: 'chrome' })
         const page = await browser.newPage(options)
         const problems = []
         page.on('pageerror', e => problems.push(e.message))
         page.on('response', r => { if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`) })
         await page.goto(`http://127.0.0.1:${server.address().port}/`)
         return { page, problems, close: async () => { await browser.close(); server.close() } }
       }

3. RED: write `tests/content.test.mjs`, opening the page with `{ javaScriptEnabled: false }`. Assert: the section ids equal the eight slugs in order; every `.source` href equals `https://github.com/Kevin-Mok/SLUG`; every `img` has non-empty `alt`, `width` and `height`, and its file exists; every `href="#x"` has a matching id; every `aria-controls` has a matching id; the body text contains `not the official Blood site`; it does not contain `blooddisk` in any letter case. Run it: it fails because `index.html` does not exist.
4. GREEN: write `index.html` with the copy below. `<html lang="en">`; title `Bloodwork: Kevin Mok's projects in Blood`; meta description `Eight native tools written in Blood, with demos and measurements.`; matching `og:title` and `og:description`; `<link rel="canonical" href="https://blood.kevin-mok.com/">`; favicon as an inline SVG data URI of the drop in `#ea2a43`. Images use `loading="lazy"`.
5. Write `README.md` (what the site is, the preview command, the test command, how to add a project) and `THIRD-PARTY.md` (the full text of `~/coding/blood/LICENSE` for the borrowed SVG, CSS, `fluid.wasm` and `background.js`, plus the two OFL fonts and their licence paths).

**Header markup.** An `h1` with `aria-label="Bloodwork"` holds the drop and `<span aria-hidden="true">BLOODWORK</span>`. The drop is `<svg viewBox="354 297.48 316 450.54">` with this path:

    M 494.75 307.36 A 20 20 0 0 1 529.25 307.36 L 648.24 510 A 158 158 0 1 1 375.76 510 Z

Put these filters in a zero-size `aria-hidden` SVG at the top of `body`:

    <filter id="ink" x="-6%" y="-6%" width="112%" height="112%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.025 0.0325" numOctaves="2" seed="3" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="1.9" xChannelSelector="R" yChannelSelector="G"/></filter>
    <filter id="stamp-ink" x="-12%" y="-25%" width="124%" height="150%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.055 0.085" numOctaves="2" seed="7" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="3.4" xChannelSelector="R" yChannelSelector="G"/></filter>

**Copy.** Use it verbatim. `[x](#y)` is a stamp link; **bold** is `<strong>`.

Header lead: `eight native tools by Kevin Mok, all written in Blood. a [shell](#brash) that repairs pasted commands, a [terminal](#bitty) that tiles itself, a [file manager](#banger) with ranger's keys, a [video player](#bvid), a [phone terminal](#bssh), an [agent runner](#bring), a [dotfile sync](#bmoi) and a [photo viewer](#bond).`

Header note: `**young software.** Blood is pre-alpha and so are these. each section says what does not work yet.`

Header links: `GitHub` to `https://github.com/Kevin-Mok`, `About Blood` to `https://blood-lang.org/`, `Kevin's portfolio` to `https://kevin-mok.com/`.

| Slug | Rail text | Limit, last `p` in the rail with class `limit` |
|---|---|---|
| brash | a fish-compatible shell that repairs commands copied out of AI terminals. | the paste rules run as a prototype. the interactive shell is not built yet. |
| bitty | a see-through X11 terminal that tiles its shells in golden-ratio splits. | there is no everyday launch mode yet, only a timed session. |
| banger | a ranger rewrite that reads your own rc.conf, in the terminal or in a window. | a 100,000-file folder takes 415 ms to open. the target is 300 ms. |
| bvid | a Linux video player that keeps 4K60 on the graphics card, with its controls in your terminal. | the wallpaper and screensaver modes are not built yet. |
| bssh | a Pixel 9 terminal for a Linux PC. the shell keeps running when the phone loses its connection. | keyboard checks on the real phone are still pending. |
| bring | runs Claude, Codex, OpenCode and agy in separate sandboxes, and waits for your approval before merging. | the desktop window is not written yet. |
| bmoi | keeps a folder of dotfiles and your live files in step, without asking questions. | it never syncs deletions. |
| bond | a photo viewer built so zooming never waits. pictures are stored in a format the GPU reads directly. | there is no viewer window yet. these are test results. |

Each `.source` link reads `SLUG on GitHub`.

**Bodies**

- **brash:** tabs `pasted` and `repaired`, label `Paste before and after repair`. Intro: `a real copy from an 80-column agent session.` Then `<pre>`, HTML-escaped. Pasted:

      ```bash
      scripts/check session.blood 6 && blood test session_tests.blood --filter 'attach
       from 0 receives output' --fail-fast --verbose --report json --out /tmp/opencode
      /session-report.json
      ```

  Repaired, as one line that wraps on screen:

      scripts/check session.blood 6 && blood test session_tests.blood --filter 'attach from 0 receives output' --fail-fast --verbose --report json --out /tmp/opencode/session-report.json

  Below the repaired text: `one command. the quoted text and the file path are whole again.` This is the real output of `tools/repair-prototype.py --stdin` on `fixtures/paste/fx-cx-hard-80.txt`, run 2026-12-26, exit 0.
- **bitty:** `data-demo="tiles"` holding `<div class="tiles" role="img" aria-label="3 tiled shells">` with three `<span>`s, buttons `open a shell` (`data-act="open"`) and `close a shell` (`data-act="close"`), and a status `3 shells`. Then two measurements, each with one bar: `first usable prompt: Bitty 67 ms, Kitty 565 ms` with `--part:12%`; `memory with three shells: Bitty 14.8 MB, Kitty 190.9 MB` with `--part:8%`. Caption: `measured on a virtual display, where Kitty draws in software. not yet repeated on a real desktop.`
- **banger:** tabs `code`, `pictures`, `window`, label `Banger previews`, one image each. Then: `first frame in 17 ms for a folder of 155 pictures. a key press reaches the screen in under 5 ms, 95 times out of 100.`
- **bvid:** the image. Then `the same 4K60 clip: 19 frames a second decoded on the processor, 155 on the graphics card.` with `--part:12%`. Caption: `the screenshot is from a virtual display, so it says processor decoding. speeds were measured with mpv.`
- **bssh:** `data-demo="session"`: an inline SVG of a phone and a PC joined by `<path class="link">`, a button `drop the connection` (`data-act="drop"`), and a status `phone attached. fish is running as process 459559.` Then the image, captioned `the same process id before and after reattaching.`
- **bring:** tabs `phone` and `wide`, label `Bring screens`, one image each. Then: `every action is one line in one log file. the terminal and the phone page both read it, so they agree.`
- **bmoi:** `data-demo="sync"`: two `<code>` boxes, `~/linux-config/dot_bashrc` (`data-side="repo"`) and `~/.bashrc` (`data-side="live"`), buttons `edit the live file` (`data-act="live"`) and `edit the dotfile` (`data-act="repo"`), and a status `both files match.` Then `<pre>bmoi --repo ~/linux-config --dry-run</pre>` captioned `shows what would change, and writes nothing.`
- **bond:** the image, alt `Striped test tiles drawn by the bond BC7 test, with clean gaps between them`. Then: `600 test tiles, each its own picture, resized continuously: 99 of 100 frames took under 11 ms. a 60 Hz screen allows 16.7.`

Footer: `made by Kevin Mok. this is not the official Blood site; the look is borrowed from it with thanks.` Link `official Blood site` to `https://blood-lang.org/` and `third-party notices` to `THIRD-PARTY.md`.

**Done-check:** `node --test tests/content.test.mjs` prints `# fail 0`. **Commit:** `feat: add bloodwork page content`

## Card `page-style`

**Goal:** the page matches the Design section from 320px to 1440px wide.

**Files:** `style.css`, `tests/style.test.mjs`. **Forbidden:** everything else.

**Steps**

1. RED: write `tests/style.test.mjs`. At widths 320, 412, 768 and 1440 assert `document.documentElement.scrollWidth <= innerWidth`. At 412, every visible `button` and `.source` is at least 44px tall. At 1440, for `#brash`, the `.body` left edge is greater than the `.rail` right edge. `getComputedStyle(document.body).backgroundColor` is `rgb(10, 10, 10)`. After `document.fonts.ready`, `document.fonts.check('16px Anton')` is true and Anton appears in `document.fonts` with status `loaded`. `#fluid` has computed `pointer-events` `none`, and its box covers the window at all four widths. Run it: it fails on the background colour.
2. GREEN: write `style.css`. Declare the seven colours as custom properties `--ground --surface --rule --red --red-text --ink --body`, and four `@font-face` rules with `font-display: swap`.
3. Stamps: position relative, text `#0a0a0a`, weight 700, uppercase, `padding-inline: .5ch`, `white-space: nowrap`. The red sits on `::before` (`inset: -1px 0; z-index: -1; filter: url(#stamp-ink)`), so the wobble never touches the letters. The stamp itself needs `z-index: 0`.
4. Tabs: a row of uppercase text buttons, each with a 1px `--rule` underline; `[aria-selected=true]` gets `--ink` text and a 3px red underline with the same filter.
5. Bars: 14px tall. The track is `repeating-linear-gradient(135deg, var(--rule) 0 1px, transparent 1px 6px)`; the `i` is `--red`, width `var(--part)`.
6. Fluid canvas, copied from the prototype. It covers the window without stretching the 896 by 416 pool:

       #fluid { position: fixed; z-index: -1; left: 50%; top: 50%; translate: -50% -50%; opacity: .38; pointer-events: none;
         width: max(100vw, 100vh * 896 / 416); height: max(100vh, 100vw * 416 / 896) }

   `pre`, `.tiles` and the tab panels get a `--surface` background, so dots never sit behind code. Set the ground on `body` and leave `html` without a background, or the canvas is hidden.
7. Rail and body: one column below 900px; `grid-template-columns: 260px minmax(0, 1fr)` with a 48px gap from 900px. Page width at most 1200px. Sections are 112px apart on desktop and 72px on phones.
8. `pre` uses `white-space: pre-wrap; overflow-wrap: anywhere`. Images use `max-width: 100%; height: auto`; the `bring` phone image is at most 300px wide. `.tiles` is relative with `aspect-ratio: 16 / 10`, and its spans are absolute with a 1px `--red` border.
9. Links use `--red-text`. `:focus-visible` is a 2px `--ink` outline with a 3px offset. Hover styles sit inside `@media (hover: hover)`.

**Done-check:** `node --test tests/style.test.mjs` prints `# fail 0`. **Commit:** `feat: style the page in blood red and black`

## Card `page-demos`

**Goal:** tabs and the three demos respond to touch, mouse and keyboard.

**Files:** `app.js`, `tests/demos.test.mjs`. **Forbidden:** everything else.

**Contract**

    export function tiles(width, height, count)  // -> [{ x, y, w, h }], integers

`tiles` ports the split in `bitty/app/layout.blood` without its stacking rule:

    export function tiles(width, height, count) {
      const out = []
      let x = 0, y = 0, w = width, h = height
      for (let i = 0; i < count; i++) {
        if (i === count - 1) { out.push({ x, y, w, h }); break }
        const vertical = i % 2 === 0
        const part = Math.round((vertical ? w : h) * 0.618)
        out.push(vertical ? { x, y, w: part, h } : { x, y, w, h: part })
        if (vertical) { x += part; w -= part } else { y += part; h -= part }
      }
      return out
    }

`app.js` must import cleanly in Node: run DOM setup only when `typeof document !== 'undefined'`.

**Steps**

1. RED: write `tests/demos.test.mjs`. The unit test uses Bitty's own expected values: `tiles(1440, 900, 3)` deep-equals `[{x:0,y:0,w:890,h:900},{x:890,y:0,w:550,h:556},{x:890,y:556,w:550,h:344}]`. Browser tests cover steps 2 to 5 and end with `assert.deepEqual(problems, [])`. Run it: it fails because `app.js` does not exist.
2. Tabs: on load select the first tab, set `aria-selected`, use `tabindex` 0 on the selected tab and -1 on the rest, and set `hidden` on the other panels. Click selects. Left and Right move and wrap; Home and End jump; focus follows selection.
3. Tiles: start at 3, allow 1 to 8. Position spans in percent from `tiles(1000, 625, n)`. Disable `close a shell` at 1 and `open a shell` at 8. Update the status (`1 shell`, `4 shells`) and the `aria-label` (`4 tiled shells`).
4. Session: `drop` sets `data-off` on the demo root, changes the status to `phone gone. fish is still running as process 459559.` and the button to `reconnect`. A second press restores the original text and removes `data-off`.
5. Sync: `live` sets the status to `you edited ~/.bashrc. bmoi copied it back into the dotfiles folder.`; `repo` sets it to `you edited the dotfile. bmoi updated ~/.bashrc.` Each sets `data-from` on the demo root to `live` or `repo`.

**Done-check:** `node --test tests/demos.test.mjs` prints `# fail 0`. **Commit:** `feat: make the project demos interactive`

## Card `fluid-background`

**Goal:** a dim fluid drifts behind the page and follows the pointer, without slowing or blocking the page.

**Files:** `background.js`, `fluid.wasm`, `tests/background.test.mjs`. **Forbidden:** everything else.

**Contract:** `export async function startFluid(canvas)`. It resolves to `undefined` without WebGL2, otherwise to `{ draw(dt) }`, and sets `canvas.dataset.ready` once running.

**Steps**

1. RED: write `tests/background.test.mjs` with four checks. (a) `#fluid[data-ready]` appears within 10 s and `problems` is empty. (b) Two canvas screenshots 500 ms apart differ. (c) With `reducedMotion: 'reduce'` they are identical. (d) With `getContext` replaced by a function returning `null` through `page.addInitScript`, the page still shows its `h1` and `problems` is empty. Run it: it fails because `background.js` does not exist.
2. GREEN: `cp plans/fluid-prototype/background.js plans/fluid-prototype/fluid.wasm .` That code already ran on 2026-12-26 with no page errors.

Behaviour to preserve: 1,536 particles on desktop and 768 under 700px; about 30 frames a second; no work in a hidden tab; one still frame under reduced motion; pointer listening on `window`, because the canvas ignores the pointer. On a phone the pool drifts by itself, and a finger drag stirs it until the browser takes the touch for scrolling.

Measured on the development PC in headless Chrome, 60 frames each: desktop 1440x900 median 2.5 ms and 95th percentile 3.1 ms; a 412x915 window at double density median 1.3 ms and 95th percentile 1.5 ms. This times the script's own work, not GPU completion. A real phone has not been measured.

**Done-check:** `node --test tests/background.test.mjs` prints `# fail 0`. **Commit:** `feat: add the Blood fluid background`

## Card `visual-review`

**Goal:** a person would accept the page on a phone and a desktop.

1. Merge the three branches and run `node --test tests/*.test.mjs`; expect `# fail 0`.
2. Capture full-page screenshots at 412x915 and 1440x900 to a temporary folder, together in one script. Compare them with https://blood-lang.org/.
3. Check by eye: stamp text is readable, the fluid never competes with text, scrolling stays smooth on the Pixel 9, screenshots are legible, no section looks empty. `style.css` must also handle `[data-off] .link` (dashed, `--rule`) and `[data-from]` (red border on the edited side); add them here if missing.
4. Serve on the tailnet with `python3 ~/linux-config/dot_agents/skills/tailscale-preview/scripts/preview.py` and confirm its phone URL returns 200. Kevin approves the look before `publish`.

**Commit:** `fix: polish the page after visual review` (only if something changed)

## Card `publish`: ask user before every step

Not run yet. DNS for kevin-mok.com is at DigitalOcean, and `blood.kevin-mok.com` has no record today. Vercel CLI 59.1.3 is signed in as `kevin-mok`.

1. Ask user: create the public repo `Kevin-Mok/blood-home`, then push `main`.
2. Ask user: create a Vercel project `blood-home` with no framework and no build command, connect the GitHub repo, and deploy.
3. Ask user: `vercel domains add blood.kevin-mok.com blood-home`. Vercel prints the DNS record it wants.
4. User action: add that record for `blood` in DigitalOcean. `doctl` is not installed here. Do not change the existing `@`, `www` or `chess` records.
5. Check: `curl -sI https://blood.kevin-mok.com` starts with `HTTP/2 200`, and `curl -sI https://kevin-mok.com` still does too.

**Rollback:** delete the `blood` DNS record and the Vercel project. Nothing on the existing server changes.

## Acceptance

- `node --test tests/*.test.mjs` reports zero failures.
- With JavaScript off, all eight projects, their numbers and limits are readable.
- The background drifts, follows the mouse, and stands still under reduced motion.
- On a phone, tabs, tiles, reconnect and sync respond to touch, and nothing scrolls sideways.
- Every number on the page appears in that project's README or docs with the same condition stated.

## Surprises & Discoveries

- Eight projects qualify, not seven.
- Bitty's Kitty comparison ran on a virtual display with software rendering, so its caption must say so.
- bvid's 19 and 155 frames a second are plain mpv decoding figures, not bvid timings.

## Decision Log

- Decision: reuse Blood's compiled fluid as the page background and drop the planned scroll-filled vein. Rationale: Kevin asked for the fluid, and two moving red elements would compete. Date: 2026-12-26.
- Decision: ship the checked-in `airlock.wasm` as `fluid.wasm`. Rationale: rebuilding needs a matching old compiler (0.0.16); only the fluid functions are called. Date: 2026-12-26.
- Decision: a separate static repo. Rationale: the portfolio's build regenerates and validates resume PDFs, which should not gate this page. Date: 2026-12-26.
- Decision: Vercel hosting. Rationale: it needs one DNS record and leaves the server behind kevin-mok.com alone. Date: 2026-12-26.
- Decision: BLOODWORK with a visible "not the official Blood site" line. Rationale: the look is deliberately close to blood-lang.org. Date: 2026-12-26.
- Decision: exclude blooddisk. Rationale: it is a fork of someone else's project. Date: 2026-12-26.

## Outcomes & Retrospective

Nothing is built yet.
