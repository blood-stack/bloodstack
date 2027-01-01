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
- [ ] Copy the release with Beat's `scripts/publish.mjs`, commit, push and
      verify the live section.

## Verification

- `node plans/prototype-checks/catalog.mjs` → passes at 320 and 1920 px.
- Chrome screenshots at 375 and 1280 px show the frame, the calendar and no
  horizontal overflow.
- Live: `https://bloodstack.dev/#beat` frames `/beat/?embed=1#Kevin-Mok`, and a
  typed handle reloads that account.

## Risks and rollback

- The frame adds a nested document and 663 KB of WASM on first scroll. Lazy
  loading keeps it out of the hero paint.
- Beat's live page must keep `?embed` support; publishing the release copies
  `index.html`, `activity.js` and `activity.css` together, and the live
  `publish.mjs --verify` byte check catches a drift.
- Revert to the screenshot by restoring the section markup; `/beat/` is
  unaffected.
