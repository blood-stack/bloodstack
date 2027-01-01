# Publish refresh for bloodstack.dev (2027-01-01)

Scope: `bloodstack.dev` only. No per-app pushes.

## Why

The Blink audit before the change served a 229011-byte card, while
`node scripts/social-preview.mjs` from the current header writes 226656 bytes:
the live card is stale. The org profile still uses stills pinned to `edfd12b`
instead of looping GIFs of the featured three (`bullet`, `brightwick`, `bvid`).

## Steps

- [x] Blink audit before the change (`blink https://bloodstack.dev/ --all --audit`)
- [x] Regenerate `assets/social-preview.png` and `plans/prototype/social-preview.png`
- [x] Run `plans/prototype-checks/inventory.test.mjs` (pass, 2/2)
- [x] Refresh the org profile with looping GIFs of the featured three
- [x] Update `blood-stack/.github/profile/README.md` to the new GIFs and revision
- [x] Rebase, push `bloodstack` main, verify the live card serves the new bytes
- [x] Blink audit after the change; verify the profile images load

## Evidence

- Before: `bloodstack.dev/social-preview.png` 229011 bytes (sha `5c1f0ad`).
  After: 226627 bytes (sha `0bdaec0`), byte-identical to `assets/social-preview.png`.
- `plans/prototype-checks/inventory.test.mjs` 2/2 pass before and after.
- `bullet/scripts/publish.mjs --verify`: 21/21 release files match after the
  Bullet `main.js`/`runtime.js` refresh (`54c7bf2`, `c926387` had never shipped).
- `bullet/scripts/check-preview.mjs`: the live Bullet head links the verified PNG.
- GIFs pinned at `blood-stack/.github@a65b620`: bullet 4665361 B, brightwick
  5570057 B, bvid 2667061 B; each `GIF89a`, looped, 41/51/41 frames, live
  profile page decodes them at 880x548.

## Notes

- Two site tests were stale, not broken site code:
  - `plans/prototype-checks/blink.test.mjs` expected `blink/index.html` to import
    `./viewer.js`, but the shipped page is a single inline bundle
    (`from './viewer.js'` remained only in `blink/inline.js`).
  - `plans/prototype-checks/bullet.test.mjs` expected `state[10] === 4` rounds;
    the shipped `bullet.wasm` is byte-identical to `bullet/web/bullet.wasm`,
    and the Bullet repo pins `shot[10] === 5` ("rounds stay unlimited").
- Pre-existing dirty files in the checkout stay out of this commit.
