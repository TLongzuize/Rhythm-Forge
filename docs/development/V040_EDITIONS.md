# RHYTHM FORGE v0.4.0 — WINTER FORGE 2026 editions

The three distributions share version `0.4.0`, the same gameplay, generators, UI source, local account system and RF-USP 1.0 files.

| Content and features | Web Edition | Full Edition | Lite Edition |
|---|---|---|---|
| Gameplay, mobile controls, V1/V2/V3, ScoreV2, Unified Difficulty, RP 2.0, Editor, replay and both autoplay modes | Included | Included | Included |
| Practice Studio, Pattern Trainer, PB Rival, Setlists, performance analysis, skins, modifiers, progression, achievements | Included | Included | Included |
| Local accounts, encrypted and plain RF-USP, Smart Merge, Time Machine | Included | Included | Included |
| Imported audio, custom menu music, NEON CIRCUIT and its four demo charts | Included | Included | Included |
| Profile and Performance PNG | Included | Included | Included |
| Winter Postcard PNG for a completed passport | Illustrated | Illustrated | Offline gradient with character and song options |
| Winter Forge theme and non-gameplay ornamentation | Included | Included | Included |
| The Lost Aurora, Frost Warden, seasonal music, campaign art and charts | Served by Web | Bundled | Unavailable |
| Existing seasonal play history, passport, rewards, currencies and equipped items in saves | Preserved | Preserved | Preserved |
| Offline after distribution | Prepare explicitly from Version archive | Open the HTML | Open the HTML |

Artwork-backed seasonal backgrounds only render where the artwork ships. Lite preserves the selection in RF-USP and keeps lightweight awarded effects, titles and frames. It can display and export historical seasonal data without the original chartbook. Transferring between file origins, browsers and devices uses RF-USP. In Save Manager choose **Full backup with charts and replays** and select **Include imported media** to transfer your music. An account-only save is enough for seasonal progression.

## Build and verify locally

From the repository root, run `npm run release:local` (Python 3.11+). It prepares the following outputs.

- `dist/` contains the production Web Edition. Serve it over HTTPS or localhost, including on a URL subpath if needed.
- `artifacts/v0.4.0/Rhythm-Forge-v0.4.0-WINTER-FORGE-2026-Full.html`
- `artifacts/v0.4.0/Rhythm-Forge-v0.4.0-WINTER-FORGE-2026-Lite.html`
- `artifacts/v0.4.0/Rhythm-Forge-v0.4.0-WINTER-FORGE-2026.zip` contains both HTML files, production `Web/`, license, credits, recordings manifest, notes and guides.

The old local filename without an edition suffix aliases Full for existing links. To build a single file, run `python3 scripts/build-artifact.py /absolute/path/output.html --edition lite` or substitute `full`. Omitting the edition flag still builds Full.

The shared index identifies Web. The standalone bundler sets the edition marker before embedding shared modules. `rf-edition.js` is the runtime capability source. The Full manifest uses the 23 recordings in `public/winter/recordings.json` and the matching scene art plus map and boss art. Lite omits those payloads and the entire campaign chartbook, including historical chart definitions. Seasonal rules and metadata stay in both to interpret historical saves. Lite never falls back to a network URL for an excluded asset. Its Version archive retains an optional, user-triggered online release check.

### Files changed for this edition work

- Runtime and UI · `rf-edition.js`, `index.html`, `app.js`, `rf-winter-ui.js`.
- Build and CI · `scripts/build-artifact.py`, `scripts/build.py`, `scripts/build-local-release.py`, `scripts/syntax-check.mjs`, `.github/workflows/pages.yml`, `.github/workflows/release.yml`, `.github/workflows/prerelease.yml`.
- Verification · `tests/standalone-bundle.test.js`, `tests/fixtures/v040-winter-completed.rfsave`, `scripts/browser-v040-editions.cjs`, `scripts/browser-v040-device-matrix.cjs`, `scripts/browser-v040-playback.cjs`, `scripts/browser-v040-winter-touch.cjs`, `scripts/benchmark-v040-editions.cjs`.
- Documentation · `README.md`, `CHANGELOG.md`, `docs/development/V040_EDITIONS.md`, `docs/development/V040_PLAYER_GUIDE.md`, `docs/development/V040_RELEASE_NOTES.md`, `docs/development/V040_RELEASE_GATES.md`, `docs/development/V040_HANDOFF.md`, `docs/development/V040_REQUIREMENTS.md`.

The edition adds a small build-time configuration and a runtime capability flag. It uses the existing single-file bundler, account store, save schema and gameplay services. No additional production dependencies are required. The single-file bundler still has its pre-existing dependency on exact module and asset markers. The bundle tests cover edition metadata, identical demo audio and V3 worker source, offline fonts, and the omission of Winter assets from Lite.

