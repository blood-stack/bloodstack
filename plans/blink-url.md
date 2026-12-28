# Blink URL input

Keep Bullet as the empty default. Preserve tabs and metadata sources.
- [x] Reproduce the missing input.
- [x] Add a form and a bounded public HTML reader. Check every redirect and pin DNS.
- [x] Test alternate URLs, private addresses, clear and retry, and production.
Verified with node --test and production Chrome at 360 px. Direct Vercel deployment succeeded. Revert the change and redeploy to roll back.

## Label the default preview

- [x] Show a grey Example label beside the default Bullet link. Hide it during loading, on errors and for submitted URLs.
- [x] Confirm the missing label first, then pass all four Blink tests. Check Slack in Chrome at 320, 360 and 1280 px, submit example.com, reject an invalid scheme and restore Bullet with an empty submission.

The Chrome check used the edited HTML against the live site. Repeat after deployment. Revert this change to remove the label.
