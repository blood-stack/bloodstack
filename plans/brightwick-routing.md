# Publish Brightwick under Bloodstack

- [x] Keep game builds in Brightwick. Preserve the homepage anchor and share one play URL between the frame and the new tab.
- [x] Reproduce missing link and route failures. Test the slash redirect, explicit entry page and asset forwarding on Vercel. The first preview missed the entry page. The second served HTML, JavaScript and Wasm.
- [x] Keep local play available through the standalone site. Check the catalog at phone and desktop widths.
- [x] Verify production release `b1d431c`. All nine files matched the standalone deployment byte for byte. Chrome confirmed keyboard movement, emulated touch movement, the homepage frame and the new tab.

A standalone outage affects both game URLs. Revert this change and redeploy Bloodstack to restore direct links.
