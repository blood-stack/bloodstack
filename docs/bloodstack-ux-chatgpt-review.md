# bloodstack.dev UX and styling review — prompt for ChatGPT

Paste this file as the message. Open https://bloodstack.dev/ first and spend a
few minutes on it (desktop, one phone width, one wide window), then answer the
question below. The screenshots and CSS in this same folder are context, not
substitutes for the live site.

## Question

1. Which UX and styling changes, ranked, should Kevin make on
   https://bloodstack.dev/ — and which parts should he deliberately leave
   alone?

## Constraints

- The site is a static page: one `index.html`, `style.css`, `catalog.css`,
  `app.js`, `catalog.js` and a WebGL fluid `background.js`. No build step,
  no framework, no bundler, no client-side routing.
- Identity is fixed and must survive: near-black ground, single red accent,
  Hack mono for all type, a small all-caps "stamp" treatment for highlights,
  the Hack lettering logo, and the interactive fluid pool behind content.
- Do not propose a redesign into cards, soft shadows, sans-serif type, a
  component library, Tailwind, a hero video, or a marketing landing-page
  pattern.
- Do not propose anything that changes the 28 embedded interactive demos'
  logic, removes demo content, or adds runtime weight beyond a few KB.
- Keep the page usable without JavaScript for reading, and keep the existing
  accessibility baseline (current automated score is 94–98).
- Prefer concrete CSS or markup-level changes over vague direction.

## Current setup (measured 2026-12-28 21:09 EST)

| Fact | Value |
| --- | --- |
| Canonical URL | https://bloodstack.dev/ (Vercel, static) |
| Live HTML matches repo HEAD | yes, sha256 `b7d5fef5…` for `plans/prototype/index.html` |
| Live `style.css` matches repo HEAD | yes, sha256 `517c8a93…` |
| Project count | 28 sections, plus a `00 landing` row in the index |
| Page height at 1440×900 | 18,810 CSS px, single scroll, no chapter separators besides rules |
| DOM nodes | 979 |
| Initial transfer at 1440×900 | ~1,034 KB, of which `bullet.jpg` 282 KB and `brightwick.jpg` 308 KB |
| Fonts | Hack regular + bold woff2, 104 KB + 106 KB |
| Lighthouse desktop, run 1 | Accessibility 94 · Best Practices 100 · SEO 100 · Agentic Browsing 50 |
| Lighthouse desktop, run 2 | Accessibility 98 · Best Practices 96 · SEO 90 · Agentic 100 (run-to-run variance; no performance category in this runner) |
| Horizontal overflow at 320 px | none (scrollWidth 320) |

Design tokens as shipped:

| Token | Value |
| --- | --- |
| `--ground` | `#0a0a0a` |
| `--surface` | `#131211` |
| `--rule` | `#343230` |
| `--red` | `#ea2a43` |
| `--red-text` | `#ff4258` (`catalog.css` overrides to `#ff6173`) |
| `--ink` | `#f4f2ee` |
| `--body` | `#a8a5a0` (`catalog.css` overrides to `#bdb8b2`) |
| Type | `Hack, monospace`, weights 400 and 700 only, line-height 1.7 at ~15–17 px |

Layout breakpoints:

| Width | Index (`.toc`) behavior |
| --- | --- |
| < 640 px | off-canvas drawer, opened by a fixed "28 projects" button; each row is a `border-top` line |
| 640–899 px | in flow, 2 columns |
| 900–1920 px | in flow, 3 columns, column flow, 10 rows |
| > 1920 px | fixed sidebar in the left margin, one tall column, see-through rows |

Observed behavior and issues already confirmed on the live site:

1. The floating FPS badge (`60 FPS`, top right) overlaps the mobile index
   drawer: it sits over the drawer's first row ("00 landing · Hero view") in
   screenshot 06, and over project content in screenshot 08.
2. On a phone, the "28 projects" button and the FPS badge stack in the top
   right, so the masthead area reads as two competing floating chips.
3. Automated accessibility failures (Lighthouse/axe):
   `aria-prohibited-attr` on the burst demo's `div.shot` (`aria-label` on a
   plain div), low contrast 3.97:1 for `#77736d` code comments on `#131211`,
   `label-content-name-mismatch` on Brightwick's `button.seat` ("Walk as
   Kevin" vs visible "Kevin 3 playing"), and a missing `<main>` landmark.
4. Every project row carries an `↑ Index` link on desktop but not on phone,
   and the index only appears as a chip on narrow screens too.
5. The hero is `min-height: 100svh` in `style.css` but `min-height: auto` in
   `catalog.css` (the later file wins), so the first project starts right below
   the nav.
6. Two large JPEG previews are `loading="lazy"` yet land in the initial
   ~1 MB transfer at 1440×900.
7. Desktop (mouse) disables text selection page-wide so the fluid canvas gets
   the drag.

## Files to attach for context

Folder: `/tmp/web-handoff-bs-ux`

1. `01-bloodstack-ux-prompt.md` — this prompt.
2. `02-hero-desktop.jpg` — hero, index and first five rows at 1440×900.
3. `03-project-bullet-desktop.jpg` — a project row with a live WebGL demo and
   the `:target` red outline state.
4. `04-project-bps-desktop.jpg` — the most data-dense demo (tabs, chart, bars,
   status line).
5. `05-hero-mobile.jpg` — 390×844 masthead and the first project.
6. `06-toc-mobile-overlap.jpg` — index drawer open, FPS badge overlapping row 00.
7. `07-hero-widescreen.jpg` — 2560×1440 with the fixed sidebar index.
8. `08-bps-mobile.jpg` — dense demo at 390×844, FPS badge over content.
9. `09-style.css` — base styling and tokens.
10. `10-catalog.css` — later overrides, breakpoints, index and phone rules.

## What to check while you look

- Read the live page yourself (not only the screenshots), at ~1440, ~390 and
  ~2560 px, with the index open and closed, plus keyboard-only tabbing and one
  reduced-motion pass.
- Check the current WCAG 2.2 wording for contrast and target size, and the
  current Lighthouse/axe rule docs, citing the URL and the date you read it.
- If you cite a font, spacing, or contrast number, say where it comes from, and
  mark anything you could not verify as unverified.

## Ask

2. List 8–12 findings. For each: severity (blocker / high / medium / low), the
   screen and viewport, the evidence (measured number, screenshot, or WCAG
   criterion), and the concrete fix in CSS or markup terms (property and value,
   max ~3 lines of example CSS).
3. Rank them for Kevin by impact per hour of work, and name the 3 to do first.
4. Name one thing that looks like a problem but should not be changed, and why.
5. Give a single highest-leverage styling change for the 900–1920 px desktop
   range, where the index currently competes with the projects for attention.
6. If a finding depends on a number that should have been measured differently,
   say so rather than asserting a preference.

## Falsifier

Which single measured number in this prompt, if wrong on the live site today,
would overturn your top recommendation?
