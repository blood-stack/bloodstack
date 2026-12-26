# Rank eight Blood projects from most to least impressive

Paste this file as the prompt, and attach the nine files listed below (they are already copied beside it as `02`–`10`).

## Question

1. Which order of Kevin Mok's eight Blood projects, from most to least impressive, should the page `blood.kevin-mok.com` use? The page currently shows them in this order: brash, bitty, banger, bvid, bssh, bring, bmoi, bond.

## Constraints

- Audience: senior engineers, terminal users, and people evaluating Blood as a language. Not recruiters skimming a résumé.
- "Impressive" must be argued from what is verifiable today: measured numbers, working software, and difficulty of the problem. A compelling prototype may rank above a complete simple tool, but an unbuilt window or a stub viewer must cost it.
- The eight are fixed. Do not add or drop projects; exclude blooddisk (a fork), bls (no public repo), and vid-backend-blood / Fondly / ranger-tui (not Kevin's Blood projects or no README).
- The page is plain HTML, no framework. Reordering sections also means rewriting the lead sentence and stamped links in `index.html` so they follow the new order. Say which copy must change, not just the order.
- Prefer one total order with a one-line reason per position, plus the single strongest alternative order and why you rejected it.
- Verify any external claim you use (GitHub repo state, ranger, Kitty, mpv) on the web and cite URL plus date read. Mark gaps unverified; do not fill them from memory.

## Current setup, measured 2026-12-26 16:22 EST

Every project is written in Blood 0.0.16–0.0.22 (pre-alpha). Repo state read from local clones; GitHub links below.

| # in page now | Project | Link | One line | Claimed evidence | Honest gap |
|---|---|---|---|---|---|
| 1 | brash | https://github.com/Kevin-Mok/brash | fish-compatible shell that repairs commands pasted out of AI terminals | 1,007 passing Blood tests; PTY benchmark; real broken 80-column paste shown before/after | paste rules are a prototype; the interactive shell is a probe, M0 |
| 2 | bitty | https://github.com/Kevin-Mok/bitty | see-through X11 terminal with golden-ratio tiling | first prompt 67 ms vs Kitty 565 ms; 14.8 MB vs 190.9 MB for three shells; timed session opens tiled Fish | no everyday launch mode; speed only measured on Xvfb with synthetic prompt |
| 3 | banger | https://github.com/Kevin-Mok/banger | ranger rewrite that reads your `rc.conf`, terminal and window | 780+ tests; first frame 17 ms for 155 pictures; key to screen under 5 ms 95/100 | 100,000-file folder takes 415 ms, target 300 ms; keys still being tuned |
| 4 | bvid | https://github.com/Kevin-Mok/bvid | Linux video player keeping 4K60 on the GPU, controls in the terminal | 19 fps CPU vs 155 fps GPU decode on the same 4K60 clip; native mpv/Vulkan window | wallpaper and screensaver modes not built; fullscreen-quit bug open on real hardware |
| 5 | bssh | https://github.com/Kevin-Mok/bssh | Pixel 9 terminal for a Linux PC; shell survives disconnect | Blood daemon owns PTYs; phone reattaches to same running process; lists Kitty windows | keyboard checks on the real phone pending; stored PIN unchecked |
| 6 | bring | https://github.com/Kevin-Mok/bring | runs Claude, Codex, OpenCode and agy in sandboxes, waits for approval | one append-only log ("the ring") read by terminal, window and phone; quota-aware lane scheduling | desktop window not written; GitHub calls it JavaScript |
| 7 | bmoi | https://github.com/Kevin-Mok/bmoi | keeps dotfiles folder and live files in step, no questions | backs up every file it replaces; survives bad state files | never syncs deletions; young personal tool |
| 8 | bond | https://github.com/Kevin-Mok/bond | photo viewer storing pictures as BC7 the GPU reads directly | 600 BC7 tiles resized continuously: 99/100 frames under 11 ms; 329 tests, all 22 cards merged | `app/main.blood` is a 4-line stub; no viewer window yet |

Current order rationale, from the plan: "strongest interactive demos first and unfinished viewer last." The owner now wants impressiveness, not demo interactivity, to decide order.

## Files to attach for context

Attachment directory: `/tmp/web-handoff-blood-ranking-IOrxi0`

- `01-blood-project-ranking-webai-diagnostic.md` — this prompt.
- `02-brash-readme.md` — brash status, tests, perf harness.
- `03-bitty-readme.md` — bitty features, benchmark conditions, gaps.
- `04-banger-readme.md` — banger tests, file-count and latency numbers.
- `05-bvid-readme.md` — bvid decode evidence and build status.
- `06-bssh-readme.md` — bssh architecture, wire format, pending phone checks.
- `07-bring-readme.md` — bring design, agent lanes, what is open.
- `08-bmoi-readme.md` — bmoi sync rules, failure modes, limits.
- `09-bond-readme.md` — bond spikes, BC7 frame times, join status.
- `10-index.html` — current page copy, section order, lead sentence and stamped links that reordering must update.

## What to calculate

1. Score each project on four axes, 0–5, and show the table: novelty of the idea, strength of measured evidence, working surface today, and technical difficulty in Blood.
2. Derive one total order from the scores. Break ties with the strength of the measured evidence, then working surface.
3. Name the one project whose placement is most debatable and give the counter-argument.

## Ask

1. The final order of all eight, numbered, one line of reason each.
2. The axis table behind it.
3. The rewritten lead sentence and the order of stamped links for `index.html`.
4. The strongest alternative order and why it loses.
5. Which single claim, if it turned out false, would flip the top three?
