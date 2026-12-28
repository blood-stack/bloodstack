# Play Brightwick on Bloodstack

Feature brightwick first, preserving the relative order of existing entries. Load the production game on request so the WebGL demo does not compete with the fluid on initial load. Keep a direct link for visitors who prefer a full tab.

- [x] Prove the old index and game controls fail the updated checks.
- [x] Add the 19th project, update the index layout, metadata and docs. Test desktop and touch input, closing the game, direct links and overflow.
- [x] Check the static directory and release scope. The game poster is the only new public file.

Closing the game discards progress. No state is stored. Revert the feature commit to remove the embed and restore the previous catalog.

## Verification

The initial inventory check found Bloodstack in slot three and the game control was absent. After implementation all 20 Node tests passed. Chrome passed catalog, sidebar, demos, Hack, selection, wheel and waves. The [frame checks](../docs/postmortem/2026-12-27-brightwick-embed.md) cover focus and viewport positioning. The tailnet preview returned 200 and played the live game with desktop and emulated touch controls.

Delivery milestone `feat: embed Brightwick in the Bloodstack showcase`. Vercel's repository search did not list the site. Publish only the committed static tree and routing file, verify the production SHA and compare all files. Repeat the controls check on the public fragment.

## Character introduction

- [x] Introduce Kevin, his wife Helen, Harry Pawter the teddy bear and Filippe the seal beside the existing game. The character check failed before the copy change and passed afterward. All 20 Node tests passed.

For release, compare the live page with the committed HTML after deploying the static site. The game and controls are unchanged.

## First position

- [x] Move brightwick to slot 01 in the lead, index and demos. Keep bvid and bond next. The inventory check caught the old order before the change. All 20 tests and Chrome catalog and sidebar checks passed afterward. All 19 project bodies match the prior revision apart from numbering.

Verify the deployed HTML against the commit. Revert the reorder commit to restore third position.
