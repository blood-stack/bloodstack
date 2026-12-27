# Bloodstack smoke tests

Start the site with `pnpm start` from the repository root. Open the printed URL in Chrome, check navigation at each width, then run these examples twice to catch stale state.

## Navigation and motion

| Action | Expected |
|---|---|
| At 320 px, open the project drawer. Press Shift+Tab, Tab, then Escape. Repeat with reduced motion. | Focus moves from Close to Bloodstack, back to Close, then to the opener. The page stays still behind the drawer. |
| Tap the last drawer link, reload the fragment and scroll upward. | The drawer closes, Bloodstack is visible and the page scrolls freely. |
| Resize an open drawer through 640 px, then back to phone width. | The inline index takes focus, then the drawer button. The page remains scrollable. |
| At 768 and 1440 px, follow a project link and return to the index. At 1760 px and wider, scroll the sidebar to its end. | All 20 entries stay readable. On wide screens the sidebar stays separate from the main column and Bloodstack is reachable. |
| Drag the desktop background, then try text selection and vertical scrolling on a phone. Enable reduced motion and reload. | Fluid responds where WebGL2 is available. Normal phone selection and scrolling work. The logo reflection stays still and bvid starts paused. |

## Demos

| Action | Expected |
|---|---|
| bvid · With reduced motion, step twice from the start. | After 200 ms the samples show 3 and 12 frames. |
| bond · Move the slider to its maximum, then fit all. | Every one of the 24 tiles fits inside the wall. |
| bitty · Open a shell, cycle focus, then close. | The focused pane disappears and the others fill its space. |
| burst · Drag a box by touch. Switch to clip and activate Select notes with Enter. | The simulated PNG has the selected dimensions. The WebM counter finishes after three seconds. |
| banger · Focus the first file, press j twice and k once. | Python, JSON and Python previews appear in order. |
| bring · Retry the failed task, approve it and reset. | Both readers show the merge. Reset restores the blocked task. |
| bssh · Drop and reconnect twice. | The PC advances two lines each time. The phone stays behind until reconnect, then displays both lines. |
| brash · Wrap at 40 columns and switch tabs with arrow keys. Restore 80 columns. | Both examples repair to one command with the quoted string and path intact. |
| bmoi · Edit each side separately. Edit both, then sync. | Single edits propagate either way. Simultaneous edits keep the live value and report the repo backup. |
| beam · Toggle shadows and rounding. | The sample window edges change independently. |
| bls · Reveal hidden files and sort by size. | Dotfiles appear and rows reorder by byte size. |
| bps · Expand and collapse the busiest group. | Child processes and CPU values appear, then hide. |
| bouncer · Compare i3 and Ubuntu options. | Dry runs show different recovery actions without changing the machine. |
| burn · Move usage below and above half. | The pace changes with consumption. |
| blitzcord · Schedule tea and advance the clock. | The reminder fires when due. |
| bar · Choose workspace 2, raise the volume once, return to workspace 1 and lower it. | The editor replaces the shell. All three panels show 45% until you lower the volume back to 40%. |
| board · Replay the swipe, press Backspace, type b, pick blue and press Backspace again. Reset. | The first Backspace removes “red” and its space. The second removes just the space after “blue”. Reset restores “Paint it ”. |
| blooddisk · Open the video directory and go back. | The listing changes and the parent returns. |
| Blood · Inspect the module. | Export names come from the bundled WebAssembly file. |
| Bloodstack · Change opacity and reset. | The background fades and returns to its original strength. |
