# Serve Bullet from Bloodstack

Publish the complete playable build at /bullet. Test the directory redirect, copy the verified release, check production against Git and leave the homepage and Brightwick unchanged.

- [x] Confirm baseline. Main 57611ba, public blood-stack/bloodstack-site behind the existing origin URL, Vercel blood-home, production /bullet returned 404. Preserve nine unrelated untracked assets and docs.
- [x] Add a failing check for the redirect, module graph and compiled WebAssembly.
- [x] Publish the game in plans/prototype/bullet with relative asset links. Add a temporary slash redirect to Vercel and the preview.
- [x] Run node --test plans/prototype-checks/*.test.mjs and exercise the game release in Chrome.
- [ ] Compare public files and verify the live URL after promotion.

Use the existing static output directory, including the compiled game just as fluid.wasm is served. A direct site release does not need another Vercel project. The entry and all assets must be the same version. Keep generated media and source checkouts outside the upload. Revert the scoped commit and restore the prior production deployment to roll back.

## Evidence

Baseline curl followed the domain to a 404 for /bullet. Root returned 200. Vercel project metadata reported an unconnected Git source. Check that link again before publishing.

**feat: serve the full Bullet game at /bullet** — the route test first reported undefined instead of /bullet/. The complete nine-file release from Bullet cff9310 matches the source build byte for byte. The new test instantiates the shipped Wasm and fires from the opening to observe phase 2, four rounds and seven surviving enemies. All 22 site tests passed. The preview returned 307 preserving a query, then matching HTML and Wasm on its Tailscale address. The root page and Brightwick configuration are unchanged. The canonical GitHub repository could not connect to Vercel, so the release uses the committed site output and vercel.json. Check the production alias after publishing.

The full index privacy scan flagged previously published DNS addresses across four unchanged files. Their index bytes equal baseline HEAD. Review all new content with the exact scoped candidate check. The previous site is the rollback point.
