# Refresh the GitHub org profile from the showcase

The `blood-stack` organization profile (`blood-stack/.github/profile/README.md`)
still shows "19 projects" in its homepage image and lists 20 projects. The
showcase now has 28 sections. Regenerate the profile previews from the current
prototype and add the missing project rows.

## Scope

- Recapture every showcase preview used by the profile from
  `plans/prototype/` at 1440 × 900 and save them as JPEG.
- Add rows for bullet, boutme, blink, bmux, bite, behold, bsrc and booker using
  their repository screenshots or a fresh showcase capture.
- Refresh `assets/social-preview.png` and `plans/prototype/social-preview.png`
  from the current header (`node scripts/social-preview.mjs`).
- Update the profile README counts, alt text, project count wording and pinned
  screenshot revision.

## Assumptions

- `blink` is a private repository, so the profile links it through
  https://bloodstack.dev/#blink and uses a local capture.
- Repositories without a project screenshot (`bmux`, `booker`) use a showcase
  capture. Projects that ship a hero screenshot keep it.
- Repositories not featured on the showcase (bspotify, blunge, private bxyt and
  b2fa) stay out of the profile.

## Steps

- [x] Add `scripts/profile-shots.mjs` to capture the profile previews
- [x] Run it and inspect every capture
- [x] Regenerate the social preview card — the committed card already showed 28 projects, so it stayed unchanged
- [x] Update `blood-stack/.github` README rows, counts and revision pins
- [x] Verify every profile image URL returns 200 and decodes
- [x] Commit and push both repositories

## Verification

- `node scripts/profile-shots.mjs /tmp/opencode/profile-shots` wrote 29 previews; the profile uses 15 of them.
- Every raw URL returned 200, and the public profile loaded all 29 images (`naturalWidth > 0`).
- `https://github.com/blood-stack` renders the 28-project homepage card, 27 project rows and the new Game and showcase section.

