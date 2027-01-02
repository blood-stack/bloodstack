# Add the four unlisted public Blood projects

The showlist lists 32 projects. The `blood-stack` organisation has 40
repositories: 39 projects plus `.github`. Four public projects are missing
from the showcase: `bpdf`, `bskills`, `bspotify` and `blunge`. Private
`b2fa`, `bespoke` and `bxyt` stay off the public page by decision.

## Scope and decisions

- Add sections 33-36: `bpdf` (Documents), `bskills` (Agent), `bspotify`
  (Music) and `blunge` (Game).
- Every new section gets a real interaction, not a card: the bpdf pipeline
  cards, the bskills citation picker, the bspotify heard-clock and the real
  `blunge` game hosted at `/blunge/`.
- Update the six count strings, the TOC, the inventory list and the short
  links so `/#bpdf`, `/#bskills`, `/#bspotify` and `/blunge/` resolve.
- Leave the featured three (`bullet`, `brightwick`, `bvid`) and their lead
  links unchanged.

## Steps

- [x] Copy `blunge/dist/index.html` to `plans/prototype/blunge/` and its
      `bench/desktop.png` poster to `plans/prototype/blunge.jpg`
- [x] Add four sections, four TOC rows and the 36-project counts
- [x] Add the three new catalog interactions and their CSS
- [x] Add `/blunge/` and the three short links to `vercel.json`
- [x] Extend `inventory.test.mjs`, `catalog.mjs` and `README.md`
- [x] Run Node tests, `catalog.mjs`, `demos.mjs`, `sidebar.mjs`
- [x] Regenerate the social card at 36 projects, audit with Blink
- [x] Commit, push, verify the live sections and card bytes

## Evidence

- `node --test plans/prototype-checks/*.test.mjs`: 35 pass, 0 fail.
- `catalog.mjs` at 320 and 1920 px plus the WebGL fallback: pass, with the new
  bpdf, bskills, bspotify and blunge checks inside.
- `demos.mjs` (nine touch interactions) and `sidebar.mjs` (desk, widescreen,
  phone) pass.
- The TOC needed 12 rows per column at 900-1920 px for 36 entries; it had 11
  and had started a fourth column.
- `fps-tuning.test.mjs` was stale against the published Bullet runtime
  (`qualityControl` returns a level number now); it was rewritten to the
  shipped contract, matching `bullet/tests/runtime.mjs`.
- `scripts/blunge-page.mjs` copies the game page and adds only the preview
  tags; `--check` passes against the committed copy. The 1280x640 card is the
  real arena capture, cropped, not drawn.
- Live: `/#bpdf`, `/#bskills`, `/#bspotify` and `/#blunge` exist, `/blunge`
  returns 307 to `/blunge/`, the page serves 98442 bytes, and
  `social-preview.png` on the apex is byte-identical to the committed card.

## Facts used

- bpdf: 12 merged core cards (`filters`, `tokens`, `encodings`, `cff`,
  `cmap`, `paint`, `type1`, `truetype`, `colour`, `pictures`, `fonts`), test
  line `PASS core passed=129`; interpreter, renderer, text, CLI and window
  are the plan's remaining waves.
- bskills: nine skills under `skills/`; every cited path is in
  `references/evidence-map.md`.
- bspotify: README table, "seven seconds heard in seventeen"; a replayed
  event must leave the total unchanged.
- blunge: `dist/index.html` is 97,631 bytes with no external request.
