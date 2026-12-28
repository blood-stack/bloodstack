# Project drawer clipping in the showcase

During pre-release review in Chrome at 320 × 640, the project drawer scrolled sideways to its last link and left only the end of the heading visible. The destination still worked, so a click-only check passed.

The general navigation style allowed flex wrapping. With 18 entries, the vertical list moved into a column beside the title. The final link started at x=113 while the close button sat to its left. A separate keyboard check found that Chrome sometimes left focus on the body when opening the animated drawer. The reduced-motion path focused the close button immediately.

The incident lookup for “CSS flex wrap drawer title clipping mobile sidebar” returned a PDF toolbar case about measuring heading geometry. The geometry check applies here. The PDF layout remedy does not. No registered fix matched.

## Resolution

The drawer now uses a single column without flex wrapping. It waits for visibility before focusing the close button. Chrome passed the title bounds check at 320 × 580 and the last entry stayed inside the drawer at 320 × 640. Tab and Shift+Tab wrapped, Escape restored focus, and changing breakpoints preserved keyboard access in both motion settings.

## Related verification traps

The old hold gesture hit the new Blood link. A scroll of 13,570 pixels appeared successful because the test logged only the pathname. Check the hash and the distance traveled by the swipe itself. An independent tablet check also pressed “Index” after the last project and then expected the project on reload. The lookup for “Playwright wrong navigation target hash reload” suggested checking the active target. Confirm the fragment before reloading it. The phone documentation capture also needs more height to show the new reconnect output.

The updated touch check holds the logo and verifies the hash stays empty. A 300 px swipe moved the page 285 px in Chrome. All 18 destinations received focus at 320, 768 and 1920 px. The final fragment survived reload at each width. The screenshot check confirmed that both the heading and full status fit at 412 × 975.

The 20-project tailnet check saw `aria-current` on bssh immediately after focus moved to bar. The marker updates on `hashchange`. The incident lookup suggested checking the rendered state after the event. Waiting for the fragment, focus and selected link together passed two rounds at 320 and 1920 px without changing application code.
