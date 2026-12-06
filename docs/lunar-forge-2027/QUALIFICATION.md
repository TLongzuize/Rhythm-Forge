# Lunar Forge 2027 qualification

**Conditional GO for Local Review. NO-GO for Stable/Production.**

The candidate delivers the Lunar Forge v1.0.0 data archive and the Rhythm Forge v0.6.0 event provider. The distributed v0.5.0 artifacts are the baseline. The release archive and individual pack were built locally. The release digests and QA artifacts are bound in the [detached candidate receipt](../../artifacts/lunar-forge-2027/qualification-sha256.json).

## Installation

Open the Web, Full or Lite build from the v0.6.0 candidate. Open Song Select, choose Content Packs and install `LUNAR-FORGE-2027.rfpack`. Open Lunar Forge 2027 from Workspace navigation. With v0.5.0, the archive is usable as a standard music and accent pack. The Lunar event hub and progression require the new provider. For browser-hosted Web offline reload, use the existing opt-in offline action and retain the locally installed pack.

## Content inventory

- Four chapters and fifteen stage routes from Chợ Hoa Cuối Năm to Thiên Lô, with An, Mộc Dương and Vô Niên.
- Fifteen before-stage script scenes, three boss aftermaths and the final epilogue. Scenes can be continued at the player's pace or skipped. Boss aftermaths can be replayed after a clear.
- Three deterministic bosses. Hollow Lân uses drum pressure and recovery chords, The Mirror Current uses mirrored lanes and distinct reflected marks, and Vô Niên revisits both patterns before The Last Bell. The health simulation ceases pressure on defeat.
- Fifteen recordings and sixty charts in Easy, Normal, Hard and Expert. Licensed recording credit preserves each work's original title alongside its event title.
- Fifteen distinct backgrounds, event key art, three portraits and four chapter cover treatments using the chapter's opening track artwork. The hub, expedition, credits, achievements, seals and result markup use the same visual identity.
- Eighteen derived achievements, twelve persistent Lantern Seals and six equipable event cosmetics. The profile reflects Lunar cosmetics alongside the existing profile. Unlocks stay per account.

See [the story bible](STORY_BIBLE.md), [the architecture](ARCHITECTURE.md), and the pack's companion license and provenance inventory. The individual album is curated licensed music including synthwave, drum and bass, and hybrid orchestral works. Dedicated original Vietnamese instrumentation and human musicality feedback are still open.

## Automated chart and package results

The v0.6.0 SDK and the unchanged v0.5.0 SDK both validated the pack. All 60 charts passed format and recording duration checks. The final charts contain 68,903 notes. The timing inventory found 84 ms minimum same-lane clearance and zero note heads inside the detected sustained-silence intervals with the stated guard. These checks cover structure and bounded audio measurements. Sync feel, chart energy, and long-session playability need human acceptance.

The final candidate's automated suite passed 273 tests, including the baseline and six Lunar cases. Package build and verification succeeded. Two local builds produced an identical ZIP digest. The expanded package includes Web, Full, Lite, the SDK, First Signal, the Lunar archive, soundtrack attribution and the chart inventory. The standalone pack is 103,326,466 bytes.

## Local browser evidence

Headless Chromium 143, Firefox 144 and WebKit 26 exercised the candidate in Web, Full and Lite. The smoke path installs the real pack, opens the trusted hub, checks ten viewport sizes, inspects the achievements, seals and credits, opens a real scene, loads local MP3 and checks Pause and Resume. Chromium and Firefox Web exercised the open hub with offline emulation enabled. After a WebKit media timeout with the emulation flag, the rerun explicitly blocked HTTP and checked that the HTTP probe failed while the local Blob recording played. Logs preserve both attempts.

Chromium Web passed byte-identical export, Validate, disable and enable, a metadata-version update fixture, rejection of the unapproved update by the trusted provider, rollback, same-version repair, uninstall and reinstall. The update fixture is test-only. The game supports verified revisions through the installed app's digest authorization.

## Boss and save evidence

In extracted Full Edition on Chromium, three separate scripted-input runs opened the boss stages from fixture checkpoints. Each MP3 played to its natural end at 1×. The browser then displayed the aftermath and the saved clear. The runs verify boss and result transitions in the game. The preceding chapter progress came from the fixture.

| Encounter | Audio played | Scripted input events | Boss HP |
| --- | ---: | ---: | ---: |
| Hollow Lân | 164.91 s | 462 | 0% |
| The Mirror Current | 234.31 s | 1204 | 0% |
| Vô Niên | 381.54 s | 1926 | 0% |

The Chromium Full → Lite transfer carried encrypted RF-USP progress with the pack absent and merged a separate stage and collectible record twice. A second run used the same installed pack with two Local Accounts and confirmed separate campaign progress. It restored the earlier passport through Time Machine in Lite while the pack was absent. The original v0.5.0 Lite HTML also installed the pack and played MARKET AT 5:59 locally.

## Startup and size

The four paired cold-start runs per edition alternate the verified v0.5.0 and v0.6.0 standalone HTML files on the same host. Each Chromium run began with a fresh browser, offline at 360×800 with 4× CPU throttling. The event pack was absent at startup. The interval ends when Quick demo is visible in Song Select.

| Edition | v0.5.0 median | v0.6.0 median | Paired median change |
| --- | ---: | ---: | ---: |
| Full | 9,123 ms | 9,150.5 ms | +28 ms |
| Lite | 2,658 ms | 2,691 ms | +34.5 ms |

This small comparison describes the stated startup workload. It leaves physical-device performance and memory under prolonged storage pressure open. The full release ZIP is 229,300,853 bytes. Full is 97,057,808 bytes and Lite is 7,631,326 bytes. The Lunar pack is 103,326,466 bytes.

## Changes for this candidate

The isolated v0.6.0 branch adds the Lunar provider and content sources, UI and CSS, integration hooks for native play, account validation and merge, standalone and release build integration, and QA harnesses. The existing Generator V1, V2 and V3 sources remain the baseline. See the [local changelog](../../artifacts/lunar-forge-2027/CHANGELOG.md) for the player-facing changes.

## Boundaries and readiness

The P0 checks for human musicality, cultural direction, mobile touch latency, native pickers, and physical storage pressure checks remain open. Scripted browser input, viewport emulation and fixture-based progress are reported as such. GitHub runner execution and remote publication are outside this local run. Additional victory presentation polish and dedicated icon treatments remain open. The [manual acceptance checklist](MANUAL_ACCEPTANCE.md) records the outstanding work.
