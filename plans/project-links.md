# Project links

Keep Blink and both games standalone. Redirect the other catalog slugs to their
existing sections and Boutme to its homepage. Leave unknown paths as 404s.

- [x] Compare catalog IDs with the routing rules.
- [ ] Verify fragments, both slash forms, game assets and the Blink default.

Roll back by reverting the redirect rules. Keep existing host redirects first.
The missing redirect assertion failed before the change. All four Node tests now pass. The Vercel route parser emitted a 307 with the captured project as the fragment.
