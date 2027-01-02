# Bloodstack smoke tests

Start the site with `pnpm start` from the repository root. Open the printed URL in Chrome, check navigation at each width, then run these examples twice to catch stale state.

## Navigation and motion

| Action | Expected |
|---|---|
| Scroll rapidly with Bite, let it coast, then press Page Down and follow a project link. | The fluid holds its frame through scrolling and resumes 150 ms after both wheel input and page movement stop. Reduced motion keeps it still. |
| At 320 px, open the project drawer. Press Shift+Tab, Tab, then Escape. Repeat with reduced motion. | Focus moves from Close to Beat, back to Close, then to the opener. The page stays still behind the drawer. |
| Change the bond zoom, tap the last drawer link, then go Back. | The drawer closes and Beat appears in the same tab. Back restores the previous location with zoom unchanged. |
| From Beat, choose **00 landing** in the drawer, inline index or sidebar. Go Back. | The drawer closes and the hero at `#top` receives focus in the same tab. Back returns to Beat. Bullet stays 01 of 36. |
| Resize an open drawer through 640 px, then back to phone width. | The landing link takes focus, then the drawer button. The page remains scrollable. |
| At 768 and 1440 px, choose a numbered project and open a source link. Only the source opens a new tab. Check the index at 1913 px. Above 1920 px, keep scrolling past the last sidebar entry. | All 36 entries stay readable, starting with Bullet and Brightwick. At 1440 and 1913 px, the columns run 01–12, 13–24 and 25–36 from top to bottom. The sidebar stays separate from the main column and Beat is reachable. Further wheel input moves the page. |
| Glance at the top-right frame trace. Scroll through a heavy demo, then let the page settle. | The trace plots the last six seconds of frame rate beside the number. Dips pull the line down and it recovers, the widget stays in its border, and on phones it sits below the project drawer button. |
| Drag the desktop background, then try text selection and vertical scrolling on a phone. Enable reduced motion and reload. | Fluid responds where WebGL2 is available. Normal phone selection and scrolling work. The logo reflection stays still and bvid starts paused. |
| Look at the three hero links, then hover each one. | The red icons read clearly: the GitHub octocat, a terminal prompt and a Blood droplet. A thin red underline hugs each label, and it thickens and the icon lifts on hover. |

## Demos

