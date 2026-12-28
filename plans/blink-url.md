# Blink URL input

Keep Bullet as the empty default. Preserve tabs and metadata sources.
- [x] Reproduce the missing input.
- [x] Add a form and a bounded public HTML reader. Check every redirect and pin DNS.
- [x] Test alternate URLs, private addresses, clear and retry, and production.
Verified with node --test and production Chrome at 360 px. Direct Vercel deployment succeeded. Revert the change and redeploy to roll back.
