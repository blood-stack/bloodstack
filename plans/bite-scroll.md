# Bite scrolling

Keep native wheel, touch and keyboard control. Test scaled Chrome input and sidebar boundaries before changing the site. Preserve drawer isolation and reduced motion.

- [x] Reproduce with the site browser harness.
- [x] Fix confirmed site issues and run regression checks.
- [x] Review scoped changes and prepare delivery.

Chrome recorded 22 draws during mixed scrolling before the fix and zero after. The extended wheel check passed twice. All 23 Node tests plus sidebar, touch and reduced motion checks passed. The sidebar passed its existing navigation checks. No input scaling or drawer changes. Revert the background module change to restore the old timer.

Milestone `fix: pause fluid animation until scrolling settles`. Vercel rejected Git linking. Deploy the pushed tree directly and compare the served module. Physical Bite latency remains unverified.

Production served the verified 1826927 module. A separate 2100 × 880 wheel test exposed a sidebar boundary that trapped input. The test timed out before changing desktop overscroll containment and passed afterward. Sidebar navigation still passed on phone, desktop and widescreen. The phone drawer keeps containment. Restore the wide CSS rule to roll back this change.

Milestone `fix: let wheel input continue past sidebar edges`. Verify the production stylesheet after release.
