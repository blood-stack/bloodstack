# Bullet continuous frame tuning

Keep Bullet at 60 fps by measuring delivered frames and changing the cheapest
knob each window. The preset ladder already existed, but Auto used a fixed
17.2 ms lateness threshold and stopped at the preset level, so it could not
spend spare budget and could misread ordinary 60 Hz jitter.

- [x] Derive lateness from the measured refresh interval (smallest stable callback delta, 1.35×).
- [x] Probe render scale in 10% steps up to 1.5× above the preset, once per clean second.
- [x] Give resolution back before dropping a preset level, and reset scale when a level step changes the budget.
- [x] Cap the buffer at 2× device pixel ratio and 8.29 MP after scaling.
- [x] Cover the controller and buffer math in `plans/prototype-checks/fps-tuning.test.mjs`.

`plans/prototype-checks/fps-tuning.test.mjs` passes seven cases: clean 60 Hz
upscales to 1.5 and stops, 60 Hz jitter stays clean, a miss lowers scale to 1
before the preset, a level steps up only after scale maxes, an 8.3 ms display
counts 12 ms frames late, a manual preset pins level and scale and Auto restarts,
and the buffer keeps its budget under the ceiling. The existing three failing
Node tests (Blink, Bullet WASM state, inventory description) reproduce on an
unmodified `HEAD` archive, so this change did not introduce them.

Re-measure on the target device with the in-game FPS readout (`showFps`) while
walking, scoping and firing. Revert `runtime.js` to restore the old Auto policy;
`main.js` only forwards the scale into `bufferSize`.
