# Bloodstack

Explore **29 projects** built with and around Blood. [Play Bullet](https://bloodstack.dev/#bullet), [play Brightwick](https://bloodstack.dev/#brightwick), then [compare frame rates](https://bloodstack.dev/#bvid).

![Bloodstack’s project links over the ruby fluid background](assets/social-preview.png)

Kevin Mok’s independent showcase covers 29 projects with commits by Kevin Mok. Public repositories live in the [Blood Stack GitHub organization](https://github.com/blood-stack). The [official language site](https://blood-lang.org/) belongs to the Blood project. Brightwick and Bullet run their full games. The simulated tools use sample data. They never launch shells, capture your screen, modify files or contact an agent. Benchmark figures link to project sources and describe native runs.

[Play Bullet](https://bloodstack.dev/bullet) for the full-screen rooftop shooter. It opens with a slow-motion shot across a scorched valley. Click to skip the opening. Move the mouse over the game to aim. Right-click once to zoom in and again to zoom out. Use Q or the upper-right selector for Auto, Low, Medium, High and Epic graphics. Auto starts at Epic and tunes the render resolution every second, giving back 10% steps before it drops shadows or effects, so the game holds 60 fps. Press Escape or tap pause to change graphics, volume, sensitivity and debug displays. Sound starts muted.

## Projects

| Project | Try it |
|---|---|
| [Bullet](https://github.com/blood-stack/bullet) | Aim from the rooftop and follow each lethal shot in slow motion. |
| [brightwick](https://github.com/blood-stack/brightwick) | Walk with WASD or the thumbstick. Press E or tap the chat button near a companion. |
| [bvid](https://github.com/blood-stack/bvid) | Pause the video simulation and advance 100 ms to compare the two frame counts. |
| [bond](https://github.com/blood-stack/bond) | Zoom the photo wall, then fit all 24 tiles. |
| [Bloodstack](https://github.com/blood-stack/bloodstack) | Adjust and reset the live fluid background. |
| [boutme](https://github.com/blood-stack/boutme) | Split the terminal in a sample of the [portfolio desktop](https://kevin-mok.com/). |
| [blink](https://bloodstack.dev/blink/) | Compare five platform link cards for a public URL, edit the fields and copy the winning meta tags. |
| [burst](https://github.com/blood-stack/burst) | Drag a region or select the notes to simulate a PNG or a timed WebM. |
| [beam](https://github.com/blood-stack/beam) | Toggle shadows and corner rounding in a compositor prototype. |
| [bps](https://github.com/blood-stack/bps) | Switch between page load, video and idle. Pause the CPU wave to compare the simulated workloads. |
| [bitty](https://github.com/blood-stack/bitty) | Open a terminal pane, cycle focus and close the active shell. |
| [bmux](https://github.com/blood-stack/bmux) | Map two panes’ image IDs to separate slots in the outer terminal. |
| [banger](https://github.com/blood-stack/banger) | Browse a sample directory with j and k to preview pictures and code. |
| [blooddisk](https://github.com/blood-stack/blooddisk) | Compare allocated space with the fork’s apparent-size fallback for phones. |
| [board](https://github.com/blood-stack/board) | Replay a swipe, undo a whole word and compare Backspace after choosing a suggestion. |
| [bar](https://github.com/blood-stack/bar) | Switch i3 workspaces and change the volume on three simulated panels. |
| [bite](https://github.com/blood-stack/bite) | Select a sample phrase and see the X11 selection and clipboard update together. |
| [burn](https://github.com/blood-stack/burn) | Change quota consumption halfway through a usage window. |
| [bring](https://github.com/blood-stack/bring) | Retry a blocked task, approve the merge and compare both log readers. |
| [brash](https://github.com/blood-stack/brash) | Compare the paste repair prototype at 40 and 80 columns. |
| [blitzcord](https://github.com/blood-stack/blitzcord) | Schedule a reminder and advance the sample clock. |
| [bls](https://github.com/blood-stack/bls) | Reveal hidden files and sort by size. Emoji and colors identify file types. |
| [behold](https://github.com/blood-stack/behold) | Jump between highlighted search matches in a short file. |
| [bsrc](https://github.com/blood-stack/bsrc) | Toggle the core library in the color terminal report to compare line counts. |
| [bouncer](https://github.com/blood-stack/bouncer) | Compare simulated i3 and Ubuntu recovery actions. |
| [bssh](https://github.com/blood-stack/bssh) | Disconnect the phone while the PC builds, then replay missed output. |
| [booker](https://github.com/blood-stack/booker) | Reconnect a phone to preview a proposed offline calendar sync. |
| [bmoi](https://github.com/blood-stack/bmoi) | Edit both dotfiles and see which copy wins and which gets backed up. |
| [Beat](https://github.com/blood-stack/beat) | [Make a GitHub contribution poster](https://bloodstack.dev/beat/) and download a 1080p60 loop or PNG. |

Each project has a stable fragment such as `#bond`. The numbered index opens in a drawer below 640 px, sits above the projects through 1920 px and stays in a scrolling sidebar above 1920 px. At either sidebar edge, scrolling continues on the page. From 900 to 1920 px, read down each column from left to right. Escape returns focus to the drawer button. Choose **00 landing** to return to the hero (`#top`) or **01–28** to jump to a project. Both stay in the same tab without resetting demos. The drawer closes automatically. Back and Forward revisit selections. Other links still open in a new tab.

![Phone disconnected while the PC runs a build](screenshots/phone-bssh.png)

## How it works

- `plans/prototype/` contains the static site. HTML keeps project descriptions and source links available at load time. CSS and ES modules provide the layout, controls and demos without a framework or build step.
- `app.js` handles the drawer and original demos. `catalog.js` handles the remaining projects. The folder preview highlights Python, JSON and Markdown locally. `blink/viewer.js` drives the compact inline `#blink` demo.
- `blink/index.html` is the standalone viewer. It loads five cards from `/api/preview`, escaped tags from `/api/meta` and guarded images from `/api/image`; `lib/blink-viewer.mjs` holds the tag and platform rules, and `lib/blink-guard.mjs` pins every public destination.
- Select **Play brightwick** or **Play bullet** to load that game in a frame. Both need WebGL2. Closing a game or opening the other unloads the current game and discards progress. Each game also opens in a new tab.
- `background.js` draws Blood’s `fluid.wasm` through WebGL2. Desktop drags feed the fluid. Native scrolling pauses fluid animation until the page settles. Reduced motion stops the logo reflection and starts the video paused.
- `vercel.json` publishes the static directory. The shared brand assets live under `assets/`.
- On bloodstack.dev, each catalog name has a short link. For example, `/bvid` opens `/#bvid`. Blink, Brightwick and Bullet open standalone. `/boutme` opens the portfolio at kevin-mok.com. Both trailing-slash forms work.
- [Blink](https://bloodstack.dev/blink) starts on bloodstack.dev. Enter a public URL, switch among five estimated cards with the tabs or keys 1–5, edit a field and watch it refetch, expand Audit, and copy the escaped meta tags. The compact `#blink` catalog section keeps its own inline preview and links here.
- Beat lives in `plans/prototype/beat/`. Run `node scripts/publish.mjs` from the sibling Beat checkout. After deployment run `node scripts/publish.mjs --verify` there to compare every release file.
- Bullet lives in `plans/prototype/bullet/`. To refresh the release, run `node scripts/publish.mjs` in the sibling Bullet checkout, then run the site tests. Publish the game files and social-preview.png together, including the WebAssembly, compressed mesh pack and three WebP textures. The CC0 models come from [3DAssets.dev](https://3dassets.dev/assets/fps-survival-forest-outpost-weapon-marksman-rifle-e20c7bc2) and [Mint](https://mint.gg/free-3d-models). [Poly Haven](https://polyhaven.com/) provides the terrain materials and sky.
- Vercel redirects `/brightwick` to `/brightwick/` and forwards the page and its assets to [the standalone game](https://brightwick-hp.vercel.app/). Publish the compiled game there to update both URLs without redeploying Bloodstack. The local static server redirects game requests to that standalone site.

## Tech stack and why chosen

- **Blood compiled to WebAssembly.** `fluid.wasm`, Bullet and Brightwick are compiled output, so the demos run the same compiler as the native tools. The fluid fills the page background, which makes the language claim visible instead of asserted.
- **HTML, CSS and ES modules with no framework or build step.** `plans/prototype/` is served as-is, so a reader runs one command and sees the finished site; nothing needs bundling or installing to check the layout.
- **WebGL2 for the background and the games.** `background.js` sends drags into Blood's fluid pass on the GPU, and native scrolling pauses it so animation never fights the page.
- **Node 22 with `node:test` and Playwright on Chrome.** Layout, demos, sidebar, wheel and selection behaviour are checked in a real browser, so CSS-only regressions fail locally instead of in review.
- **Vercel static hosting plus functions.** `vercel.json` publishes the files, and Blink's `/api/preview`, `/api/meta` and `/api/image` routes fetch, guard and proxy link previews in the same deployment, so no second service needs keeping alive.

## Run locally

Use Node 22 and pnpm. The server needs no package installation.

```sh
pnpm start
```

The server binds to `0.0.0.0` and picks a free port starting at 3000. Open the printed local URL. With Tailscale connected, use the verified phone URL over mobile data.

## Verify changes

Run the Node tests from the repository root. For browser checks, install Google Chrome and set `PLAYWRIGHT_FROM` to the absolute path of a package.json that resolves `@playwright/test`. Each check starts its own temporary server.

```sh
node --test plans/prototype-checks/*.test.mjs
node plans/prototype-checks/demos.mjs
node plans/prototype-checks/catalog.mjs
node plans/prototype-checks/sidebar.mjs
node plans/prototype-checks/hack.mjs
node plans/prototype-checks/selection.mjs
node plans/prototype-checks/wheel.mjs
node plans/prototype-checks/waves.mjs
```

Use the [manual checks](docs/smoke-tests.md) for touch, keyboard, screen sizes and motion. To refresh screenshots, run `node plans/prototype-checks/screenshots.mjs`. The social preview generator `node scripts/social-preview.mjs` writes the source image and its deployed copy. `node scripts/profile-shots.mjs <dir>` captures the organization profile previews from the same page, including the live Blink card when network access is available.

## Credits and licence

The fluid (`fluid.wasm`), its drawing code and the ink and stamp styling come from or are adapted from Blood's site, [MIT, Copyright (c) 2026 Anomaly](plans/prototype/LICENSE-blood). [Hack Regular and Bold](https://github.com/source-foundry/Hack/tree/a737c121cabb337fdfe655d8c7304729f351e30f/build/web/fonts) are self-hosted with the [upstream notices](plans/prototype/fonts/LICENSE-Hack.md). The inline logo uses Hack Bold outlines with −0.035em tracking. Its reflection follows the fluid and stays still with reduced motion.

No licence file covers this page's own code; the third-party assets keep the licences above.

Run `node --test tests/blink.test.mjs tests/blink-viewer.test.mjs` for Blink. The standalone viewer needs the Vercel functions. They read up to 512 KiB of public HTTP(S) HTML on default ports, follow up to four redirects, and proxy only PNG, JPEG or WebP images up to 8 MiB. JavaScript-only pages and sites blocking automated requests may have incomplete or unavailable previews.

### Restore Git deployments

The Vercel project `blood-home` tracks `blood-stack/bloodstack` on `main`. Blink and Bullet ship from this repository. Brightwick runs on a separate project.
If the link disappears, check [Vercel GitHub App](https://github.com/apps/vercel/installations/new) access to this repository. In a checkout linked to `blood-home`,
use Python 3.10+ and the authenticated Vercel CLI to run `scripts/executable_vercel-git --dry-run`.
Run `scripts/executable_vercel-git` to connect. It never disconnects another repository.
Check the next push using the [production smoke test](docs/smoke-tests.md#production-delivery).
