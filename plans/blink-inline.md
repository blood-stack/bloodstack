# Blink inline embed

Mount Blink's real viewer inside the catalog's `#blink` section instead of a hand-made card.
Keep `/blink/` as the standalone, shareable page and one source of truth for preview logic.

- [x] Reproduce: `#blink` rendered a static Bullet image and an output toggle; it could not take a URL or compare platforms.
- [x] Extract the viewer from `blink/index.html` into `blink/viewer.js` and `blink/viewer.css`.
- [x] Mount the same module inline with `blink/inline.js`; the section keeps `Open Blink ↗` pointing at `/blink/`.
- [x] Let the local static test server resolve `/bullet/`, so the inline default preview loads automatically.
- [x] Update Node tests and the browser catalog check; run `node --test` and `node plans/prototype-checks/catalog.mjs`.

## Decisions

- One shared ES module, not a filesystem symlink: Vercel serves static files as-is, and a symlink would either break the build or duplicate the viewer again. `blink/viewer.js` is the symlink in effect: both pages import it.
- No iframe: the section would otherwise repeat the page header and shell and load a nested document.
- Markup is built by the module so the two mounts cannot drift. The standalone page keeps its own brand shell.

## Verification

- `node --test plans/prototype-checks/*.test.mjs tests/*.test.mjs`: all pass except the pre-existing Bullet WebAssembly state test (`bullet.test.mjs` expects `[2,4,4]`, local build returns `[2,5,4]`); unchanged files.
- `node plans/prototype-checks/catalog.mjs`: passes at 320 and 1920 px, including the inline card, tab switch and audit list.
- Chrome screenshots at 375 and 1280 px show the inline form, tabs, Slack card, image and audit without horizontal overflow; the standalone page still loads Bullet and navigates tabs.

## Risks and rollback

- Inline and standalone now share behaviour: a change to `blink/viewer.js` alters both. Tests cover both mounts.
- External previews still need the Vercel `/api/blink` function; the local server lacks it. Unchanged from before.
- Revert this change to restore the static mock; `/blink/` returns to its self-contained page.
