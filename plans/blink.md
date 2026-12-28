# Publish Bullet’s Blink viewer

- [x] Check the five cards against Bullet’s published HTML.
- [x] Serve the read-only viewer at /blink using the existing fonts and game image.
- [x] Check desktop and mobile widths, test the site and review the release files.

Only read the local Bullet route. Platform caches and rendering can differ. Revert this change to remove the viewer.

The route test failed first on the missing page. All 24 site tests then passed. Chrome verified the five cards, image, keyboard navigation and source list at 375 and 1366 pixels. Vercel still rejects the Git connection. Deploy the committed static archive through the CLI and check the public route against the pushed SHA.

## Publish the standalone viewer

- [x] Publish the loopback viewer page at `/blink/` with hosted copy ("/ preview", server guard wording) and its own favicon.
- [x] Add Node viewer functions: `api/preview.mjs`, `api/meta.mjs`, `api/image.mjs` with shared `lib/blink-viewer.mjs` and `lib/blink-guard.mjs`.
- [x] Node tests: 10 viewer tests and the 4 existing site checks pass.
- [x] Deploy with `vercel deploy --prod` (dpl_5FyN6CPhSRV1qN1J4DLyB3PxCd4R) and verify the live page, preview, meta, image, fonts and private-address refusal in Chrome.
- Note: the compact inline `#blink` catalog demo keeps the older viewer.js behaviour; only `/blink/` moved to the new viewer.
- Risk: public `/api/image` proxies any public PNG/JPEG/WebP up to 8 MiB, like `/api/blink` already fetches public HTML. Both fail closed on private addresses.
