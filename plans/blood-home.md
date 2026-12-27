# Build blood.kevin-mok.com, the home page for Kevin's Blood projects

The [showcase plan](bloodstack-showcase.md) supersedes this original launch scope. The public collection now includes bls and credits BloodDisk upstream and its fork in one entry.

This is a living document. Keep `Progress`, `Surprises & Discoveries`, `Decision Log` and `Outcomes & Retrospective` current. It is self-contained: a worker needs this file and the files its card names.

## Purpose / Big Picture

Blood is a pre-alpha compiled language (https://blood-lang.org, source https://github.com/anomalyco/blood). Kevin has nine public projects written in it and no page that shows them together. After this work, https://blood.kevin-mok.com shows all nine in the red-on-black printed look of blood-lang.org. Like that site, it demonstrates each thing instead of describing it: a visitor adds terminal tiles, repairs a broken paste, or drops a phone connection.

## Progress

- [x] (2026-12-26) Research, live-site capture, font and test-harness checks.
- [x] (2026-12-26) Full tappable prototype in `plans/prototype/`, captured at 320, 360, 412 and 1440px.
- [x] (2026-12-26) Reorder sections to bvid, bond, banger, bring, bssh, bitty, brash, bmoi by impact.
- [x] (2026-12-26) Move bitty's section directly below bond: bvid, bond, bitty, banger, bring, bssh, brash, bmoi.
- [x] (2026-12-26) Add syntax highlighting to banger's Python, JSON and Markdown file previews.
- [x] (2026-12-26) Add ninth project burst below bitty: a draggable sample-window screenshot/clip demo, a real burst capture preview (`burst-preview.png`), README row, and `phone-burst` screenshot.
- [x] (2026-12-26) Add a top table of contents with short descriptors linking to `#slug` sections; each heading links to its own anchor with smooth scroll.
- [x] (2026-12-27) Move the project index into a right-side drawer behind a "the nine" button below 640px, so a phone opens on bvid instead of a screen-high card wall.
- [x] (2026-12-27) Replace the bottom "the nine" button with an always-visible top-right hamburger that opens the same drawer.
- [x] (2026-12-27) Keep the "the nine" label on the hamburger; button and drawer title count the project cards on the page, so new projects update the number.
- [x] (2026-12-27) Stretch the phone drawer's cards to equal heights and even gaps, filling the drawer height instead of stacking at the top.
- [x] (2026-12-27) Move the index into a fixed sidebar in the empty left margin from 1760px up, leaving the inline card grid at mid-size desktops and the hamburger drawer on phones.
- [x] (2026-12-27) Widen the sidebar to 264–340px as the margin grows, give its cards roomier padding, and make them see-through so the fluid shows behind the index.
- [x] (2026-12-27) Double the sidebar card padding and gaps, raise its top width to 384px, and drop the card surface to 50% opacity so more of the fluid shows.
- [x] (2026-12-27) Rebrand the page from BLOODWORK to bloodstack with Kevin's new logo, favicon, touch icon and social card, and regenerate the screenshots.
- [ ] Kevin approves the look on his phone
- [ ] `promote-prototype`
- [ ] `visual-review`
- [ ] `publish` (ask user first)

## Scope

Nine projects, in page order: bvid, bond, bitty, burst, banger, bring, bssh, brash, bmoi. The order puts the strongest visual hook first, then the strongest working software, architectural ambition, and the rest by impact.

| Left out | Why |
|---|---|
| blooddisk | A fork of TibixDev/blooddisk, so it is not Kevin's project |
| bls | No GitHub repo exists yet (API returned 404). Add a section once it is public |
| vid-backend-blood, Fondly, ranger-tui | A backend experiment with no README; the other two are not written in Blood |

Also not built: a CMS, live GitHub API calls, analytics, a contact form, sound, a light theme.

## Design

**Name.** The logo reads bloodstack, from `assets/bloodstack-logo-site.svg`: a red blood drop and three stacked chevrons, then the wordmark. It is not BLOOD alone, so the page cannot pass for the official site. The footer says so in words. The favicon and touch icon come from the same asset set.

**Colour.** Ground `#0a0a0a`, surface `#131211`, rule `#343230`, red `#ea2a43` (stamps, bars), bright red `#ff4258` (links and small red text), ink `#f4f2ee`, body grey `#a8a5a0`. Blood's own `#dc1f3a` gives about 4.05:1 with the ground, under the 4.5:1 minimum for small text, so the red here is slightly lighter. The logo keeps its own asset colours (`#f51f40` symbol, `#f8f2e9` wordmark).

**Type.** OpenMono Kinky 400 for text, OpenMono Brand 700 for stamps, OpenMono Cond 500 for section headings. The wordmark is artwork, not type. All are SIL OFL fonts, copied with their licence files. Text is `clamp(15px, 14px + 0.25vw, 17px)`, line height 1.65.

**The one bold element: the fluid.** Behind the whole page a pool of liquid drifts and answers the visitor: move or drag to stir, tap or click to splash, hold to pull it together. It is blood-lang.org's own simulation, a Blood program compiled to WebAssembly. It is drawn at 55% opacity with their wet lighting, but highlights are tinted red instead of white. In a tall window the pool turns a quarter turn, so it stays dense on a phone. Everything else stays quiet: no entrance animations, cards or shadows.

**Demos, not screenshots.** Shrunken desktop screenshots were unreadable on a phone. Each project instead has a small working illustration in the page's own red and halftone style, labelled as a sample wherever its data is made up.

**Layout.** Left aligned. Desktop is a 260px rail (name, one sentence, link) beside the demo. Phone is one column. On a phone the project index is not in the flow: a fixed top-right "the nine" hamburger opens a right-side drawer of the same nine cards, leaving bvid as the first thing under the hero. From 1760px up the index is fixed in the empty margin left of the 1120px column, one card per row, sized 264–384px with doubled card space, and its cards 50% opaque so the fluid stays visible behind; it stays in view while the projects scroll and the content keeps its width. Between 640px and 1759px it stays an inline three-column grid above the first project. Both labels take their number from the card list, so adding a project renames them.

    desktop                                   phone
    (drop) bloodstack                          (drop) bloodstack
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
| `~/coding/blood/site` | MIT, Copyright (c) 2026 Anomaly | Drop path, two SVG ink filters, stamp and tab styling, `wasm-bin/airlock.wasm` (66 kB, 24 kB gzipped, no imports) and the drawing approach in `Finale.tsx` | Its React build, spring engine, sound, and moon/airlock art |
| `~/coding/blood/site/vendor/landing-base/public/fonts` | SIL OFL 1.1 | Four woff2 files plus licence text | The other font files |

## Context and Orientation

The repo is `/home/kevin/coding/blood-home`, published at https://github.com/Kevin-Mok/blood-home. The site is plain HTML, CSS and one JavaScript file: no framework, package.json or build step. Final tree:

    index.html  style.css  app.js  background.js  fluid.wasm  README.md  THIRD-PARTY.md
    fonts/      four woff2 files and their two OFL licence texts
    tests/      browser.mjs content.test.mjs style.test.mjs demos.test.mjs
                background.test.mjs
    plans/blood-home.md plans/prototype/

Tests need Node 22 and Google Chrome. They borrow Playwright from the sibling checkout `/home/kevin/coding/portfolio-site`; `PLAYWRIGHT_FROM` overrides that path. This harness was run on 2026-12-26 with one stub test and passed in 0.76 s. `node --test` runs test files in parallel.

## Card `promote-prototype`

**Goal:** the approved prototype becomes the site, with tests. One worker, on `main`; nothing here is worth splitting.

**Files:** everything in `plans/prototype/`, moved to the repo root, plus `README.md`, `THIRD-PARTY.md` and `tests/`. **Forbidden:** visual or copy changes.

**Steps**

1. `git mv plans/prototype/{index.html,style.css,app.js,background.js,fluid.wasm,fonts} .` and move the text of `plans/prototype/LICENSE-blood` into `THIRD-PARTY.md` with a note that it covers `fluid.wasm`, `background.js` and the SVG and stamp styling. Name both OFL fonts there. Link `THIRD-PARTY.md` from the footer. `README.md` says what the site is, how to preview it, how to test it and how to add a project.
2. In `index.html`, add a meta description, `og:title`, `og:description` and `<link rel="canonical" href="https://blood.kevin-mok.com/">`.
3. Write `tests/browser.mjs`: `open(options)` serves the repo root on a free loopback port with Node's `http`, launches Playwright's Chromium with `channel: 'chrome'`, records page errors and responses of 400 or more in `problems`, and returns `{ page, problems, close }`. Load Playwright with `createRequire(process.env.PLAYWRIGHT_FROM ?? '/home/kevin/coding/portfolio-site/package.json')('@playwright/test')`. Serve `.wasm` as `application/wasm`.
4. Write the tests. They describe behaviour that already works, so prove each can fail by breaking its line once.
   - `content.test.mjs`, JavaScript off: eight section ids in page order; `.source` links equal `https://github.com/Kevin-Mok/SLUG`; every `#` link and `aria-controls` has a target; the text includes `not the official Blood site` and never `blooddisk`.
   - `style.test.mjs`: at 320, 360, 412, 768 and 1440 wide, no sideways overflow and the wordmark's right edge is inside the window; at 412 every visible button and `.source` is at least 44px tall; the untransformed `#fluid` box keeps the 896 to 416 ratio within 1% or covers the window by more.
   - `demos.test.mjs`: `tiles(1440, 900, 3)` gives `[{x:0,y:0,w:720,h:900},{x:720,y:0,w:720,h:450},{x:720,y:450,w:720,h:450}]`, the same inward spiral with every split halved; tabs work by click and arrow keys; each demo changes its status or content.
   - `background.test.mjs`: the canvas gets `data-ready`; it moves normally and stands still under reduced motion; without WebGL2 the page still works; a vertical touch drag still scrolls the page.

**Done-check:** `node --test tests/*.test.mjs` prints `# fail 0`. **Commit:** `feat: launch the bloodwork page`

Measured in headless Chrome on the development PC in a 412x780 window at double density: 1.9 ms median of script time per frame. The Pixel 9 has not been measured.

## Card `visual-review`

**Goal:** a person would accept the page on a phone and a desktop.

1. Run `node --test tests/*.test.mjs`; expect `# fail 0`.
2. Capture full-page screenshots at 412x915 and 1440x900 to a temporary folder, together in one script. Compare them with https://blood-lang.org/.
3. Check by eye: stamp text is readable, the fluid never makes text hard to read, scrolling stays smooth on the Pixel 9, no section looks empty.
4. Serve on the tailnet with `python3 ~/linux-config/dot_agents/skills/tailscale-preview/scripts/preview.py` and confirm its phone URL returns 200. Kevin approves the look before `publish`.

**Commit:** `fix: polish the page after visual review` (only if something changed)

## Card `publish`: ask user before every step

Not run yet. DNS for kevin-mok.com is at DigitalOcean, and `blood.kevin-mok.com` has no record today. Vercel CLI 59.1.3 is signed in as `kevin-mok`.

1. Done 2026-12-26 with Kevin's approval: public repo `Kevin-Mok/blood-home`, `main` pushed.
2. Done 2026-12-26 with Kevin's approval (it serves `plans/prototype/` until promotion; then remove `outputDirectory` from `vercel.json`): create a Vercel project `blood-home` with no framework and no build command, connect the GitHub repo, and deploy.
3. Done 2026-12-26: `vercel domains add blood.kevin-mok.com blood-home`. The record wanted is `A blood 76.76.21.21`. 
4. User action: add that record for `blood` in DigitalOcean. `doctl` is not installed here. Do not change the existing `@`, `www` or `chess` records.
5. Check: `curl -sI https://blood.kevin-mok.com` starts with `HTTP/2 200`, and `curl -sI https://kevin-mok.com` still does too.

**Rollback:** delete the `blood` DNS record and the Vercel project. Nothing on the existing server changes.

## Acceptance

- `node --test tests/*.test.mjs` reports zero failures.
- With JavaScript off, all nine projects, their numbers and limits are readable.
- The background drifts, follows the mouse, and stands still under reduced motion.
- On a phone, a tap splashes the fluid, a drag stirs it and a hold pulls it, while scrolling still works.
- On a phone, tabs, tiles, reconnect and sync respond to touch, and nothing scrolls sideways.
- Every number on the page appears in that project's README or docs with the same condition stated.

## Surprises & Discoveries

- The first fluid preview covered a phone by stretching the pool to about 1,970px wide, which left scattered specks. Turning the pool fixed it. Matte shading then looked like flesh; wet highlights fixed that.
- Browsers stop sending pointer events once a touch becomes a scroll, so the fluid listens to passive touch events.
- Eight projects qualify, not seven.
- Bitty's Kitty comparison ran on a virtual display with software rendering, so its caption must say so.
- bvid's 19 and 155 frames a second are plain mpv decoding figures, not bvid timings.
- burst moved directly below bitty; its section shows `burst-preview.png`, a real 940x680 capture saved by burst, because the in-page demo cannot rasterize a real PNG on release.

## Decision Log

- Decision: replace project screenshots with drawn, working demos, and promote the prototype instead of rebuilding it from cards. Rationale: Kevin rejected the first phone preview; the prototype now holds the real content. Date: 2026-12-26.
- Decision: reuse Blood's compiled fluid as the page background and drop the planned scroll-filled vein. Rationale: Kevin asked for the fluid, and two moving red elements would compete. Date: 2026-12-26.
- Decision: ship the checked-in `airlock.wasm` as `fluid.wasm`. Rationale: rebuilding needs a matching old compiler (0.0.16); only the fluid functions are called. Date: 2026-12-26.
- Decision: a separate static repo. Rationale: the portfolio's build regenerates and validates resume PDFs, which should not gate this page. Date: 2026-12-26.
- Decision: Vercel hosting. Rationale: it needs one DNS record and leaves the server behind kevin-mok.com alone. Date: 2026-12-26.
- Decision: BLOODWORK with a visible "not the official Blood site" line. Rationale: the look is deliberately close to blood-lang.org. Date: 2026-12-26.
- Decision: rebrand BLOODWORK to bloodstack with Kevin's new logo, favicon and GitHub icon assets, which also feed the social card's `og:image`. Rationale: Kevin supplied the new identity and asked for the page to follow it. Date: 2026-12-27.
- Decision: exclude blooddisk. Rationale: it is a fork of someone else's project. Date: 2026-12-26.
- Decision: below 640px the nine-card index becomes a right-side drawer behind a floating "the nine" button that only appears after the hero scrolls away. Rationale: the card wall filled a phone screen before any project, while the hero already links all nine. Date: 2026-12-27.
- Decision: replace that floating "the nine" label with an always-visible top-right hamburger button. Rationale: a menu belongs where people look for one, and hiding it until the hero scrolls away made the drawer hard to find. Date: 2026-12-27.
- Decision: keep the "the nine" label beside the hamburger and derive the number from the project cards. Rationale: the index will gain projects, and a hardcoded word would go stale. Date: 2026-12-27.
- Decision: the phone drawer list fills the leftover height with `minmax(56px, 1fr)` rows and a small gap. Rationale: top-stacked cards left a blank half of the drawer on a tall phone; equal rows spread the nine links evenly and still scroll on a short one. Date: 2026-12-27.
- Decision: from 1760px up, move the index out of the page flow into a fixed, single-column sidebar in the empty margin left of the content, 28px clear of it. Rationale: on a widescreen the inline card grid wasted the whole width to repeat nine short cards, while the projects sat in a narrow centre column with hundreds of empty pixels on each side; a persistent sidebar uses that margin and keeps the list reachable. Below 1760px the margin is too narrow, so the inline grid and the phone drawer stay. Date: 2026-12-27.
- Decision: the sidebar grows from 264px to 340px with the margin (`clamp`), keeps 12px/16px card padding, and its cards use a 72%-opaque surface. Rationale: Kevin asked for more room for the card text and see-through cards so the fluid shows behind them; the clamp keeps the 28px gap and left margin intact at every width while the wider cards stop two-line wraps. Date: 2026-12-27.
- Decision: double the sidebar card space (24px/32px padding, 16px gaps, 24px under the title) and take the cards to 50% opacity, raising the top width to 384px. Rationale: Kevin asked for 2x space and 50% transparency; the extra width keeps one-line sentences on a 2000px screen while the doubled padding gives the text room, and half opacity lets the fluid read through without losing contrast. Date: 2026-12-27.

## Outcomes & Retrospective

The site is launched with nine projects, including burst.