| Action | Expected |
|---|---|
| Bullet · Visit `#bullet`. Press Enter on Play bullet or tap the poster. Move the mouse over the game without clicking. Right-click twice, pausing between clicks. Fire, release the pointer with Escape and close. Open the standalone link. | Hover aims without firing. Zoom stays on until the second right-click. The game downloads on demand. A lethal hit plays in the frame. Closing unloads it and returns focus to Play bullet. Opening the other game also unloads the first. The link opens /bullet/ in a new tab. |
| Bullet · Visit `/bullet` and reload. Fire once, then swipe over the scope on a touch screen. | The URL gains a slash. The opening flies past a spinning projectile. The rifle returns after a close hit. Firing shows another replay and the swipe moves the reticle without scrolling the page. |
| Bullet · Check the eclipse, stone ruins, rifle, walkers and ground. Choose Epic, reload, then press Q or use the selector on touch. Open Settings, leave FPS & resolution on, and watch the readout while walking and scoping. | The textured scene loads under /bullet/. Epic persists through reload. Switching back to Auto preserves the five-round magazine. Auto holds near 60 FPS by moving the internal resolution in small steps before it changes the preset, and the readout shows that size changing. |
| brightwick · Visit `#brightwick`, play, press T, choose Living room, then press B and 7 or choose Menu → Dance → Break. Toggle Dance with family. Walk to stop and toggle names. Close and reopen. Try the new-tab link. | The Brightwick 4.3 poster shows all four dancers above the Play label. Whisper My Name plays while the family dances by the OVO fireplace. The game loads only on request. Kevin moves and the labels appear. Closing restores focus to Play brightwick. Reopening starts a fresh game. On production the frame and new tab use `/brightwick/`. Open `/brightwick` directly and reload. The address gains a trailing slash and the game still runs. |
| bvid · With reduced motion, step twice from the start. | After 200 ms the samples show 3 and 12 frames. |
| bond · Move the slider to its maximum, then fit all. | Every one of the 24 tiles fits inside the wall. |
| bnoti · Send four notes, close one, close all, then pause and send two more. | The newest note sits on top and the fifth reads "(1 more)". Close one drops the top row, close all empties the stack, and paused notes wait until Pause is released. |
| bdragon · Press Next twice, then drag the picture onto the box. Repeat with **Drop all three**. | The count reads 3 / 3 and Next turns off. The box lists all three file names either way. |
| Bloodstack · Change opacity and reset. | The background fades and returns to its original strength. |
| boutme · Split the terminal twice. | The frame graph opens below the terminal and closes again. The portfolio link opens kevin-mok.com. |
| blink · Watch `#blink` load Bullet, switch tabs, enter a URL and clear it. | The inline card and metadata sources load automatically. Google shows `<title>`, Slack shows `og:title`. Entering example.com keeps the URL visible; an empty submit restores Bullet and the Example label. Open Blink launches the standalone page. |
| [Blink](https://bloodstack.dev/blink) · Load the page, switch to Google, edit Title, expand Audit. | The card starts on bloodstack.dev. Google shows the `<title>` headline, the edit refetches with `title from edit`, and the audit lists winning tags. |
| Blink · Copy `<meta>` tags and request `/api/image?url=https%3A%2F%2Fbloodstack.dev%2Fsocial-preview.png`. | The clipboard holds escaped tags; the image response is `image/png` near 224 kb. |
| Blink · Request `/api/preview?url=http%3A%2F%2F169.254.169.254`. | `502` with a JSON error; private addresses stay blocked. |
| burst · Drag a box by touch. Switch to clip and activate Select notes with Enter. | The bordered preview shows the selected area at the reported size. Clip mode hides it. The WebM counter finishes after three seconds. |
| beam · Toggle shadows and rounding. | The sample window edges change independently. |
| bps · Pause and play the wave. Choose Video, collapse Browser × 3, select Idle, then expand again. | Page load spikes, Video stays high with GPU at 52%, and Idle stays near the baseline. Reduced motion shows a static trace without a pause button. |
| bitty · Open a shell, cycle focus, then close. | The focused pane disappears and the others fill its space. |
| bmux · Isolate image IDs. | Both panes send image 1. The outer terminal uses slots 1 and 2. |
| banger · Focus the first file, press j twice and k once. | Python, JSON and Python previews appear in order. |
| blooddisk · Switch to the phone mount. | The sample reports zero allocated bytes and displays 6 GB of video and 3 GB of photos. |
| board · Replay the swipe, press Backspace, type b, pick blue and press Backspace again. Reset. | The first Backspace removes “red” and its space. The second removes just the space after “blue”. Reset restores “Paint it ”. |
| bar · Choose workspace 2, raise the volume once, return to workspace 1 and lower it. | The editor replaces the shell. All three panels show 45% until you lower the volume back to 40%. |
| bite · Select the phrase. | Both simulated buffers show “red moon”. |
| burn · Move usage below and above half. | The pace changes with consumption. |
| bring · Retry the failed task, approve it and reset. | Both readers show the merge. Reset restores the blocked task. |
| brash · Wrap at 40 columns and switch tabs with arrow keys. Restore 80 columns. | Both examples repair to one command with the quoted string and path intact. |
| blitzcord · Schedule tea and advance the clock. | The reminder fires when due. |
| bls · Reveal hidden files and sort by size. | Dotfiles appear and rows reorder by byte size. |
| behold · Choose Next match twice. | Highlight moves to line 4 then returns to line 2. |
| bouncer · Compare i3 and Ubuntu options. | Dry runs show different recovery actions without changing the machine. |
| bssh · Drop and reconnect twice. | The PC advances two lines each time. The phone stays behind until reconnect, then displays both lines. |
| booker · Connect the phone. | Both times show 15:00. Toggle back to see the offline sample again. |
| bmoi · Edit each side separately. Edit both, then sync. | Single edits propagate either way. Simultaneous edits keep the live value and report the repo backup. |
| Beat · Open the poster, enter a GitHub username and download the result. | The PNG and four-second 1080p60 MP4 show the requested handle and dates. Peak days pulse over moving fluid. |
| bpdf · Pick Operators, Outlines, Glyph cache and Not started. | Each card names its file; the last says no window opens a PDF yet and the report line stays `PASS core passed=129`. |
| bskills · Pick blood-web, then blood-taste. | Each shows its remit and one cited path (`bullet/scripts/build.mjs`, then `official/blood-code/docs/style.md`), under `PASS all 9 skills`. |
| bspotify · Press Play, Seek ahead, Pause, Resume, Stop, then Phone sends the same play. | The clock reads 17 s on the wall and 7 s heard; the replay leaves the total at 7 s. |
| blunge · Open Play blunge from `#blunge` and from `/blunge`. | The arena loads inside the card and focuses, the card closes back to the poster, and the standalone page plays with no network request beyond the page itself. |

## Production delivery

| Action | Expected |
|---|---|
| Run `python3 -B -m unittest discover -s tests -p test_vercel_git.py`. | The CLI and simulated Git connection checks pass. |
| Run `scripts/executable_vercel-git --dry-run --json`. | The linked project reports `connected: true` for blood-stack/bloodstack on main. A false result requires GitHub App access and the connection command. |
| After a normal push to main, inspect the production deployment in Vercel and open [Blink](https://bloodstack.dev/blink). | The Git-triggered build is READY with the pushed SHA. Blink accepts another URL. A CLI deployment alone does not verify the trigger. |

## Project short links

| Action | Expected |
|---|---|
| Run `node --test tests/project-links.test.mjs` after changing the catalog. | Each catalog section has a short link. Beat, Blink, Boutme and both games keep their standalone destinations. |
| On bloodstack.dev, open /blink, /brightwick and /bullet with and without a final slash. | Blink shows “Example” beside the Bullet link. Submit example.com to hide the label, then submit an empty field to restore it. Both games load their own Wasm and controls. |
| Open /bvid, /burst/, /boutme and /unknown-project. | The first two scroll to their named demos. Boutme opens kevin-mok.com. The unknown path returns 404. |
| Open /burst at 320px and desktop widths, press Tab, then select Beam. | A padded red glow follows the selected project without horizontal scrolling. The focused link keeps its own outline. |
