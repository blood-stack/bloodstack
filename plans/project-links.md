# Project links

Keep Blink and both games standalone. Redirect the other catalog slugs to their
existing sections and Boutme to its homepage. Leave unknown paths as 404s.

- [x] Compare catalog IDs with the routing rules.
- [x] Verify fragments, both slash forms, game assets and the Blink default.

Roll back by reverting the redirect rules. Keep existing host redirects first.
The missing redirect assertion failed before the change. All four Node tests now pass. The Vercel route parser emitted a 307 with the captured project as the fragment.

Production 2c159a6 passed 46 URL variants and a 404 control. Chrome showed
both game canvases, the default card, three catalog anchors and the portfolio.
During delivery GitHub and Vercel both reported blood-stack/bloodstack with
the same repository ID. Updating the test fixture reproduced the old slug
rejection. The connection check and site source link now use the current slug.
