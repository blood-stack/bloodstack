# Feature Brightwick 4.3

Show the living room dance from Brightwick v4.3.0 (0a5f47f) in the existing second game slot. Preserve the project order, old poster for cached pages and unrelated profile edits.

- [x] Confirm the game rewrite, prior listing and poster dimensions.
- [x] Check the poster URL, game name and instructions. Refresh the WebP from the tagged image.
- [x] Run inventory and catalog checks. Compare production with the release files after publishing.

Rollback by reverting this listing independently of the game.

The updated poster assertion rejected the 4.2 URL. The new 1280 × 640 WebP is 74,366 bytes. The two inventory tests and the catalog checks at 320 and 1920 px passed, including reduced motion and WebGL fallback. No routing or featured order changes.
