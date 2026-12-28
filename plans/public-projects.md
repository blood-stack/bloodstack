# Expand Bloodstack to 28 projects

Visitors can navigate every published project in this collection, try a sample or open the live site, and see what Kevin Mok contributed.

## Scope and decisions

Start at cdd1f4e. Preserve all existing fragment IDs, relative order, the first three links and the final bmoi entry. Leave untracked assets and diagnostic documents alone. Exclude unpublished work, upstream-only checkouts, profile metadata and documentation. Count the BloodDisk fork once for the MTP fix in f71ce29 and credit TibixDev. Blink links to the public browser tool. Keep Boutme's portfolio redirect and standalone games intact. Use local samples without accessing real files, terminals or clipboards.

## Progress

- [x] Compare the 21 sections to published work and confirm the Vercel Git connection on main.
- [x] Specify the new inventory, destinations, interactions and desktop columns in the existing checks. Both inventory.test.mjs and catalog.mjs exited 1 on the seven missing entries. Inventory and short-link checks then passed (3/3).
- [x] Extend the HTML index and sections, lab styles and controls, short links, README, smoke tests and preview card.
- [x] Verify Chrome layout and interaction, routing, image parity and release contents.

## Review and delivery

Run `node --test plans/prototype-checks/*.test.mjs tests/*.test.mjs`, then run catalog.mjs, sidebar.mjs and demos.mjs with Node from plans/prototype-checks. Check the new samples twice, narrow drawer and last link, three desktop columns and sticky sidebar. See [manual checks](../docs/smoke-tests.md). Risk areas include stale numbering, oversized output and redirects masking standalone pages. Verify the production SHA, project destinations and live preview metadata. Revert the catalog commit as a unit to restore the previous index.

## Release evidence

- All 28 Node tests passed. The Chrome catalog, sidebar and original nine demo scripts exited 0. Chrome found no horizontal overflow at 12 widths from 320 through 1921 px. The 2000 px sidebar reached bmoi and returned to the landing page.
- Over the tailnet, Chrome reached and focused each of the 28 index targets at 390 and 1440 px. Each new sample changed and returned to its initial state. See the [focus check](../docs/postmortem/2026-12-28-catalog-focus.md). Mobile checks used emulation.
- The original public link audit showed 21 entries. Running `node scripts/social-preview.mjs` produced identical 1280 × 640 cards with 28 in both the heading and caption. The generator now counts the index entries.
- Release milestone `feat: expand Bloodstack to 28 published projects`. After pushing main, compare the Vercel production SHA and live files, check both slash forms and repeat the five-platform Blink audit.
