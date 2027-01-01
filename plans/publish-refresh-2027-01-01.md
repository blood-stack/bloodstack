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
- [ ] Refresh the org profile with looping GIFs of the featured three
- [ ] Update `blood-stack/.github/profile/README.md` to the new GIFs and revision
- [ ] Rebase, push `bloodstack` main, verify the live card serves the new bytes
- [ ] Blink audit after the change; verify the profile images load

## Notes

- Two site tests were stale, not broken site code:
  - `plans/prototype-checks/blink.test.mjs` expected `blink/index.html` to import
    `./viewer.js`, but the shipped page is a single inline bundle
    (`from './viewer.js'` remained only in `blink/inline.js`).
  - `plans/prototype-checks/bullet.test.mjs` expected `state[10] === 4` rounds;
    the shipped `bullet.wasm` is byte-identical to `bullet/web/bullet.wasm`,
    and the Bullet repo pins `shot[10] === 5` ("rounds stay unlimited").
- Pre-existing dirty files in the checkout stay out of this commit.