### Local checks

Run `npm run typecheck`, `npm test`, and `git diff --check` before generating the package. Browser scripts require a local Playwright Core install and matching browser binaries. The edition matrix uses the simulated completed campaign save in `tests/fixtures/v040-winter-completed.rfsave`. Start the production preview before running it.

```sh
npm run preview
RF_VERIFY_WEB_OFFLINE=1 RF_VERIFY_WEB_URL=http://127.0.0.1:4174/ node scripts/browser-v040-editions.cjs chromium firefox webkit
RF_VERIFY_LITE=1 node scripts/browser-v040-device-matrix.cjs
node scripts/benchmark-v040-editions.cjs
```

Local evidence is under `artifacts/v0.4.0/qa/` with the `lite-` prefix. The [release gates](V040_RELEASE_GATES.md) track physical-device and human-playtest requirements.

## Verified candidate

All 250 Node tests passed, up from 249 in the inspected checkout. Chromium, Firefox and Playwright WebKit each passed startup, campaign availability, demo audio, portrait/landscape viewport checks, encrypted Full → Lite → Full → Web transfer, repeat merge and Lite Time Machine restore. The round-trip compares seasonal progress, equipped cosmetics and every original ledger and play record. Standalone fixtures reported zero HTTP requests. Chromium also passed Lite V1/V2/V3 generation from a local WAV and preserved imported media and 12 charts in an encrypted full backup restored into Full. The offline PNG tests cover Share Performance, Profile and Winter Postcard. Chromium touch simulation covered chords, holds, cancellation, resume, retry, Practice and Options in both orientations.

Chromium loaded the production Web build from `/Rhythm-Forge/`, opted into offline access, reloaded with the network disabled and successfully read a byte range from a cached Winter recording. Full played a campaign stage offline on all three engines.

The dedicated playback fixture passed mid-hold pause, countdown interruption, rotation by viewport resize, audio gesture recovery and hold re-grab on Chromium and Firefox. WebKit passed ordinary pause and exit in the edition matrix. The dedicated fixture timed out activating Pause while a hold was active on both Full and Lite, so the WebKit mid-hold and recovery path remains open.

## Standalone asset accounting

Decimal MB counts bytes embedded in the HTML, including base64 overhead where applicable.

| Payload | Full | Lite |
|---|---:|---:|
| Winter soundtrack, 23 recordings | 71.33 MB | — |
| Winter artwork, 25 files | 7.78 MB | — |
| Winter chartbook, 88 active charts plus historical definitions | 10.31 MB | — |
| Identical NEON CIRCUIT WAV | 5.64 MB | 5.64 MB |
| Shared game, workers, styles, fonts and edition packaging | 1.55 MB | 1.55 MB |
| **Total** | **96.62 MB** | **7.19 MB** |

Lite is 92.56% smaller than the Full candidate. The prior standalone measured 96,614,368 bytes. The size falls below the preferred 20 MB cap by omitting the event payloads. The original demo recording, core chart generation and timing code are retained.

## Startup and gameplay measurements

Three cold runs per edition on the same Intel Mac, Chromium 143.0.7499.4, offline, 360×800 mobile emulation, Reduced Motion, 4× CPU throttling and cache disabled. Each run used a fresh browser. Times and memory values are medians of the three runs. The interactive measurement ends when Song Select opens after Skip Intro. Peak memory is the highest sampled renderer RSS during startup, sampled about every 200 ms. RSS includes browser renderer overhead. The gameplay measurement covers the same normal demo from audio seconds 2–8 and uses animation-frame callbacks.

| Metric | Full | Lite |
|---|---:|---:|
| First contentful paint | 0.19 s | 0.18 s |
| Ready prompt | 12.99 s | 3.29 s |
| Interactive Song Select | 14.00 s | 4.06 s |
| Sampled peak renderer RSS | 622 MiB | 222 MiB |
| Demo frame rate | 39.3 fps | 60.0 fps |
| Demo 95th-percentile frame time | 33.4 ms | 16.7 ms |

These results describe this emulated workload. Device RAM, audio latency, and performance across a broad library require hardware tests. Headless intro checks cover animation, skip fade and Reduced Motion. Real-display flicker and dropped frames still need a physical check.

## Release status

The three builds are ready for local review. Public release qualification is **NO-GO** while the mandatory physical-device and human campaign/balance checks remain open. The local workflow builds all release assets. The GitHub Actions configuration points to that same packaging script and the production Web build. The remote jobs still need verification when authorized.
