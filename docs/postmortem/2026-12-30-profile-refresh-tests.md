# Profile refresh found two stale prototype tests

While verifying the profile capture script, `node --test plans/prototype-checks/*.test.mjs`
reported 30 passes and 2 failures on `main` at `8085c62`. The failures predate this
task: stashing the profile-refresh changes reproduces both.

Symptoms:

- `blink.test.mjs` — `assert.ok(html.includes("from './viewer.js'"))` fails. The
  standalone `plans/prototype/blink/index.html` no longer imports the shared
  viewer; only `blink/inline.js` does, and that is what the landing page mounts.
- `bullet.test.mjs` — the exported view state is now `[2,5,4]` where the test
  expects `[2,4,4]`, so the packed landscape change moved one frame counter.

Impact: the capture script and the profile work are unaffected; the page itself
loads, and the profile previews and tests that matter for this task pass.

Status: unresolved by design here. Fixing these belongs to the Blink route and
Bullet game owners, not to a screenshot refresh. Next step: confirm the intended
standalone `/blink/` behaviour against `vercel.json` (Blink routes to `/#blink`),
then update either the page import or the assertion, and refresh the Bullet
expectation alongside the packed-landscape change.
