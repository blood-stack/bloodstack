# Bloodwork

A home page for Kevin Mok's eight native tools written in [Blood](https://github.com/anomalyco/blood). Every project gets a small demo to play with, and Blood's own fluid simulation runs behind the page: tap to splash, drag to stir, hold to pull.

**Live: https://blood-home.vercel.app**

This is a working prototype; blood.kevin-mok.com does not point to it yet. It is not the official Blood site, which is [blood-lang.org](https://blood-lang.org/).

![The Bloodwork home page on a desktop, with dark red liquid behind the title](screenshots/desktop-home.png)

## On a phone

| Home | brash | bitty |
|---|---|---|
| ![Home page](screenshots/phone-home.png) | ![A broken paste after repair](screenshots/phone-brash.png) | ![Four tiled shells and two measurements](screenshots/phone-bitty.png) |

| banger | bvid | bssh |
|---|---|---|
| ![A file list with a moon preview](screenshots/phone-banger.png) | ![The same motion at two frame rates](screenshots/phone-bvid.png) | ![The phone disconnected while the PC shell keeps running](screenshots/phone-bssh.png) |

| bring | bmoi | bond |
|---|---|---|
| ![Tasks to approve and their log](screenshots/phone-bring.png) | ![Two matching copies of one file](screenshots/phone-bmoi.png) | ![A wall of sample pictures with a zoom slider](screenshots/phone-bond.png) |

The files, tasks and pictures in the demos are samples. The measurements come from each project's own repository.

## Run it

```sh
pnpm start
```

`pnpm start` runs `scripts/serve.mjs` (installed by `serve-web --init`). It picks a free port starting at 3000, binds `0.0.0.0`, and prints both the local URL and a tailnet URL for testing on a phone.

Plain static fallback:

```sh
python3 -m http.server 8000 --directory plans/prototype
```

Open http://localhost:8000. There is no build step and nothing to install.

To retake the screenshots, run `node plans/prototype-checks/screenshots.mjs`. It needs Google Chrome and a checkout with `@playwright/test`; set `PLAYWRIGHT_FROM` to that checkout's `package.json`.

## Projects

[brash](https://github.com/Kevin-Mok/brash), [bitty](https://github.com/Kevin-Mok/bitty), [banger](https://github.com/Kevin-Mok/banger), [bvid](https://github.com/Kevin-Mok/bvid), [bssh](https://github.com/Kevin-Mok/bssh), [bring](https://github.com/Kevin-Mok/bring), [bmoi](https://github.com/Kevin-Mok/bmoi), [bond](https://github.com/Kevin-Mok/bond)

## Credits

The fluid (`fluid.wasm`), its drawing code and the ink and stamp styling come from or are adapted from Blood's site, [MIT, Copyright (c) 2026 Anomaly](plans/prototype/LICENSE-blood). Fonts: [OpenMono](plans/prototype/fonts/OpenMono-OFL.txt) and [Anton](plans/prototype/fonts/anton-OFL.txt), both under the SIL Open Font License.

The design and remaining work are in [the plan](plans/blood-home.md).
