Make a silent 14-second GitHub contribution film for @YOUR-USERNAME using Bloodshot. Work locally in a fresh temporary clone of https://github.com/blood-stack/beat. Follow its README for dependencies. Do not publish anything.

Fetch https://github-contributions-api.jogruber.de/v4/YOUR-USERNAME?y=last once. Stop if the response is invalid or has no activity. Use this same snapshot throughout. Build Beat and adapt scripts/verify.mjs to render this account through web/bridge.js and beat.wasm into web/example.png. Run node scripts/movie.mjs for the glowing red calendar and fluid background.

Adapt scripts/film.py to replace the sample fixture, assertions, handle, dates and December-specific ranges. Show active days for 3 seconds, the busiest day's month with daily bars and subtotal for 3.5 seconds, the peak date and count for 3.5 seconds, then the full animated poster for 4 seconds. Use only dates in the snapshot and label partial months accurately. Keep all active days glowing and emphasize the strongest days.

Run scripts/render-film with Bloodshot 0.1.2. Check the numbers against the snapshot, inspect text fit and run picture QA. Verify .blood/beat-highlight.mp4 with ffprobe for 840 frames at 1920 × 1080 and 60 fps. Return local paths to the film and PNG.
