# Landing hero in the project index

Give the drawer, inline index and sidebar a first link to the existing
`#top` header. Keep the 21 numbered demos and their order unchanged.

- [x] Check the shared navigation and preserve the nine untracked assets and notes.
- [x] Prove the missing destination in the static inventory and add Chrome coverage.
- [x] Add the same-tab link before the project list and document the return trip.
- [x] Verify layout, focus and history.

Use native fragments and the existing drawer and selection handlers. The
page defaults to new tabs, so check the document survives the jump. The
project count comes from the ordered list. Revert this change to roll back.

Run `node --test plans/prototype-checks/*.test.mjs tests/*.test.mjs` and the
`sidebar.mjs`, `demos.mjs` and `catalog.mjs` checks in `plans/prototype-checks/`.
In Chrome, go from BMOI to landing and back. Check that the drawer closes,
the hero receives focus and Bullet remains project 01.

Before adding the link, `node --test plans/prototype-checks/inventory.test.mjs`
exited 1. The first link was Bullet and the expected `#top` was absent.

All 28 Node tests and the three Chrome checks above exited 0. The existing
counter renders landing as 00 and leaves the three columns of seven intact.
The phone URL returned HTTP 200 with identical HTML. At 390 px in an
[isolated Chrome session](../docs/postmortem/2026-12-28-landing-check.md),
the drawer closed and Back restored BMOI. Reviewed the 1280 px inline view.
Vercel reports the Git connection on main. After pushing, match the Ready
deployment to the commit and confirm the live link at bloodstack.dev.
