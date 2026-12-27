# Blood swipe momentum

Give a quick flick more force than a slow drag over the same distance. Keep scrolling, taps, holds and reduced motion intact.

- [x] Reproduce the missing velocity calculation with the new swipe test.
- [x] Feed smoothed velocity into the existing WebAssembly simulation for mouse and touch.
- [x] Verify speed, decay, reversal, scrolling and reduced motion.

Use 2.5 times the previous sustained input at 60 Hz. Ease into motion over 24 ms and decay with a 90 ms time constant after release. Cap each axis at 64 to limit sudden jumps. A new press clears the previous swipe.

Run `node --test plans/prototype-checks/*.test.mjs`. In Chrome, drag slowly, flick the same distance, then lift. Check for a stronger push that fades. Scroll vertically and check that a tap still splashes and a hold still pulls.

All 18 tests passed. Chrome touch, selection and reduced-motion checks passed. A 20-unit input to the real simulation produced 25.03, then 20.80 and 17.28 after release for both mouse and touch. Physical phone feel remains unverified.
