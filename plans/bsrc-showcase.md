# Add bsrc to Bloodstack

Show how many lines of Blood make up bsrc. Compare its app alone with the app and core library together.

## Scope and decisions

Use the existing lab layout after bls. Preserve the first three links and the final bmoi destination.
Use the public [bsrc snapshot](https://github.com/blood-stack/bsrc/tree/d1e8599e9d5f1b6eb9271842c7f408a73a788e45) and local sample data. No runtime repo access.
Leave existing staged showcase work, screenshots and untracked files untouched.

## Progress and evidence

- [x] Check the published source. Running `bsrc --plain app` and `bsrc --plain app core` there exited 0. The counts were 629 and 4,163 code lines respectively.
- [x] Extend the static inventory and browser checks. Both `node --test plans/prototype-checks/inventory.test.mjs` and `node plans/prototype-checks/catalog.mjs` exited 1 on the missing bsrc index entry before implementation.
- [x] Update the index, project section, metadata, demo and README.
- [x] Run `node --test plans/prototype-checks/*.test.mjs` and run `catalog.mjs`, `sidebar.mjs` and `demos.mjs` with Node from plans/prototype-checks. All 21 Node tests and three Chrome scripts passed (exit 0). The desktop column check now derives the final column length from the inventory.
- [x] Check the sample in Chrome at 320 and 1920 px. Both toggles worked without overflow. The tailnet preview served the same HTML and JavaScript as the checkout.
- [x] Check delivery for `feat: add bsrc to the Bloodstack showcase`. The public repository resolves to the configured upstream. Vercel still rejects Git linking, so publish the committed static files directly and compare production with the commit.

## Review

Open #bsrc on a narrow screen. Toggle Include core/ twice. Check that counts change and return without horizontal scrolling.
Keep counts tied to the snapshot to avoid drift. Revert the styling change before the feature commit to restore the prior directory.

## Production verification

- [x] Pushed `1441485` to main and verified the same SHA in Vercel's Ready production deployment. [Release checks](../docs/postmortem/2026-12-28-bsrc-release.md) cover the upload inventory and direct deployment.
- [x] Compared the live HTML and catalog.js with Git. Both matched. Chrome opened [bsrc](https://bloodstack.dev/#bsrc) and restored the original counts after two taps at 320 px and two keyboard activations at 1440 px.

## Keep native terminal styling

- [x] Compare the installed tools in a color terminal. bsrc uses a bold cyan heading, a blood drop and a bold total. Use bls's emoji mode with file extensions to show its file-type colors.
- [x] Check both initial and toggled reports for emoji, distinct colors, counts and order in Chrome. The catalog check exited 1 on the old plain listing, then passed at 320 and 1920 px. All 21 Node tests passed.
- [x] Update the two labs and verify mobile and desktop fit before publishing. Chrome exercised both over the tailnet at 320, 390, 480, 900 and 1440 px. The reports fit at each width. Verify the live HTML, CSS and JavaScript against the release commit after deploying.
