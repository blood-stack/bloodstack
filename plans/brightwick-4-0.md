# Feature Brightwick 4.0

Refresh Brightwick’s existing second slot with a real Wisteria drawing room capture, a room tip and a link to the playable release. Preserve the featured order, shared card, game routing and all unrelated edits, including docs/discord-profile.md. Revert just this change if the listing regresses.

- [x] Verify the public main branch, blood-home deployment and Brightwick rewrite. Capture the existing catalog card audit.
- [x] Compare the current entry against the 4.0 release and replace its courtyard thumbnail and text.
- [x] Run node plans/prototype-checks/inventory.test.mjs, check the local page and thumbnail, and prepare the production checks.

The previous listing failed the 4.0 and fireplace check. The new listing passed, the JPEG matched the game guide and both inventory tests passed. Chrome showed all four family members, OVO and the drawing room tip. The tailnet returned HTTP 200. After the catalog commit, compare the production JPEG and check that Play opens the tagged game.
