# Handoff: BLOODWORK, blood.kevin-mok.com

## Launch this session
- Agent/harness: Claude Code (user's login shell is fish)
- Session id: d936e4a8-f9d7-5f18-9afa-4bad003e7b51
- Working directory: `/home/kevin/coding/portfolio-site` (session start); the work is in `/home/kevin/coding/blood-home`
- Resume: `cd /home/kevin/coding/portfolio-site; claude --resume d936e4a8-f9d7-5f18-9afa-4bad003e7b51`

## Goal and Done Criteria
Goal: a red-on-black home page for Kevin's eight public Blood projects at blood.kevin-mok.com, demonstrating them the way blood-lang.org demonstrates Blood.
- DC1: a tappable prototype shows all eight projects and fits phone and desktop.
- DC2: the background fluid splashes on tap, stirs on drag and pulls on hold, and touch scrolling still works.
- DC3: Kevin approves the look on his phone.
- DC4: the prototype is moved to the repo root with passing tests.
- DC5: `https://blood.kevin-mok.com` serves the site.

## Constraints
- Kevin asked for a plan and a prototype. He has not approved building the final site.
- Kevin adds the DNS record; ask before any other publish step.
- Do not change the DNS records for `@`, `www` or `chess`.
- Leave uncommitted work in `/home/kevin/coding/portfolio-site` alone.
- Liquid must be dim and "not gross" (Kevin's words).
- Keep Blood's MIT notice and both font licences.

## Decisions
- Separate static repo, no build step: the portfolio build is tied to resume PDFs.
- Name BLOODWORK plus a "not the official Blood site" line; Kevin has not commented on the name.
- blooddisk is excluded as a fork of TibixDev/blooddisk; bls has no GitHub repo.
- Drawn demos replace screenshots, which would be unreadable on a phone.
- Vercel hosts it; Kevin approved the deploy on 2026-12-26.

## Current State
- `/home/kevin/coding/blood-home`, branch `main`, public at https://github.com/Kevin-Mok/blood-home. Vercel project `blood-home` serves `plans/prototype/` at https://blood-home.vercel.app and deploys on push to `main`. `blood.kevin-mok.com` was added to that project on 2026-12-26; DNS still needs `A blood 76.76.21.21` at DigitalOcean.
- The preview at `http://<tailnet-ip>:4391` returned 200 at 15:19 on 2026-12-26. It stops about two hours after its 14:38 start.
- The Claude project named portfolio-site has only the portfolio-site repo attached, not `blood-home`.

## Evidence and Failed Attempts
- DC1 — met — `mock.mjs` → no sideways overflow at 320, 412 or 1440px, no page errors, demos respond — [script](../../plans/prototype-checks/mock.mjs)
- DC2 — met — `touch.mjs` in emulated Chrome → page scrolls by touch; tap, drag and hold effects were judged from screenshots, not asserted. Pixel 9 untested — [script](../../plans/prototype-checks/touch.mjs)
- DC3 — unknown — no reply since the second preview — ask Kevin.
- DC4 — open — not started — card `promote-prototype` in the plan.
- DC5 — open — domain added in Vercel on 2026-12-26; no DNS record yet — card `publish` in the plan.
- Failure: first phone preview rejected — Attempts: 1 — Last evidence: Kevin's 14:34 screenshot — Changed since: pool turned sideways, wet lighting, touch controls, full page content — Retry when: Kevin reviews the current preview.

## Artifacts
- [Plan](../../plans/blood-home.md): authoritative scope, design, cards and decisions.
- [Screenshots](../../README.md): phone and desktop views.
- [Prototype](../../plans/prototype/): the page that becomes the site.
- [Checks](../../plans/prototype-checks/): print results and save screenshots to the current folder; they do not assert.

## Blockers
- DC3 blocks DC4 and DC5: Kevin's verdict on the name, liquid brightness and demos.

## Ordered Next Actions
1. Owner: agent — Action: `cd /home/kevin/coding/blood-home/plans/prototype && python3 ~/linux-config/dot_agents/skills/tailscale-preview/scripts/preview.py --mode static --port 4391` — Expected: a phone URL that returns 200 — Stop if: port 4391 is already serving the page.
2. Owner: Kevin — Action: open `http://<tailnet-ip>:4391` on the Pixel 9 and judge the name, brightness, demos and smoothness — Expected: approval or changes — Stop if: changes are requested; edit `plans/prototype/` and repeat.
3. Owner: agent — Action: `opencode run -m 'opendesign/deepseek-v4.1-flash-eco' "Read plans/blood-home.md. Do card promote-prototype only. Report status, files, commands with exit codes, risks."` from `/home/kevin/coding/blood-home` — Expected: `node --test tests/*.test.mjs` prints `# fail 0` — Stop if: Kevin has not approved. This launch command is untested.
4. Owner: agent — Action: follow cards `visual-review`, then `publish`, in `plans/blood-home.md` — Skip the steps already done. Expected: `curl -sI https://blood.kevin-mok.com` starts with `HTTP/2 200` — Stop if: any publish step lacks Kevin's approval.
