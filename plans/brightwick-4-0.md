# Feature Brightwick 4.0

Refresh Brightwick’s existing second slot with a real Wisteria drawing room capture, a room tip and a link to the playable release. Preserve the featured order, shared card, game routing and all unrelated edits, including docs/discord-profile.md. Revert just this change if the listing regresses.

- [x] Verify the public main branch, blood-home deployment and Brightwick rewrite. Capture the existing catalog card audit.
- [x] Compare the current entry against the 4.0 release and replace its courtyard thumbnail and text.
- [x] Run node plans/prototype-checks/inventory.test.mjs, check the local page and thumbnail, and prepare the production checks.

The previous listing failed the 4.0 and fireplace check. The new listing passed, the JPEG matched the game guide and both inventory tests passed. Chrome showed all four family members, OVO and the drawing room tip. The tailnet returned HTTP 200. After the catalog commit, compare the production JPEG and check that Play opens the tagged game.

## Update the embedded game preview

The JPEG reached production and Play opened 4.0.0. The poster still used the gallery URL and its label covered the family. Use the branded drawing room from Brightwick’s release card at a separate, versioned URL. Keep the gallery JPEG, Bullet, game routing, site card and unrelated local work unchanged. Revert this follow-up alone to restore the earlier poster.

- [x] Check the poster and Play label in `node plans/prototype-checks/catalog.mjs`. The old filename failed the new check. Both 320 and 1920 px passed after the change, including touch, keyboard and focus return.
- [x] Encode the 4.0 release PNG as a 77,502-byte WebP and put Play below it. Chrome showed the complete family at 390 and 1280 px on the tailnet. Inventory and Blink passed 15/15. The broader run passed 42/49 with [seven existing Bullet failures](../docs/postmortem/2027-01-01-brightwick-preview-checks.md).

After deploying this commit, compare the live WebP with the checked-in file, repeat both Blink audits and check Play, room 11 and Close at `/#brightwick`.
