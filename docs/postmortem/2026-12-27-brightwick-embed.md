# Brightwick frame activation

During pre-release checks the first desktop shortcut missed the game. On a 390 × 844 touch screen the frame bottom reached 986 px. The catalog check also observed a frame source after Close. Production was unaffected. Check focus after navigation and the positions of the frame and controls during input.

The search for “Chrome iframe focus navigation Playwright click scroll” found local-browser-wrapper-input-contracts. Its focus check applies, but the wrapper workarounds concern selects. There was no registered iframe fix. The parent reported IFRAME as active. Check the child document and visible response separately.

The game replaced a short poster with a taller frame and focused the initial blank document. In the 320 px trace no click reached Close while the page scrolled. The frame now scrolls to the center immediately, and the game receives focus on load. The catalog check waits for the child document and checks its bounds before closing.

Verified in Chrome. The catalog check passed at 320 and 1920 px. The real 390 px frame ended at 696 px. Keyboard and touch moved the scene at 1440 and 390 px. Closing restored focus, and reopening reset the labels. Touch was emulated.
