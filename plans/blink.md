# Publish Bullet’s Blink viewer

- [x] Check the five cards against Bullet’s published HTML.
- [x] Serve the read-only viewer at /blink using the existing fonts and game image.
- [x] Check desktop and mobile widths, test the site and review the release files.

Only read the local Bullet route. Platform caches and rendering can differ. Revert this change to remove the viewer.

The route test failed first on the missing page. All 24 site tests then passed. Chrome verified the five cards, image, keyboard navigation and source list at 375 and 1366 pixels. Vercel still rejects the Git connection. Deploy the committed static archive through the CLI and check the public route against the pushed SHA.
