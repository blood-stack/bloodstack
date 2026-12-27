# bloodstack

**Nine native tools written in Blood, with a demo you can play for each.**

**[Live: blood.kevin-mok.com](https://blood.kevin-mok.com)** · [Mirror on Vercel](https://blood-home.vercel.app)

![bloodstack's home page: the bloodstack logo, a red blood drop over two stacked chevrons with the bloodstack wordmark, above stamped links to nine projects, over dark red fluid](screenshots/desktop-home.png)

bloodstack is Kevin Mok's home page for nine native tools built in [Blood](https://github.com/anomalyco/blood), a pre-alpha compiled language. Shrunken screenshots did not stay readable on a phone screen, so every project gets a small working demo instead: drag a wall of pictures, pick a file to preview, approve an agent task, drop a phone connection, watch motion at two frame rates, tile terminal shells, repair a broken paste, sync a dotfile. Blood's own fluid simulation, compiled to WebAssembly, runs behind the page and answers taps, drags and holds. It is a working prototype, and it is not the official Blood site; that is [blood-lang.org](https://blood-lang.org/).

## What you can try

| Project | What it is | Demo, and what is not built yet |
|---|---|---|
| [bvid](https://github.com/Kevin-Mok/bvid) | A Linux video player that keeps 4K60 on the graphics card, with controls in your terminal. | Watch the same motion at 19 and 155 frames a second. The wallpaper and screensaver modes are not built yet. |
| [bond](https://github.com/Kevin-Mok/bond) | A photo viewer built so zooming never waits, with pictures stored in a format the GPU reads directly. | Drag the zoom slider across a wall of sample pictures. There is no viewer window yet; the timings are test results. |
| [bitty](https://github.com/Kevin-Mok/bitty) | A see-through X11 terminal that tiles its shells in golden-ratio splits. | Open and close shells to see the same inward spiral with every split halved, beside its 67 ms startup and 14.8 MB memory results against Kitty. There is no everyday launch mode yet, only a timed session. |
| [burst](https://github.com/Kevin-Mok/burst) | A Print-key screenshot tool for X11: drag a box for a bordered PNG on the clipboard, or record it as a WebM clip. | Drag across a sample window to dim the outside and stamp the size, or switch to clip to watch a recording tick. X11 only; clips stop after a fixed length. |
| [banger](https://github.com/Kevin-Mok/banger) | A ranger rewrite that reads your own `rc.conf`, in the terminal or in a window. | Pick files in a sample folder to preview them. A 100,000-file folder takes 415 ms to open; the target is 300 ms. |
| [bring](https://github.com/Kevin-Mok/bring) | Runs Claude, Codex, OpenCode and agy in separate sandboxes, and waits for your approval before merging. | Approve sample tasks and read the shared log. The desktop window is not written yet. |
| [bssh](https://github.com/Kevin-Mok/bssh) | A Pixel 9 terminal for a Linux PC; the shell keeps running when the phone loses its connection. | Drop the connection and watch both ends stay in one session. Keyboard checks on the real phone are still pending. |
| [brash](https://github.com/Kevin-Mok/brash) | A fish-compatible shell that repairs commands copied out of AI terminals. | Switch between a real broken paste and its repaired form. The paste rules run as a prototype; the interactive shell is not built. |
| [bmoi](https://github.com/Kevin-Mok/bmoi) | Keeps a folder of dotfiles and your live files in step, without asking questions. | Change either copy of a sample file and watch the other follow. It never syncs deletions. |

A numbered project index jumps to each section by `#slug`; every section heading links back to itself, and burst shows a real capture from the tool as a preview. On a widescreen desktop (1760px and up) the index is a fixed sidebar in the empty margin left of the content column, 264–384px wide with 50%-opaque cards so the fluid shows behind them, so the projects keep the full width and the list stays in view while scrolling. Between 640px and 1759px it sits above the first project as an inline card grid. On a phone the index lives behind a fixed top-right "the nine" hamburger that opens a right-side drawer, so the page opens on the first project instead of a screen of cards. The label and drawer title read the project count from the page, so they follow new projects. The files, tasks and pictures in the demos are samples. The measurements come from each project's own README or docs, and the page repeats each condition.

## On a phone

| Home | burst | bond |
|---|---|---|
| ![Home page](screenshots/phone-home.png) | ![A notes window with a dragged selection, dimmed outside and a dashed border](screenshots/phone-burst.png) | ![A wall of sample pictures with a zoom slider](screenshots/phone-bond.png) |

| banger | bring | bssh |
|---|---|---|
| ![A file list with a moon preview](screenshots/phone-banger.png) | ![Tasks to approve and their log](screenshots/phone-bring.png) | ![The phone disconnected while the PC shell keeps running](screenshots/phone-bssh.png) |

| bvid | bitty | brash |
|---|---|---|
| ![The same motion at two frame rates](screenshots/phone-bvid.png) | ![Four tiled shells and two measurements](screenshots/phone-bitty.png) | ![A broken paste after repair](screenshots/phone-brash.png) |

| bmoi | | |
|---|---|---|
| ![Two matching copies of one file](screenshots/phone-bmoi.png) | | |

## How it works

- `plans/prototype/` is the site: `index.html`, `style.css`, `app.js`, `background.js`, `fluid.wasm`, two Hack webfonts and the brand files (`bloodstack-logo.svg`, `bloodstack-favicon.svg`, `bloodstack-icon.png`, `social-preview.png`). `vercel.json` publishes that directory as a static site. The brand source assets live in `assets/` and are copied into the site directory.
- The demos are drawn in HTML and SVG with small state machines in `app.js`. The banger file previews use a small dependency-free highlighter for Python, JSON and Markdown, tested with `node --test plans/prototype-checks/highlight.test.mjs`.
- The background is Blood's own fluid, compiled to WebAssembly and drawn in WebGL2 at 55% opacity. It listens to pointer and passive touch events, so a vertical drag still scrolls the page. On desktop, mouse drags over the page feed the fluid instead of selecting text or dragging links; links, buttons, sliders and the demos keep their clicks, and wheel scrolling is unchanged. Phones keep normal text selection.
- Plain HTML, CSS and ES modules: no framework, no dependencies, no build step.

## Tech stack and why

| Layer | Choice | Why |
|---|---|---|
| Page | Plain HTML, CSS and ES modules | The same tracked files open from disk and deploy to Vercel, so there is nothing to build or version separately. |
| Fluid background | Blood's `fluid.wasm`, drawn in WebGL2 | The page shows the language's own compiled output instead of a mock. |
| Demos | HTML, SVG and small JS state machines | `app.js` carries every demo in about 16 KB, so no framework or dependency is needed. |
| Local server | `scripts/serve.mjs`, zero dependencies | One `pnpm start` works on any Node 22 machine, picks a free port and binds `0.0.0.0` so a phone can reach it. |
| Deploy | `vercel.json` with a static output directory | Publish the pushed revision separately with `vercel deploy --prod` from a clean, linked checkout. No build step is needed. |
| Checks | `node --test`, plus Playwright borrowed from a sibling checkout | Real browser tests and screenshots stay reproducible without adding a dependency here. |

## Run it

```sh
pnpm start
```

`pnpm start` runs `scripts/serve.mjs` (installed by `serve-web --init`). It picks a free port starting at 3000, binds `0.0.0.0`, and prints the local URL plus a tailnet URL when Tailscale is connected. Node 22 and pnpm were used; there are no project dependencies to install and no build step.

Plain static fallback:

```sh
python3 -m http.server 8000 --directory plans/prototype
```

Open http://localhost:8000.

## Retake the screenshots

```sh
node plans/prototype-checks/screenshots.mjs
```

The script needs Google Chrome and a checkout whose `package.json` can resolve `@playwright/test`; set `PLAYWRIGHT_FROM=/path/to/checkout/package.json` to point at it. It writes the PNGs in `screenshots/`.

Check that a desktop drag selects nothing, a phone still selects text, and links, sliders and scrolling still work:

```sh
node plans/prototype-checks/selection.mjs
```

Check the sidebar, inline index and drawer. The Hack check also verifies Chrome’s rendered fonts, reduced motion and narrow layouts.

```sh
node plans/prototype-checks/sidebar.mjs
node plans/prototype-checks/hack.mjs
```

The social preview uses the same setup and writes `assets/social-preview.png` (1280 × 640) plus the copy the site serves for its `og:image` tag:

```sh
node scripts/social-preview.mjs
```

## Projects

[bvid](https://github.com/Kevin-Mok/bvid), [bond](https://github.com/Kevin-Mok/bond), [bitty](https://github.com/Kevin-Mok/bitty), [burst](https://github.com/Kevin-Mok/burst), [banger](https://github.com/Kevin-Mok/banger), [bring](https://github.com/Kevin-Mok/bring), [bssh](https://github.com/Kevin-Mok/bssh), [brash](https://github.com/Kevin-Mok/brash), [bmoi](https://github.com/Kevin-Mok/bmoi)

## Credits and licence

The fluid (`fluid.wasm`), its drawing code and the ink and stamp styling come from or are adapted from Blood's site, [MIT, Copyright (c) 2026 Anomaly](plans/prototype/LICENSE-blood). [Hack Regular and Bold](https://github.com/source-foundry/Hack/tree/a737c121cabb337fdfe655d8c7304729f351e30f/build/web/fonts) are self-hosted with the [upstream notices](plans/prototype/fonts/LICENSE-Hack.md). The inline logo uses Hack Bold outlines with −0.035em tracking. Its reflection follows the fluid and stays still with reduced motion.

No licence file covers this page's own code; the third-party assets keep the licences above.

The design and remaining work are in [the plan](plans/blood-home.md).
