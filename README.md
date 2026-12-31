<div align="center">

<img src="public/favicon.svg" width="88" alt="Rhythm Forge logo" />

# Rhythm Forge v0.5.0

### FORGE UNIVERSE

**A four-lane rhythm game, chart generator, and editor that runs in your browser.**

<div align="center">

![Update Status](https://img.shields.io/badge/v0.6.0-Delayed-f59e0b?style=flat-square)
![Patches](https://img.shields.io/badge/v0.5.x-Coming%20Soon-7a5cff?style=flat-square)

</div>

> **Development Update:**  
> **v0.6.0 has been delayed** as the development of **RF Generator V3** is taking longer than expected. In the meantime, **v0.5.x patches** will be released soon.
>
> Thank you for supporting **Rhythm Forge**!
>
> *Best regards,*  
> **Forge404 Studio™**

![Version 0.5.0](https://img.shields.io/badge/version-v0.5.0-7a5cff?style=flat-square)
![Status Alpha](https://img.shields.io/badge/status-Alpha-f59e0b?style=flat-square)
![License MIT](https://img.shields.io/badge/license-MIT-2563eb?style=flat-square)

[**Play online**](https://tlongzuize.github.io/Rhythm-Forge/) · [Downloads](https://github.com/TLongzuize/Rhythm-Forge/releases) · [Lite Edition](https://github.com/TLongzuize/Rthythm-Forge-Lite/tree/main) · [Changelog](CHANGELOG.md) · [Report an issue](https://github.com/TLongzuize/Rhythm-Forge/issues/new)

<img src="public/winter/expedition.jpg" width="760" alt="The snowy Winter Forge expedition landscape" />

</div>

## Contents

| Players | Creators | Project |
|---|---|---|
| [Choose an edition](#choose-an-edition) | [Chart generator](#chart-generator) | [Run and test locally](#run-and-test-locally) |
| [What’s new](#whats-new-in-v050) | [Chart editor](#chart-editor) | [Deployment](#deployment) |
| [Getting started](#getting-started) | [Scoring and timing](#scoring-and-performance-analysis) | [Project structure](#project-structure) |
| [How to play](#how-to-play) | [Settings](#settings) | [Known limitations](#known-limitations) |
| [Backups and privacy](#data-and-privacy) | [Autoplay and replays](#autoplay-replay-and-local-rank) | [Credits and license](#credits) |
| [Troubleshooting](#troubleshooting) | [Feature overview](#features) | [Contributing](#contributing) |

## Choose an edition

| What you want to do | Edition | How it opens | Winter campaign |
|---|---|---|---|
| Play the complete event on another device | Web | Open the hosted site. Media is requested as needed. | All chapters and three Frost Warden songs |
| Keep the entire event offline | Full | Download the Full HTML and open it in a browser. About 96.62 MB. | Included in the file |
| Play the demo or build a personal song library | Lite | Open the Lite site or download the Lite HTML. About 7.19 MB. | Seasonal progress is retained in backups |

This repository owns the game engine and all three builds. The separate [Lite distribution repository](https://github.com/TLongzuize/Rthythm-Forge-Lite) serves the generated Lite entry point. Version 0.4.0 is the official Winter Forge 2026 build. The project is in Alpha. The release checklist records device and playtest coverage.

### Your first session

1. Open Song Select and choose Quick demo to check your audio, controls and timing. Skip intro and Reduced Motion are available independently.
2. To play your music, open Generator, select a local audio file and generate charts. Start with V2 and Normal. Select another difficulty from the same song in the library.
3. Use Practice & setlists to rehearse a section. Open the results screen after a play to inspect accuracy, combo, hit error and timing spread.
4. For the event, open Winter Forge in Web or Full. Follow the expedition through four chapters. In boss rounds, watch the upper armor meter and your own HP. Misses cost HP and a clean streak can recover it.

### Moving between devices or editions

A local account belongs to the browser storage where you created it. Before switching sites, devices or HTML files, export an RF-USP backup in Save Manager. Include media if you want your imported songs on the other device. Open the destination edition, import the file and review the merge before applying it. Keep the original backup until you have checked the library and progress. Lite retains Winter progress for a later return to Full.

### Phone orientation

Open Song Select → Options → Screen orientation. Automatic follows the device and uses the browser viewport during play. Portrait and Landscape request the selected orientation when supported. If a touch browser refuses the lock, the game exits the requested fullscreen mode. Enable system auto-rotation to follow physical turns. Responsive input has automated browser coverage; real-device qualification is tracked below.

### Building either website

Run `npm run build` for the full-content Web site in `dist/`. Run `npm run release:local` for the versioned download files, ZIP and `Lite-Web/index.html`. Serve only the contents of `Lite-Web/` in the Lite repository. The generated index includes its own scripts, fonts and demo audio.

- [Edition comparison, build instructions and benchmark](docs/development/V040_EDITIONS.md)
- [Player guide](docs/development/V040_PLAYER_GUIDE.md)
- [Release notes](docs/development/V040_RELEASE_NOTES.md)
- [RF-USP 1.0 file format](docs/development/RF_USP_1_0.md)
- [Winter audio and artwork credits](public/winter/CREDITS.txt)
- [Release qualification and device coverage](docs/development/V040_RELEASE_GATES.md) · [Development handoff](docs/development/V040_HANDOFF.md) · [Refinement and cross-device QA](docs/development/V040_FINAL_REFINEMENT.md)

## Overview

Rhythm Forge is a local-first, four-key browser rhythm game, chart generator, and editor. Import a song, analyze its rhythm, generate charts across four difficulties, and play or refine them without uploading your audio to a server.

The project is built with plain HTML, CSS, and JavaScript. It has **no runtime package dependencies** and needs no application server or account. Your imported songs, charts, settings, and results stay in your browser.

## What's new in v0.5.0

Open **Content Packs** from Song Select to install or manage local expansions. Web and Full include Winter Forge through the official content registry. Lite keeps the core demo and can import compatible packs when its browser provides persistent storage. This checkout prepares local builds.

[Content Pack guide](docs/development/V050_PLAYER_SDK_GUIDE.md) · [RF Content Pack specification](docs/development/RF_CONTENT_PACK_1_0.md) · [Release qualification](docs/development/V050_QUALIFICATION.md)

## What's new in v0.4.0

- **Winter Forge.** The Lost Aurora has 18 stages across four chapters and the finale, branching routes, 23 active recordings and 88 playable charts. Explore the map, unlock all 30 Winter Journey milestones, craft cosmetics and play the encore.
- **Frost Warden.** Fight three rounds with a separate boss armor meter and your standard HP bar. The Warden shifts receptor shells, warps note travel, veils distant notes and casts dashed decoys at higher difficulties. Whiteout and Overdrive also remap controls at announced phrase boundaries on Normal and above. Armor break ends all boss attacks while the music plays out.
- **Local profiles and portable saves.** Switch between profiles, protect a profile with a local PIN, export encrypted RF-USP backups, preview a merge and restore a Time Machine checkpoint. Save manager can include chart audio in a full backup.
- **Practice and progression.** Open Practice & setlists from the top menu. Use drills, adaptive retries and performance highlights to practice a weak section. Eligible playing earns Rhythm Points, Forge XP and achievements. Post-play insights show measured timing and practice targets. Share performance exports the current result as a PNG.
- **Menus and playback.** Seasonal lights, snow and aurora decorate the menus. Skip the animated intro with a short fade. Song Select supports one continuous touch scroll with a fixed action bar. A single menu playlist keeps its position between screens. Switch between Classic and Winter Forge in Settings.
- **Chart generation.** Queue charts and keep playing while tasks save to their original song. RF Generator V2 is the default. V1 remains available and V3 remains Experimental.

See the [changelog](CHANGELOG.md) for release history.

## Features

### RF Generator V2 — Our Advanced Generator

RF Generator V2 is Rhythm Forge's default chart generator. Its engine connects audio evidence, continuous tempo maps, section energy, and playable patterns to turn a local track into four difficulty charts.

- **Detailed timing analysis.** Fractional-BPM refinement, tempo-alias stabilization, continuous segment-local tempo maps, and onset-latency compensation support musical timing across the track.
- **Musically supported long notes.** Sustained-audio evidence, lane clearance, grid-safe tails, bounded hold ratios, and active-hold limits govern hold placement.
- **Composition that responds to the song.** Section energy, accents, transitions, and pattern selection shape density and phrasing.
- **Four difficulties and five styles.** Easy, Normal, Hard, and Expert combine with Balanced, Beat Focus, Melodic, Technical, and Relax modes.
- **Repeatable local generation.** Seeds reproduce charts and support variations. Audio processing happens on your device.

The archived 12-track comparison covers 48 charts per engine. Note-weighted hold share was 26.8% for V1 and 4.4% for V2. A local Node.js demo Hard benchmark measured median generation times of 2.0 ms for V1 and 160.5 ms for V2 over 12 runs per engine after warm-up, excluding audio analysis. V2 spends more computation on chart planning. Results depend on the track and device, and these measurements do not establish universal synchronization improvements. See the [real-audio report](benchmarks/real-audio-v1-v2-report.json) for the data and measurement context.

### RF Generator V3 — Next-Generation Chart Generator

The experimental V3 build protects stronger phrase entrances, spaces repeated jumps on Hard and measures quiet transients. V2 remains the default. [Engineering evidence and open gates](benchmarks/v3-contour/REPORT.md) · [Six playable comparisons](benchmarks/v3-event-validation/README.md)

**Experimental.** Select **Generate → RF Generator V3** to generate the four difficulties. V3 measures attacks in the decoded audio, groups them into phrases, and compares playable lane layouts. Search runs automatically within a deterministic budget tuned to song length and device resource limits. The difficulty determines spacing, chords and hold limits. V3 runs locally in a Web Worker, including in the standalone HTML.

The development report includes measured V2 comparisons, timing-fixture results and the listening-test protocol. [V3 development report](docs/archive/generators/RF_GENERATOR_V3.md)

### Play

- Four-lane gameplay with keyboard and touch input.
- Tap notes and hold notes, including separate hold-head and hold-tail judgements.
- Four chart difficulties: Easy, Normal, Hard, and Expert.
- Pause, resume, retry, quit, and results screens.
- Searchable song library, difficulty selection, and a built-in demo track.
- Timing offset controls, hit-error feedback, combo, accuracy, and gameplay HUD settings.
- Health with fail/no-fail behavior, playback-rate controls, looped Practice Mode, calibration, hit sounds, and previous-play ghost feedback.
- Responsive layouts for phones, tablets, portrait, and landscape screens; orientation is not locked.

### Generate and edit charts

- Import audio and analyze its energy, onsets, tempo, and beat grid in the browser.
- Generate seeded, repeatable charts with difficulty-specific note density and patterns.
- Review or adjust BPM, beat offset, and generation settings when automatic detection needs help.
- Edit charts on a timeline: add, move, remove, and inspect notes; place holds, convert taps to holds, and adjust hold duration.
- Undo and redo edits, validate charts, and import or export chart JSON.
- Use analysis workers where available; the generator has a main-thread fallback.

### Make it yours

- Rebind keys and adjust scroll speed, note size, receptor size, lane spacing, hit position, and HUD scale.
- Choose from nine playfield themes, six note skins, five receptor skins, per-lane colors, a custom skin accent, and visual effects.
- Configure audio levels and menu music playback.
- Review local ScoreV2 results, live/post-play RP, timing, lane, and skill analysis.

## Play online

- [Play on GitHub Pages](https://tlongzuize.github.io/Rhythm-Forge/), updated by the repository deployment workflow.
- [Download the latest release](https://github.com/TLongzuize/Rhythm-Forge/releases/latest), then open the standalone HTML in your browser.
- [Vercel mirror](https://rfplay.vercel.app/).

To embed the game on another website, use this iframe:

```html
<iframe
  src="https://tlongzuize.github.io/Rhythm-Forge/"
  title="Play Rhythm Forge"
  width="100%"
  height="720"
  loading="lazy"
  allow="autoplay; fullscreen"
  allowfullscreen
></iframe>
```

GitHub sanitizes iframe markup in repository READMEs, so use the links above to open the game from GitHub. The iframe snippet is for pages you control.

## Getting started

1. Open [Rhythm Forge on GitHub Pages](https://tlongzuize.github.io/Rhythm-Forge/) or open the downloaded standalone HTML.
2. Click the logo or start screen once to allow the browser to play audio.
3. Choose **Play** and select the built-in **NEON CIRCUIT** demo, or use **Import** to add an audio file from your device.
4. Open **Generate**, analyze the song, and create its charts.
5. Return to **Play**, choose a difficulty, and start playing.

Audio format support depends on your browser and operating system. The game does not upload imported audio.

## How to play

| Lane | Default key |
|:----:|:-----------:|
| 1 | `D` |
| 2 | `F` |
| 3 | `J` |
| 4 | `K` |

Keys can be changed in Settings. On touch devices, tap or hold the matching lane.

- **Tap note:** press when the note reaches the receptor.
- **Hold note:** press on the head, keep the input held, and release at the tail.
- **Pause:** use the in-game pause control; continue, retry, or quit from the pause screen.
- **Timing feels off?** Adjust the global timing offset in Settings or the offset for the selected song.
- **No sound after opening the page?** Click once in the game. Browsers require a user gesture before starting audio.

## Autoplay, replay, and Local rank

1. In **Song select**, pick the song and difficulty. Choose **Autoplay** for a perfect demonstration or enter a **Target accuracy** from 0–100% and choose **Autoplay like human**. Its default target is 98%, and short charts may finish slightly above or below the target.
2. Use the timeline beneath Hit Error or **−5s** to revisit a passage. Seeking works during playback and while paused.
3. After playing manually, choose **Watch replay** on the results screen. You can also open a saved score from **Song select → Local rank** and watch its replay when the recording and original audio are available. Older scores can still show their results if they have no recorded judgements.

Autoplay and replays do not affect personal scores, play history, or the skill profile. Saved replays are stored in the same browser and site as their scores. Practice attempts can be replayed from their results screen during the current session.

## Chart generator

| Engine | Status | When to use it |
|---|---|---|
| RF Generator V1 | Legacy | Generate with the original engine. |
| RF Generator V2 | Default | Use for regular play and consistent chart generation. |
| RF Generator V3 | Experimental | Try the next-generation engine and review the chart before playing. |

An explicitly selected engine is remembered in the current browser. All engines generate Easy, Normal, Hard, and Expert. The generator offers Balanced, Beat Focus, Melodic, Technical, and Relax modes, plus seed and timing controls. V3's density control ranges from 0.55× to 1.45× and defaults to 1.00×.

The generator analyzes a selected song and composes charts from its rhythm:

1. **Decode audio** in the browser using the Web Audio API.
2. **Analyze signal features**, including energy and onset-like changes.
3. **Estimate fractional and segment-local tempo**, compensate calibrated onset latency, and serialize a continuous tempo map for live playback.
4. **Compose onset-backed patterns** and difficulty-specific density, including restrained evidence-ranked holds, triplets, and 1/32 accents where the music supports them.
5. **Validate and review** the generated charts before playing or editing them.

Generation is seeded, so repeating the same analysis with the same settings can reproduce a chart. Results depend on the audio and browser decoder. RF Generator V2 spends more CPU time on fractional-BPM refinement and tempo-alias stabilization to prioritize chart quality.

When a chart feels out of sync, adjust its BPM or beat offset and generate it again. Use the editor to make final timing and lane changes.

## Chart editor

Open a chart from the library or generator to edit it. The editor supports:

- Adding and selecting tap or hold notes.
- Moving notes in time and between lanes; deleting selected notes.
- Converting a tap into a hold and adjusting hold duration.
- Undo and redo, beat-grid snapping, and chart validation.
- Previewing a chart and saving it to the local library.
- Importing and exporting charts as JSON.

Chart JSON can be backed up or shared independently of the song audio. Imported chart metadata does not include a copy of the original audio.

## Scoring and performance analysis

Rhythm Forge uses a documented adaptation of osu!lazer mania ScoreV2:

- A standardized maximum score of **1,000,000**.
- Separate accuracy and combo contributions (850,000 and 150,000 points respectively).
- Timing judgements, accuracy, combo, and a local best-result list.
- Hold notes are judged at the head and tail.
- A post-play analysis of timing distribution, early/late bias, consistency, and per-lane accuracy.
- Skill indicators and practice suggestions when enough play data is available.
- A confidence-aware **Rhythm Points (RP)** rating shared by the live HUD and result analysis. Older `showPP` preferences migrate automatically to `showRP`.

The gameplay HUD projects RP during a run. Results shows the calculated Play RP for an eligible completed input record. Post-play insights show recorded timing and pattern evidence. See [RF_SCORE_V2_COMPATIBILITY.md](docs/archive/performance/RF_SCORE_V2_COMPATIBILITY.md) and [ADVANCED_PERFORMANCE_ANALYSIS_DOCUMENTATION.md](docs/archive/performance/ADVANCED_PERFORMANCE_ANALYSIS_DOCUMENTATION.md) for implementation details.

## Settings

| Area | Examples |
|---|---|
| Input and timing | Key bindings, global timing offset, 12-beat calibration wizard, scroll speed, rate, Practice Mode loop range, hit position, upscroll, no-fail |
| Layout and skin | Note and receptor size, independent note/button scale, lane spacing, opacity, HUD scale, nine game skins, six note skins, five receptor skins, per-lane colors, skin accent, live preview, lane guides |
| HUD | Stable ScoreV2 cells, fixed-width accuracy, live RP, combo, judgement, segment-local BPM, raw clicks per second with peak, ghost, health, progress, hit-error display |
| Audio and effects | Music volume, hit-sound volume and skin, visual effects, reduced motion |
| Background and menu music | Background appearance, menu music tracks, playback and volume |
| Data | Reset local results and history, or delete stored songs |

Settings are saved automatically in browser storage.

## Data and privacy

- No account, application backend, or analytics service is required to play.
- Imported songs are analyzed locally and are not uploaded.
- Songs, charts, results, and play history are stored in IndexedDB when available. Settings and small fallback values use localStorage.
- Data belongs to the browser and site origin. Clearing browser/site data removes it; export important charts as JSON.
- Browser storage limits and private-browsing policies vary. Keep local copies of audio and chart exports you care about.
- The included **NEON CIRCUIT** demo is a locally generated original audio sample.

## Run and test locally

### Requirements

- Python 3 for the development server and build scripts.
- Node.js 18 or newer for the automated test suite.
- A modern browser with JavaScript modules, Canvas 2D, IndexedDB, and Web Audio API.

There are no npm packages to install for normal development.

```sh
git clone https://github.com/TLongzuize/Rhythm-Forge.git
cd Rhythm-Forge
npm run dev
```

Open <http://127.0.0.1:4173>. Do not open the source `index.html` directly with `file://`; the source app uses JavaScript modules. For direct file opening, generate a standalone bundle:

```sh
python3 scripts/build-artifact.py rhythm-forge-full.html --edition full
python3 scripts/build-artifact.py rhythm-forge-lite.html --edition lite
```

### Useful commands

| Command | Purpose |
|---|---|
| `npm run dev` | Start the local development server at port 4173 |
| `npm run build` | Build the static source site into `dist/` |
| `npm run release:local` | Build Web, Full and Lite and package them with notes and credits |
| `npm run preview` | Preview `dist/` at port 4174 |
| `npm test` | Run the Node.js automated test suite |
| `npm run typecheck` | Syntax-check browser JavaScript modules |
| `npm run browser:test` | Run browser smoke tests (requires Playwright and Chromium) |
| `npm run benchmark` | Run chart-generator benchmarks |
| `python3 scripts/build-artifact.py <output.html> --edition full\|lite` | Build a self-contained Full or Lite HTML |

For browser smoke tests, install Playwright and Chromium in your development environment, start `npm run dev`, then run `npm run browser:test`.

## Deployment

Before the first deployment, open the repository's [Pages settings](https://github.com/TLongzuize/Rhythm-Forge/settings/pages) and set **Build and deployment → Source** to **GitHub Actions**. The workflow in [`.github/workflows/pages.yml`](.github/workflows/pages.yml) takes the approved candidate ZIP SHA-256 through a manual run on `main`. It reruns the full verification gate and deploys the verified Web directory extracted from that ZIP.

<https://tlongzuize.github.io/Rhythm-Forge/>

To host Web Edition elsewhere, serve the contents of `dist/`. The production build also supports a subpath such as `/Rhythm-Forge/`.

Tags and pushes to `main` run verification. After developer qualification, manually run the appropriate publish workflow for the version tag and provide the SHA-256 emitted by the verified CI build. Tags containing `-pre` use the pre-release workflow. Both workflows verify the tag, automated tests, reproducible build, packaged browser flows and the exact approved bytes before publication. [Release workflow](.github/workflows/release.yml) · [Pre-release workflow](.github/workflows/prerelease.yml) · [Release gates](docs/development/V050_QUALIFICATION.md)

## Project structure

```text
.
├── index.html                 # Application shell
├── rf-offline.js              # Web offline worker at site scope
├── src/                       # UI, gameplay, generators, workers and styles
├── src/v3/                    # V3 engine
├── archive/releases/          # Historical HTML builds
├── validation/                # Local test recordings, baselines and reports
├── research/                  # Generator experiments
├── benchmarks/                # Benchmark results and fixtures
├── artifacts/                 # Local release packages and QA evidence
├── dist/                      # Built Web edition
├── public/                    # Icons, fonts, demo audio, and Winter media and credits
├── docs/development/          # Player guide, RF-USP format, release gates, and mission
├── docs/archive/              # Historical generator, performance, and standalone reports
├── scripts/                   # Build, server, test, and benchmark scripts
└── tests/                     # Automated tests
```

## Browser support

Use a current version of a browser that supports JavaScript modules, Canvas 2D, IndexedDB, and Web Audio API. Audio codecs, touch behavior, storage quotas, and output latency vary by browser, operating system, and device. The project is not tested on every browser/device combination.

## Troubleshooting

| Problem | What to try |
|---|---|
| No sound after reload | Click the game once to satisfy the browser's audio-activation requirement. |
| Hits feel early or late | Adjust the global or per-song timing offset. Bluetooth devices may add latency. |
| The chart does not match the beat | Check the detected BPM and beat offset, adjust them, and regenerate. |
| A song is missing after returning | Browser storage may have been cleared, or you may be using a different browser or site origin. |
| A song cannot be imported | Try a browser-supported audio format and check available browser storage. |
| The source page is blank when opened from disk | Run `npm run dev`, or create and open a standalone HTML build. |
| The online game link is unavailable | Check the latest **Deploy to GitHub Pages** workflow run in the repository's Actions tab. |

## Known limitations

- This is Alpha software; expect rough edges and breaking changes.
- Tempo and onset detection are heuristic. Some tracks need manual BPM/offset adjustments.
- The gameplay BPM display follows the high-quality tempo map computed during analysis; it is not a second live microphone-style BPM detector.
- Audio decoding and output latency depend on the browser and device.
- Browser storage is local to the current browser and site; there is no cloud sync.
- Automatic chart generation is not transcription and may need editing for unusual rhythms or tempo changes.
- Browser smoke tests cover selected flows, not every codec, device, timing, or accessibility scenario.

## Roadmap

Development priorities may change. Check the [open issues](https://github.com/TLongzuize/Rhythm-Forge/issues) for current requests and planned work, or open an issue to suggest a feature.

## Contributing

Bug reports, feature ideas, and pull requests are welcome.

1. Open an issue before making a large or behavior-changing contribution.
2. Fork the repository and create a focused branch.
3. Run `npm test` and `npm run typecheck`.
4. Describe the change, how it was tested, and any user-visible behavior changes in your pull request.

For bug reports, include the browser and version, device/operating system, reproduction steps, and relevant console errors. Do not attach music unless you have the right to share it.

## Credits

- **Project and code** — TLongzuize. [MIT license](LICENSE)
- **Gameplay and interface inspiration** — osu!mania and osu!lazer.
- **NEON CIRCUIT** — original synthesized demo created for Rhythm Forge.
- **Winter Forge artwork** — the Expedition and Frost Warden paintings were generated for Rhythm Forge with OpenAI image generation. The stage illustrations combine those paintings with original foreground drawings. [Artwork credits](public/winter/CREDITS.txt)
- **Bundled fonts** — Nunito by the Nunito Project Authors and Orbitron by the Orbitron Project Authors, both under the SIL Open Font License 1.1. [Nunito license](public/fonts/nunito-OFL.txt) · [Orbitron license](public/fonts/orbitron-OFL.txt)

### Winter Forge soundtrack

Web and Full include these 23 recordings. Rhythm Forge encodes the full recordings as 112 kbps MP3s. The table lists the terms for each recording. [Full attribution](public/winter/CREDITS.txt) · [Recording manifest and checksums](public/winter/recordings.json)

| Track | Recording artist and ISRC where available | License | Source |
|---|---|---|---|
| Dance of the Sugar Plum Fairy | Kevin MacLeod · USUAN1100625 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Recording](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100625) |
| We Wish you a Merry Christmas | Kevin MacLeod · USUAN1100369 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Recording](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100369) |
| Deck the Halls B | Kevin MacLeod · USUAN1100368 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Recording](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100368) |
| Jingle Bells (Calm) | Kevin MacLeod · USUAN1100188 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Recording](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100188) |
| Jingle Bells | Kevin MacLeod · USUAN1100187 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Recording](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100187) |
| Silent Night | Kevin MacLeod · USUAN1100075 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Recording](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100075) |
| O Little Town of Bethlehem | Jason Silver | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | [Recording](https://commons.wikimedia.org/wiki/File:Jason_Silver_-_Oh_Little_Town_of_Bethlehem.ogg) |
| Carol of the Bells | U.S. Air Force Heritage of America Band | Public domain (U.S. government) | [Recording](https://commons.wikimedia.org/wiki/File:Carol_of_the_Bells%2C_Ukrainian_-_Concert_Band_-_United_States_Air_Force_Heritage_of_America_Band.mp3) |
| Mary Christmas | Nexto | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Recording](https://freemusicarchive.org/music/nexto-1/mary-christmas-ep/mary-christmasmp3/) |
| Up on a Housetop | Kevin MacLeod · USUAN1100365 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Recording](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100365) |
| Holiday Weasel | Kevin MacLeod · USUAN1900028 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Recording](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1900028) |
| Krampus Workshop | Kevin MacLeod · USUAN1900029 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Recording](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1900029) |
| The Machine Thinks | Kevin MacLeod · USUAN1100351 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Recording](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100351) |
| Hall of the Mountain King | Kevin MacLeod · USUAN1200072 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Recording](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1200072) |
| The Snow Queen | Kevin MacLeod · USUAN1100872 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Recording](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100872) |
| The Ice Giants | Kevin MacLeod · USUAN1900053 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Recording](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1900053) |
| Mega Hyper Ultrastorm | Kevin MacLeod · USUAN1700003 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Recording](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1700003) |
| Volatile Reaction | Kevin MacLeod · USUAN1400039 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Recording](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1400039) |
| Reawakening | Kevin MacLeod · USUAN1400017 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Recording](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1400017) |
| Mountain Emperor | Kevin MacLeod · USUAN1700012 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Recording](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1700012) |
| Village Consort | Kevin MacLeod · USUAN1700007 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Recording](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1700007) |
| March of the Spoons | Kevin MacLeod · USUAN1700008 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Recording](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1700008) |
| Frozen Star | Kevin MacLeod · USUAN1100356 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [Recording](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100356) |

## License

Rhythm Forge is released under the [MIT License](LICENSE).
