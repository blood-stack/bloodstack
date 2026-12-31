# Publish Beat

Serve the sibling Beat release at /beat/ and append its real example to the catalog.
Keep the first three projects and every existing edition in place. Preserve the
unrelated profile edit, untracked assets and draft documents.

- [x] Confirm the absent route and inventory fail the focused Node tests.
- [x] Add a slash redirect, catalog entry, README and inventory record.
- [x] Copy the tested release, regenerate the social card and run the site suite.
- [ ] Verify the production redirect, assets, PNG download and featured order.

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
