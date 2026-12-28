# Serve Bullet from Bloodstack

Publish the complete playable build at /bullet. Test the directory redirect, copy the verified release, check production against Git and leave the homepage and Brightwick unchanged.

- [x] Confirm baseline. Main 57611ba, public blood-stack/bloodstack-site behind the existing origin URL, Vercel blood-home, production /bullet returned 404. Preserve nine unrelated untracked assets and docs.
- [x] Add a failing check for the redirect, module graph and compiled WebAssembly.
- [x] Publish the game in plans/prototype/bullet with relative asset links. Add a temporary slash redirect to Vercel and the preview.
- [x] Run node --test plans/prototype-checks/*.test.mjs and exercise the game release in Chrome.
- [x] Compare public files and verify the live URL after promotion.

Use the existing static output directory, including the compiled game just as fluid.wasm is served. A direct site release does not need another Vercel project. The entry and all assets must be the same version. Keep generated media and source checkouts outside the upload. Revert the scoped commit and restore the prior production deployment to roll back.

## Evidence

Baseline curl followed the domain to a 404 for /bullet. Root returned 200. Vercel project metadata reported an unconnected Git source. Check that link again before publishing.

**feat: serve the full Bullet game at /bullet** — the route test first reported undefined instead of /bullet/. The complete nine-file release from Bullet cff9310 matches the source build byte for byte. The new test instantiates the shipped Wasm and fires from the opening to observe phase 2, four rounds and seven surviving enemies. All 22 site tests passed. The preview returned 307 preserving a query, then matching HTML and Wasm on its Tailscale address. The root page and Brightwick configuration are unchanged. The canonical GitHub repository could not connect to Vercel, so the release uses the committed site output and vercel.json. Check the production alias after publishing.

The full index privacy scan flagged previously published DNS addresses across four unchanged files. Their index bytes equal baseline HEAD. Review all new content with the exact scoped candidate check. The previous site is the rollback point.

**docs: verify the Bullet production route** — Vercel marked the 2a45f21 production deployment Ready and assigned bloodstack.dev. The dry inventory matched the 27 committed paths, excluding local project metadata. The bare path returned one redirect and HTTP 200. All nine public game files matched the release, with application/wasm on the module. The home HTML matched Git and /brightwick/ returned 200. Google Chrome fired a lethal shot on the live route, used scope and reload, and moved, aimed and fired concurrently at 360×800, 390×844, 430×932 and 844×390. The live palette check passed for opening, impact and play. Mobile sizes were emulated. Git auto-deploy remains disconnected.

## Apocalypse graphics release

**feat: ship Bullet's apocalyptic valley and graphics settings** — Refresh the existing game directory and leave the routing, homepage and Brightwick unchanged. Restore the static deployment for c4eb3a9 to roll back. Keep the nine unrelated local assets and documents outside the release.

- [x] Confirm the route test fails against the old game because it lacks sky.webp.
- [x] Ship the CC0 model pack, textures, WebAssembly, rendering modules and graphics selector together. Compare the 13 files with the tested build.
- [x] Run all 23 site tests. The new test reads the WebP headers, loads the pack through the shipped module and checks the walkers, terrain, structures and rifle.
- [x] Confirm the existing Vercel project still has no Git source. Use an archive of the pushed main revision, limited to the static output and vercel.json.

For production, compare all 13 responses with the source release, confirm the Ready deployment SHA and domain, play an assisted shot and check the other routes. The release owner records that evidence in the game's graphics plan.

## Embed Bullet beside Brightwick

Add a second playable catalog entry. Reuse the existing game preview, controls and focus behavior. Keep the standalone static game and the Brightwick proxy unchanged. Protect the nine unrelated untracked files. Restore the previous production deployment for 3d79d40 and revert this catalog change to roll back.

- [x] Verify the new inventory check fails on the old catalog.
- [x] Add Bullet as project 02. Update the opening links, index, sequential editions, counts, poster, source and standalone links.
- [x] Test keyboard and touch, lazy loading, close, focus, drawer and layout. Run the full site tests.

**feat: embed Bullet alongside Brightwick** — Source published to blood-stack/bullet at 58fe36e. The inventory check failed on the missing opening link before the new entry. The touch layout check caught the fixed menu covering the instructions. The catalog now selects input-specific instructions and scrolls the frame below that menu. Both checks passed. The game code and both standalone routes are unchanged.

All 23 prototype tests passed. The catalog, sidebar and demos Chrome scripts passed, including 320 px layout, keyboard and touch, the final index link, reduced motion, switching games and WebGL fallback. Real local gameplay at 1440 and 390 px requested zero game files before Play and all 13 after it. A shot reduced the survivors to seven. Close unloaded the game and restored focus. Both preview URLs answered on the tailnet. The Vercel Git connection remains unset. Compare the production archive to the pushed revision and repeat both shots after promotion.

## Feature Bullet first

**feat: lead the project catalog with Bullet**

- [x] Confirm the inventory test fails on the old first link. Move Bullet to 01 and Brightwick to 02 in the lead, index, sections and README.
- [x] Compare all 13 shipped files with the local Bullet web build. They match byte for byte.
- [x] All 23 site tests passed. Chrome passed the catalog at 320 and 1920 px and sidebar checks on phone, desktop and widescreen.

Vercel still rejects the Git connection. Deploy only the pushed static archive and routing config, then verify the live order and play in the frame. Restore the deployment for 00e7f3f to roll back.

## Hover aiming and scope toggle

- [x] Check Bullet's controls in Chrome, then copy the tested release with its publisher.
- [x] Update desktop instructions and run site checks.

Keep touch, pointer lock and drag firing rules intact. Revert the paired source and site changes to roll back.

**feat: enable hover aiming and right-click zoom in Bullet** — All 13 release files match Bullet a61bb5b. All 23 site tests passed. Chrome passed the catalog at 320 and 1920 px, fallback, hover, toggle, fire, drag and four touch sizes. Vercel still rejects the Git connection. Deploy the pushed static archive and verify the production game route.

## Bullet link previews

- [x] Keep the deployed game controls intact and add static social metadata and the matching 1280 × 640 PNG.
- [x] All 23 site tests passed. The Git connection remains unavailable. Deploy the committed archive and check public bytes from Bullet. Revert the metadata and image together to roll back.

## Bullet settings release

- [x] Build Bullet ef2e157 and retain the social metadata and image from a6a37cf.
- [x] Check the 30,000-tick replay, 14 game tests and 23 site tests.

Deploy the committed static archive to blood-home and compare the public game with the release. Revert this release to restore the previous controls.

## Five monsters per wave

- [x] Package Bullet 8ff69b0. Verify five at spawn and four after the first kill. All 23 site tests passed.

Deploy the committed archive and compare the 16 live files. Revert this release to restore eight.
