# Rank Bloodstack’s 18 projects by what impresses engineers

Paste file 01 into a web AI with browsing and image support. Attach files 02 through 09.

## Question

1. In what order should [Bloodstack](https://bloodstack.dev/) present these 18 projects to impress senior engineers, terminal users and people evaluating Blood?

## Constraints

- Rank each project once. Treat the existing order as a baseline. The goal is technical and visual impact, independent of build priority or popularity.
- Reward what someone can use today. A striking prototype can outrank a finished utility, but explain the trade. Separate native behavior, reported benchmarks, simulated controls and plans.
- Credit the work each project contributed. For example, bvid uses libmpv and Bloodstack uses Anomaly’s fluid simulation. The site itself is JavaScript. Do not assume every feature runs in Blood.
- Judge visual impact from the supplied page captures. Identify any native screenshot separately. Missing native images alone do not prove a project is unfinished.
- Check the linked primary sources on the web, especially for the top three. Cite URLs and dates read. Flag newer evidence separately. Mark gaps unverified. Verify current prices, limits or terms only if they affect the ranking.

## Current setup

Measured 2026-12-27 at 18:40 EST (America/Toronto). The live HTML matched [dd46a66](https://github.com/blood-stack/bloodstack-site/blob/dd46a6667c6b6b1c96bd16f8f9efb152b8f15f7d/plans/prototype/index.html). Chrome’s index and section order agreed.

| Positions | Current order | Capture |
|---|---|---|
| 1–3 | bvid, bond, bitty | 04 |
| 4–6 | burst, banger, bring | 05 |
| 7–9 | bssh, brash, bmoi | 06 |
| 10–12 | beam, bls, bps | 07 |
| 13–15 | bouncer, burn, blitzcord | 08 |
| 16–18 | bar, board, Bloodstack | 09 |

| Opening copy | Current value |
|---|---|
| Lead | Explore 18 projects built with and around Blood. Drop a connection, split a terminal or try a swipe keyboard. |
| Linked words and destinations | connection → #bssh (7), terminal → #bitty (3), swipe keyboard → #board (17) |

## Files to attach for context

[Open the local upload folder](../prompts/upload-temp/blood-ranking-5Bdula/). File 01 is the prompt. The PNGs show the public site in Chrome at 1280 px with reduced motion. They cannot establish animation quality or native performance.

- `02-project-evidence.md` — pinned source links, reported results, native visuals and limitations for all 18.
- `03-intro.png` — the first impression and numbered navigation.
- `04-bvid-to-bitty.png` — playback, photo grid and tiled terminal with benchmark context.
- `05-burst-to-bring.png` — capture overlay, file previews and task approval.
- `06-bssh-to-bmoi.png` — reconnect, paste repair and file sync examples.
- `07-beam-to-bps.png` — desktop effects, directory listing and process groups.
- `08-bouncer-to-blitzcord.png` — recovery, pacing and reminder demos.
- `09-bar-to-bloodstack.png` — panels, swipe keyboard and the site’s own fluid controls.

## What to calculate

Give each project five integer scores from 0 to 5 for originality, measured evidence, working functionality, engineering difficulty and visual impact. Use 0 for no demonstrated support, 3 for credible but limited proof and 5 for exceptional proof. Sum equally out of 25. Break ties by evidence, then functionality, then visuals. Explain any remaining tie.

## Ask

1. Return one ranked table with all 18 projects, five scores, total, change from current position and a specific reason per row.
2. Give a replacement lead of at most 30 words with three linked actions in the recommended top-three order. Preserve the existing fragment IDs. Name any index and section numbering changes.
3. Give the strongest alternative order, identify the most debatable placement and explain why your first order wins.
4. Which single number would have to be wrong to change the top three? Name the source, threshold and resulting swap. If none can do it alone, show why.

Reuse this brief for the same audience and roster by appending a dated snapshot and replacing the captures. Start a new brief if the question or roster changes.
