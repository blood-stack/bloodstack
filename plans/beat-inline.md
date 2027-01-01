# Beat inline heatmap

Slug: `beat-inline`. Scope: the `#beat` section of `bloodstack.dev`.

## Goal

Replace the static Beat screenshot with the live calendar: type a GitHub
username in the section and read that account's last 365 days without leaving
the catalog. Keep `/beat/` unchanged as the full experience.

## Decisions

- Frame the real `/beat/?embed` page instead of copying its renderer: one
  implementation, one WASM build, one snapshot.
- Iframe is fine here; the catalog already frames WebAssembly pages for Bullet
  and Brightwick and closes them with a control. Beat's frame differs in that it
  stays open and sizes itself.
- The section owns the username field, `beat/inline.js` builds it, and the frame
  reports `{type: 'beat-embed-height', height}` so the box fits the calendar at
  every width.
- First load waits for `IntersectionObserver` with a 400 px margin: the page
  compiles 663 KB of WebAssembly only once the section is in reach.
- Keep the edition, GitHub source and index links; the tweet-length pitch gains
  one line that says the heatmap is the live page.

## Steps

- [x] Add `plans/prototype/beat/inline.js` and `inline.css`.
- [x] Link both from the catalog and replace the card image with
      `<div class="beat-viewer" data-beat>`.
- [x] Extend `plans/prototype-checks/catalog.mjs` with the frame, username and
      height assertions.
- [x] Copy the release with Beat's `scripts/publish.mjs`, commit, push and
      verify the live section.

## Verification evidence

- `node plans/prototype-checks/catalog.mjs` → `320 ✓`, `1920 ✓`, `✓ WebGL
  fallback`; the check stubs `/beat/?embed`, asserts the lazy frame, the 222 px
  height message and the account swap to `#octocat`.
- `node --test plans/prototype-checks/*.test.mjs tests/*.test.mjs` → 49 of 50
  pass; the one failure is `tests/project-links.test.mjs` (the `burn` entry
  missing from the `vercel.json` project regex), untouched by this change.
- Chrome against a local static server: frame height 568 px at 1280 and 423 px
  at 390, 365 cells, no horizontal overflow, no page errors; `octocat` reloads
  the framed account.
- Live after deploy: `https://bloodstack.dev/#beat` frames
  `/beat/?embed=1#Kevin-Mok` at 568 px (1280) and 423 px (390); typing `octocat`
  swaps the account. `node scripts/publish.mjs --verify` reports all 32 release
  files byte-identical live.

## Risks and rollback

- The frame adds a nested document and 663 KB of WASM on first scroll. Lazy
  loading keeps it out of the hero paint.
- Beat's live page must keep `?embed` support; publishing the release copies
  `index.html`, `activity.js` and `activity.css` together, and the live
  `publish.mjs --verify` byte check catches a drift.
- Revert to the screenshot by restoring the section markup; `/beat/` is
  unaffected.
