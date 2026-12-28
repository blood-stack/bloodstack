# Wheel scrolling and BPS waves

Keep native wheel distance and touch gestures. Give the compositor room during desktop wheel input. Animate the BPS sample history with workload-specific peaks, with pause and reduced motion.

- [x] Reproduce excess WebGL drawing during wheel input and the stationary CPU trace.
- [x] Verify native distance, fluid restart and waveform controls in Chrome.
- [x] Run the Node and browser suites. Check the deployed code against the reviewed files.

Watch for stuck motion after a wheel burst, offscreen animation and mobile overflow. Revert the commit to restore the prior rendering.

Before the change, Chrome recorded 54 draws during wheel input and no trace motion. Afterward, the wheel, waves, selection, catalog, Hack and sidebar checks passed along with 20 Node tests. Reviewed the Video trace at 320 px. BPS uses a repeating sample per workload, pauses offscreen and stays static with reduced motion.
