# Add bnoti to the showcase

`bnoti` is published at https://github.com/blood-stack/bnoti. The catalog gains
its 30th section so the site and the repository agree on what exists.

## Scope and decisions

- Add `bnoti` after `beat`; keep the featured three (bullet, brightwick, bvid)
  and every existing fragment ID unchanged.
- The sample redraws dunst's popup look with sample notes. It never touches the
  notification bus, and the limit line says so.
- Desktop / Simulation edition `30`, source link
  `https://github.com/blood-stack/bnoti`.
- Counts in the title, description, og:description, lead, TOC count, TOC label,
  README and smoke tests move from 29 to 30 in one change.

## Progress

- [x] Inventory: `projects` gains `bnoti`; the test pins the new edition, order
  and source link.
- [x] Section, TOC row, lab styles and controls; `catalog.js` keeps state in the
  buttons so keyboard and touch agree.
- [x] `vercel.json` short-link list gains `bnoti` in sorted position.
- [x] README, smoke tests and the pre-existing plan counts.
- [x] `node scripts/social-preview.mjs` reruns the header and captions the card
  from the index count.

## Evidence

- `node plans/prototype-checks/inventory.test.mjs` and
  `tests/project-links.test.mjs` pass.
- `node catalog.mjs` exits 0 at 320 and 1920 px, no horizontal overflow.
- `node demos.mjs` passes nine interactions; a Chrome pass sends five notes,
  closes all, pauses two and resumes them.
- `node sidebar.mjs` reaches the last drawer entry (`bnoti`) and returns.
- Pre-existing failures, reproduced on a clean `HEAD` archive and left alone:
  `bullet.test.mjs` (WASM version 5 vs 4) and `blink.test.mjs` (viewer string).

## Risks

- Deploy is live. Revert this commit as a unit to drop the section, the counts
  and the card together.
- The Kevin-Mok profile README still reads 28 projects; that refresh is separate.
