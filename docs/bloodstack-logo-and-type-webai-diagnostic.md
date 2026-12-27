# Choose the bloodstack wordmark type and a realistic, interactive blood logo

Paste this file as the prompt and attach the nine files copied beside it as
`02`-`10`. The images are evidence: the dim fluid is what the logo must match,
and `04`, `05`, `06` and `10` show the current flat artwork.

## Question

1. Which single typeface should the `bloodstack` wordmark use so it reads as the
   same material as the dim ruby fluid behind the page, yet stays bright and
   clearly legible at hero size and in small text? Rank three candidates and
   name one winner, with licence and source URL.
2. Which concrete construction and animation approach gives a more realistic
   blood logo that moves like the fluid, runs at full brightness, and answers
   the pointer the way the background does, inside this page's plain
   HTML/CSS/JS + WebAssembly stack?

Current state: the wordmark is hand-drawn vector art on a 1-unit pixel grid
(`04`), filled cream `#f8f2e9`; the symbol is a flat red droplet with a cut-out
`b` and two stacked chevrons, `#f51f40`. The `h1` gets one static SVG
displacement filter (turbulence 0.025/0.0325, scale 1.9): wobbly, not animated.
The symbol has no highlight, reflection or pointer response. The owner wants the
logo to stop looking like a sticker and to feel like the same liquid.

## Constraints

- Audience: senior engineers, terminal users and people evaluating Blood.
  Tone is printed, terse, red-on-black; it may not look like a game or an
  energy-drink brand.
- Plain HTML, CSS and modules only. No framework, bundler or npm build. The
  existing page ships a 66 kB Blood-authored fluid simulation (`fluid.wasm`,
  24 kB gzipped) and a small WebGL2 renderer in `07`.
- The fluid stays dim. Owner's words: dim and "not gross". It is drawn at
  `opacity: .55`. `05` is the page's own accent red `#ea2a43`; links are
  `#ff4258`.
- Logo must hold at `clamp(280px, 66vw, 880px)` wide, aspect 740:184, and still
  work as a 16/32 px favicon and a 512 px touch icon (`05`, `06`).
- Must not pass for the official Blood site. The parent Blood Labs lockup in `10`
  is a flat geometric beaker+text mark; a more realistic bloodstack mark must
  not make the two look like the same brand or the same organisation.
- Interactivity rules copied from the background (`07`): pointer move stirs,
  drag applies velocity clamped ±40, press over 200 ms pulls the fluid together,
  a click or tap splashes 18 drops, touch taps count only on lift so scrolling
  still works, and `prefers-reduced-motion: reduce` renders one still frame.
  The fluid canvas is `pointer-events: none` and listens on `window`; links and
  text selection keep working. Any logo animation must inherit those rules and
  must not swallow hero link clicks, scroll or text selection.
- Accessibility: the wordmark keeps real text (or an `aria-label` plus the
  heading text); no photosensitive flicker above 3 Hz; large-logo contrast at
  least 3:1, text at least 4.5:1; motion is decorative and optional.
- Fonts must be SIL OFL or otherwise free to self-host as woff2. Name the licence
  and give a source URL. No paid, trial, "free for personal use" or CDN-locked
  faces. Existing self-hosted families are OpenMono Kinky 400 (body),
  OpenMono Brand 700 (stamps) and OpenMono Cond 500 (headings), all OFL; Anton
  is declared in CSS but unused. Keep the body/heading stack or change it only
  with a stated reason.
- Budget: the whole page currently runs the fluid simulation and demos at
  60 fps. A logo effect may add at most about 1-2 ms per frame on a mid-range
  phone and should add no more than roughly 30-50 kB gzipped. If the honest
  answer is cheaper, say so.
- Verify every external claim (font availability, licence, browser support,
  technique performance) on the web and cite the URL with the date read. Mark
  gaps unverified; never fill them from memory.

## Current setup, measured 2026-12-27 11:24 EST

| Item | Measured value |
|---|---|
| Page | `blood.kevin-mok.com`, plain static page, ~865 lines across HTML/CSS/JS |
| Fluid simulation | Blood `airlock` compiled to wasm (65,698 bytes, 24,199 gzipped), 896 x 416 sim, 1,536 drops (7,680 grains) desktop / 1,024 drops phone, 4 px cell field, WebGL2 points + fullscreen film pass |
| Background opacity | `#fluid { opacity: .55 }` |
| Fluid base colour | `vec3(.97, .037, .114)` ≈ `#f7091d`, darkest under light |
| Fluid specular peak | mixed to `vec3(1., .52, .52)` ≈ `#ff8585` |
| Fluid wetness | `smoothstep(.035, .32, alpha)`; gloss `smoothstep(.735, 1.16, lit.a)` |
| Fluid light model | four anisotropic `shine` lobes + sun term + rim, alpha `=.1 + .87*ruby + .42*spec` |
| Interaction timing | 200 ms hold threshold, pointer velocity clamp ±40 sim px, 18-drop splash |
| Dim fluid over ground | `#f7091d` at 55% over `#0a0a0a` ≈ `#8c0914`; specular at 55% ≈ `#914e4e` |
| Contrast: logo red `#f51f40` | 4.86:1 on ground; only 2.38:1 on the dim fluid |
| Contrast: wordmark cream `#f8f2e9` | 17.79:1 on ground; 8.72:1 on the dim fluid |
| Contrast: specular `#ff8585` on dim fluid | 4.13:1 |
| Contrast: ink `#f4f2ee`, page red `#ea2a43`, link red `#ff4258` on ground | 17.71:1, 4.63:1, 5.82:1 |
| Current wordmark treatment | vector paths, 1-unit bitmap-style letterforms scaled 9.3 x 10, cream fill, static turbulence displacement |
| Existing type | OpenMono Kinky 400 / Brand 700 / Cond 500; Anton loaded, unused |
| Sizes | body `clamp(15px, 14px + .25vw, 17px)`, line-height 1.7; section h2 34 px / 1.1 |
| Logo sizes | hero 280-880 px wide; favicon 16 px; touch icon 512 px |
| Logo aspect | 740 : 184 ≈ 4.02 : 1; symbol ≈ 170 x 186 |

