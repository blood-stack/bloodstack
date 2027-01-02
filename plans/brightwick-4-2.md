# Feature Brightwick 4.2

Refresh the second game slot with the tagged Break release and a WebP of the in-game card. Keep the other projects, featured order, shared site preview, gallery, styling and routing unchanged. Preserve unrelated edits, including the Discord profile document.

- [x] Confirm the main branch, blood-home deployment, live card and Brightwick rewrite.
- [x] Check the new poster URL and version, update the guide, directions and poster, and verify the layout on narrow and wide screens.
- [x] Run the inventory and catalog checks. Compare the live poster and launch the tagged game after the push.

Revert the listing commit alone if needed. Retain the previous poster for cached pages.

The updated URL assertion failed against brightwick-4.0.webp. The new 1280 × 640 poster is a 67,794-byte WebP from the Brightwick v4.2.0 release image. The original game commit is 80068a3. The game passed the 143-file comparison on both public routes. The poster has a new URL to avoid cached artwork. No change to the site preview or featured order.

`node plans/prototype-checks/inventory.test.mjs` and `node plans/prototype-checks/catalog.mjs` exited 0, including 320 and 1920 px interactions, reduced motion, fit and fallback. Milestone `chore: feature the Brightwick 4.2 breakdance`. After pushing, verify blood-home for this commit, compare the deployed poster and test Play, Break and Close.
