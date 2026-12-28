# Bite scrolling on Bloodstack

The user reported poor scrolling with Bite. Its Chrome probe measured 840 pixels per detent across two events. The original site test covered only spaced 120-pixel input. The postmortem lookup for “bite scroll wheel” returned unrelated terminal and desktop findings. No registered fix matched.

The earlier wheel guard skipped drawing for 150 ms after input but scheduled animation callbacks throughout. It missed continued page movement. In a Chrome replay of 28 ticks including a decaying glide, both versions moved 3360 px and drew zero times during the burst. Cancelling the animation frame cut fluid callbacks from 20 to zero in that run. In the mixed wheel, Page Down and smooth scroll check, draws within 100 ms of activity fell from 22 to zero. The fluid restarts after 150 ms of quiet. The test uses simulated deltas and cannot establish physical mouse latency.

Run `node plans/prototype-checks/wheel.mjs` from the repository root. The Vercel project had no Git link and rejected connecting the renamed repository again. Verify a production deployment separately against the committed module.
