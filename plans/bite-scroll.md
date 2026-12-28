# Bite scrolling

Keep native wheel, touch and keyboard control. Test scaled Chrome input and sidebar boundaries before changing the site. Preserve drawer isolation and reduced motion.

- [x] Reproduce with the site browser harness.
- [x] Fix confirmed site issues and run regression checks.
- [x] Review scoped changes and prepare delivery.

Chrome recorded 22 draws during mixed scrolling before the fix and zero after. The extended wheel check passed twice. All 23 Node tests plus sidebar, touch and reduced motion checks passed. The sidebar passed its existing navigation checks. No input scaling or drawer changes. Revert the background module change to restore the old timer.

Milestone `fix: pause fluid animation until scrolling settles`. Vercel rejected Git linking. Deploy the pushed tree directly and compare the served module. Physical Bite latency remains unverified.
