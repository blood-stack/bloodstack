# Publish Beat

Serve the sibling Beat release at /beat/ and append its real example to the catalog.
Keep the first three projects and every existing edition in place. Preserve the
unrelated profile edit, untracked assets and draft documents.

- [x] Confirm the absent route and inventory fail the focused Node tests.
- [x] Add a slash redirect, catalog entry, README and inventory record.
- [x] Copy the tested release, regenerate the social card and run the site suite.
- [x] Verify the production redirect, assets, PNG download and featured order.

Use the sibling Beat checkout for source changes. The catalog review checks
the project count, deployment checks compare bytes. Revert this release to
remove the route and restore the earlier card.

`node scripts/publish.mjs` in Beat passed 13 Blood tests and the independent
PNG checks. `node scripts/social-preview.mjs` refreshed both copies.
`node --test plans/prototype-checks/{beat,inventory,links,toc}.test.mjs tests/project-links.test.mjs`
passed 8/8. `node plans/prototype-checks/catalog.mjs` passed at 320 and 1920.
The wider suite's two pre-existing failures reproduce on 70f5cf9.
See [release checks](../docs/postmortem/2026-12-31-beat-site-checks.md).
The Git connection targets blood-stack/bloodstack main. After the release
commit, run `node scripts/publish.mjs --verify` and the Chrome check from Beat.

## Production evidence

Vercel reported READY for 445025e on main. The slash redirect and all ten
files matched Beat 88e2f3f via `node scripts/publish.mjs --verify`. Chrome
downloaded exactly the preview bytes for Kevin-Mok at 390 px and octocat
at 1280 px. The public index and social card matched the local copies.
Blink read the 1920 × 1080 image and the 29-project site card. Bullet,
Brightwick and bvid remain first. No physical handset was used.

The sidebar check failed on the former last entry at all three widths.
It now uses the inventory and verifies the final link, arrival and return.
`node plans/prototype-checks/sidebar.mjs` passed at 320, 1440 and 2000 px.
The follow-up changes only the check, this record and the manual smoke guide.

## Animated release

- [x] Copy the 17 assets from Beat c341d7a with its licenses and four-second sample.
- [x] Confirm the source gate passed 15 tests and Chrome exported 240 frames at 60 fps.

The existing route and order remain unchanged. Verify the deployed release
using Beat's publish --verify and Chrome scripts. Reverting this commit
restores the original static poster release.

## Film and prompt

- [x] Ship Beat 607dcd1 with the 14-second example and local coding-agent prompt.
- [x] Check 840 decoded frames and eight route, inventory and link tests.

No server handlers or new routes. Compare 19 live assets after deployment.
Revert this change to restore the loop-only page.

- [x] Publish the original MP4 beside the prompt. Resolve Git LFS pointers during the static build and verify the SHA-256. Revert this release to restore the compressed film.

- [x] Ship the 5,662 contribution thumbnail for video and social previews.

- [x] Enable one-time highlight autoplay when half visible with reduced motion respected.

- [x] Publish the seven-second 2× cut on both Beat pages with the 14-second LFS original available for download. Check all 22 assets after deployment.
