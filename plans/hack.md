# Use Hack throughout bloodstack

Keep the live prototype, swipe smoothing, 55% fluid and wide sidebar. Treat the untracked downloads as read-only references. The all-Hack preview controls the artwork and the requested weights control text. Revert only this migration to roll back.

- [x] Capture Chrome at 320×650, 412×780, 1440×900 and 1920×1080. Test actual rendered fonts before editing.
- [x] Install upstream WOFF2 and notices, integrate the SVG and reflection into the existing fluid loop.
- [x] Repeat captures, check clipping, interactions and reduced motion. Run node --test plans/prototype-checks/*.test.mjs and the browser checks.

The local review is complete. Publish the migration to main and deploy the same revision to the existing Vercel project. Verify the remote hash and compare the production files with the commit.

## Verification and review

The supplied all-Hack page matches the kit’s tracked outlines and upstream fonts byte for byte. Use the kit’s 1161.32-unit letter advance, which subtracts 0.035 × 2048 from 1233. The separate loose SVG has zero tracking.

Chrome initially reported OpenMono. After migration only Hack-Regular and Hack-Bold rendered, including generated demo text. The two fonts total 214,244 bytes, up from 95,060 requested bytes. Chrome requested nine local resources instead of eleven. The standalone logo remains available, while the page inlines the same artwork for animation.

All 18 Node tests passed. Run node plans/prototype-checks/hack.mjs for the rendered faces, motion toggle and 320px regression. It passed three consecutive times. The sidebar, selection, touch and still scripts passed. Touch scrolled 289px. The eight screenshots in screenshots/hack/ have zero page overflow. The small checklist grows to fit, and the seven-shell layout keeps every label visible.

The 320px interaction pass exercised both video canvases, zoom, shell count, region selection, file preview, approval, reconnect, paste repair and file sync. The real simulation recorded 18 drops per tap or press, drag velocity and held input. Chrome resumed the reflection after reduced motion. A temporary kit harness accounted for the existing swipe export, 64-unit cap and held drag. Its rendering, lifecycle and fallback checks passed.

Both preview URLs served the current index. No physical Pixel profiling. Watch for the kit’s static fallback after 30 consecutive frames slower than 25ms.