The key measured fact: the current red symbol loses contrast exactly where it
sits, over the dim fluid (2.38:1), while the cream wordmark carries the reading.
Any "match the blood" move has to add luminance or edge definition, not just
more red.

## Files to attach for context

Attachment directory: `/tmp/opencode/web-handoff-bloodstack-logo-t241sF`

- `01-bloodstack-logo-and-type-webai-diagnostic.md` — this prompt.
- `02-desktop-hero-current.png` — 1440 x 900 live page hero: dim fluid, cream
  wordmark, red droplet, body copy; shows how much the logo competes today.
- `03-phone-hero-current.png` — portrait hero, where the fluid turns a quarter
  turn and the logo sits near minimum size.
- `04-bloodstack-logo.svg` — current logo art: exact droplet path, chevrons and
  pixel-grid wordmark. The type must sit beside or replace this.
- `05-bloodstack-favicon.svg` — the same mark simplified to 16 px; shows what
  detail survives at small size.
- `06-bloodstack-touch-icon.png` — 512 x 512 droplet icon, high-resolution flat
  colour; the best view of the symbol's silhouette.
- `07-background-fluid.js` — exact shader lighting, wetness and gloss terms, the
  renderer, and the full interaction contract a logo effect must copy.
- `08-page-style.css` — all `@font-face` rules, colour tokens, logo size ramp,
  the static `#ink` filter hookup, and the 55% opacity.
- `09-page-hero.html` — hero markup, inline filter definitions, and how the logo
  and lead sentence are structured.
- `10-blood-labs-brand.svg` — parent Blood Labs lockup: the flat geometric mark
  the new logo must not be confused with.

## What to calculate

1. A contrast and legibility matrix for the recommended wordmark colour and
   treatment over three backgrounds: ground `#0a0a0a`, dim fluid `#8c0914`, and
   specular patch `#914e4e`. Include the hero at 280 px and the favicon at 16 px.
2. For each typeface candidate: stroke-contrast class, terminal shape, counter
   openness, width, x-height, and whether those features survive being filled,
   blurred, displaced or specular-highlighted. State what makes it read as wet
   metal or wet blood without becoming illegible.
3. Frame and memory cost for the proposed logo animation: draw calls, texture
   memory, vertex count, per-frame CPU vs GPU work, on the page's existing
   hidden-tab and reduced-motion paths. Compare against a do-nothing baseline.
4. Whether the lighting of the logo can reuse the exact shader terms in `07`
   (four shine lobes, sun, rim, wet alpha) and what changes if it is drawn at
   full alpha instead of 55%.
5. The licence and hosting path for each recommended font, checked live.

## Ask

1. The winning typeface plus two rejected candidates, one line each, with
   licence, source URL, date read, and the letterform reasons.
2. The exact wordmark spec: live text or vector art, case, weight, tracking,
   fill/outline/highlight, colour values, size ramp for hero / h2 / nav, and
   how the printed pixel feel survives.
3. One recommended logo construction and animation approach. Say what is
   animated (surface flow, wet specular sweep, wobble, droplets), which geometry
   it lives in, how it reach full brightness over dim fluid without a sticker
   halo or a glare blob, and how pointer move / drag / hold / tap map onto it,
   including the touch and reduced-motion rules.
4. The fallback chain: static SVG, still hero frame, reduced-motion, low-power
   device, canvas/webgl unavailable. What the logo looks like at each step.
5. A concrete implementation plan against `07`, `08`, `09`: files to add or
   change, shader/mask strategy, uniforms, kB budget, and the two or three demo
   checks that prove it works on a Pixel 9 and a desktop browser.
6. The strongest reason to keep the current logo as-is, and when that wins.
7. Which single measured number or assumption, if wrong, would make your pick
   fail?

## Reuse boundaries

This snapshot is specific to the bloodstack branding decision at 2026-12-27.
If the logo or fluid changes, append a dated measurement section rather than
overwriting older numbers. A different decision (for example a print or
merchandise mark) needs a new document.
