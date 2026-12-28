# Bloodstack showcase

Use this plan to check project coverage, run the demos in Chrome and verify the static site before release. It supersedes the nine-project scope in [the original plan](blood-home.md).

## Scope and decisions

- Start at `d6ff259`. Limit the redesign to this site. Handle the separately requested source releases independently. Keep the saved brief, task status, pre-existing untracked design files, diagnostics and unrelated checkouts intact.
- Use public project evidence. Account for non-public candidates privately. Keep their names, local paths, machine details and unpublished work out of the public inventory. No runtime API calls or new dependencies.
- Keep the original nine links in order. Add beam, bls, bps, bouncer, burn, blitzcord, bar, board, Bloodstack for 18 entries. The site itself is JavaScript and uses Blood's WebAssembly fluid. Credit Anomaly for the fluid.
- Use static section anchors, one index, Hack, the ruby mark and the existing fluid. Demos use samples and should make the outcome visible after one action. Support keyboard and touch, narrow screens, reduced motion and scrolling within a long index.

## Progress and evidence

- [x] Check source, documentation and origins, including the nested upstream checkouts. The first inventory covered 17 public repositories under blood-stack and two upstream repositories. GitHub names TibixDev/blooddisk as the fork's parent. All 19 original repository URLs returned HTTP 200. The earlier exclusion of bls no longer applies. The other historical exclusions outside this collection are absent.
- [x] Capture the baseline in Chrome at 320 × 640, 1440 × 900 and 1920 × 960. Nine navigation links matched nine sections. The last link reached bmoi at each size. The phone list already needed scrolling.
- [x] Extend checks first. Against the original files, the 18 existing Node tests passed, the new inventory and catalog checks exited 1 on missing entries 10–18, the demos check exited 1 on the absent bvid step control and the sidebar check exited 1 on the missing last destination.
- [x] Verify both branches independently. The nine original demos passed on the first branch. Static and rendered inventory, new interactions, navigation and fallback checks passed on the second branch.
- [x] Verify the integration. All 19 Node tests and seven Chrome checks below exited 0. Compared screenshots of all 18 sections at phone and desktop widths. Reloaded the last fragment after visiting all 18 links at 320, 768 and 1920 px. The checks also cover a 2000 × 720 sidebar and a 320 × 580 drawer. See the [drawer review](../docs/postmortem/2026-12-27-showcase-drawer.md).
- [x] Check the initial 27 external URL strings in the README and HTML (HTTP 200). The local preview returned the same HTML over the tailnet. Chrome emulated touch. No physical device test was performed.
- [x] Extend the inventory and browser checks for bar and board. The checks first failed on the missing entries and on focus loss when controls became disabled. All three panel meters now change together. Backspace undoes an entire swipe but removes one character after a suggestion.
- [x] Recheck all 20 demos. All 19 Node tests and seven Chrome scripts passed. Each of the 20 index links reached and focused the matching section at 320, 768 and 1920 px. Reloading the final fragment worked at each width. Reviewed both new sections on phone and desktop, refreshed both README screenshots and compared the two social cards byte for byte.
- [x] Check the release contents. A Vercel dry run listed 16 files in the static directory plus `vercel.json`. That exact tree passed the privacy check. All 16 files served over the tailnet matched the candidate. Chrome repeated the bssh, bar, board and Bloodstack interactions twice over the tailnet at 320 and 1920 px.
- [x] Verify the public sources for bar at `db2eb69` and board at `f8d475c`. All 29 external URLs returned HTTP 200. The 21 repository links cover 20 projects because BloodDisk has an upstream and a fork. See the [source release checks](../docs/postmortem/2026-12-27-showcase-source-release.md).
- [ ] Check the outgoing history, then confirm the production revision and compare the served files with that revision. The privacy check found the same DNS and test addresses in the candidate and in the upstream baseline.

- [x] Limit the showcase to 18 repositories with Kevin-Mok commits. Remove BloodDisk and Blood demos. All 19 Node tests passed. Chrome verified the catalog, sidebar and WebGL fallback. Vercel rejected GitHub linking.

## Verification and review

Run `node --test plans/prototype-checks/*.test.mjs`. From `plans/prototype-checks/`, run each of `demos.mjs`, `catalog.mjs`, `sidebar.mjs`, `hack.mjs`, `selection.mjs`, `still.mjs` and `touch.mjs` with Node and Chrome. Use a temporary output directory for touch captures. Check each action against its visible result, including repeated use. Compare the rendered index, headings and source links with the public list, reload a deep link, and check the last entry on the smallest and widest screens.

Key risks are stale benchmarks, double counting the fork, hidden keyboard focus and a drawer that traps page scroll. Keep sample outputs separate from measured results. For rollback, revert the integrated showcase changes together and restore the prior static deployment. No data migration is involved.

The GitHub source moved to `blood-stack/bloodstack-site`. The configured origin and the public URL resolved to the same main commit. Vercel's linked local project serves `plans/prototype`, with no Git connection at review time. Check the deployed SHA independently of the push.
