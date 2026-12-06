# Lunar Forge 2027 qualification

**Conditional GO for Local Review. NO-GO for Stable/Production.**

The candidate delivers the Lunar Forge v1.0.0 data archive and the Lunar Forge build of Rhythm Forge v0.5.0. The Forge Universe v0.5.0 archive is the separate release baseline. The Lunar ZIP filename includes the expansion name. The release archive and individual pack were built locally. The release digests and QA artifacts are bound in the [detached candidate receipt](../../artifacts/lunar-forge-2027/qualification-sha256.json).

## Installation

Open the Web, Full or Lite edition from `Rhythm-Forge-v0.5.0-LUNAR-FORGE-2027.zip`. Open Song Select, choose Content Packs and install `LUNAR-FORGE-2027.rfpack`. Open Lunar Forge 2027 from Workspace navigation. Forge Universe v0.5.0 opens the archive as a standard music and accent pack. The Lunar Forge v0.5.0 build adds the event hub and progression. For browser-hosted Web offline reload, use the existing opt-in offline action and retain the locally installed pack.

## Content inventory

- Four chapters and fifteen stage routes from Chợ Hoa Cuối Năm to Thiên Lô, with An, Mộc Dương and Vô Niên.
- Fifteen before-stage script scenes, three boss aftermaths and the final epilogue. Scenes can be continued at the player's pace or skipped. Boss aftermaths can be replayed after a clear.
- Three deterministic bosses. Hollow Lân uses drum pressure and recovery chords, The Mirror Current uses mirrored lanes and distinct reflected marks, and Vô Niên revisits both patterns before The Last Bell. The health simulation ceases pressure on defeat.
- Fifteen recordings and sixty charts in Easy, Normal, Hard and Expert. Licensed recording credit preserves each work's original title alongside its event title.
- Fifteen distinct backgrounds, event key art, three portraits and four chapter cover treatments using the chapter's opening track artwork. The hub, expedition, credits, achievements, seals and result markup use the same visual identity.
- Eighteen derived achievements, twelve persistent Lantern Seals and six equipable event cosmetics. The profile reflects Lunar cosmetics alongside the existing profile. Unlocks stay per account.

See [the story bible](STORY_BIBLE.md), [the architecture](ARCHITECTURE.md), and the pack's companion license and provenance inventory. The individual album is curated licensed music including synthwave, drum and bass, and hybrid orchestral works. Dedicated original Vietnamese instrumentation and human musicality feedback are still open.

## Automated chart and package results

The Lunar and Forge Universe v0.5.0 SDKs both validated the corrected pack. All 60 charts passed format and recording duration checks. The final charts contain 68,903 notes. The timing inventory found 84 ms minimum same-lane clearance and zero note heads inside the detected sustained-silence intervals with the stated guard. These checks cover structure and bounded audio measurements. Sync feel, chart energy, and long-session playability need human acceptance.

The final candidate's automated suite passed 273 tests, including the baseline and six Lunar cases. Package build and verification succeeded. Two local builds produced an identical ZIP digest. The expanded package includes Web, Full, Lite, the SDK, First Signal, the Lunar archive, soundtrack attribution and the chart inventory. The current pack and ZIP sizes are recorded below.

## Local browser evidence

Headless Chromium 143, Firefox 144 and WebKit 26 exercised the candidate in Web, Full and Lite. The smoke path installs the real pack, opens the trusted hub, checks ten viewport sizes, inspects the achievements, seals and credits, opens a real scene, loads local MP3 and checks Pause and Resume. Chromium and Firefox Web exercised the open hub with offline emulation enabled. WebKit blocked HTTP and checked that the HTTP probe failed while the local Blob recording played. All nine cases assert the application version and edition metadata.

Chromium Web passed byte-identical export, Validate, disable and enable, a metadata-version update fixture, rejection of the unapproved update by the trusted provider, rollback, same-version repair, uninstall and reinstall. The update fixture is test-only. The game supports verified revisions through the installed app's digest authorization.

## Boss and save evidence

On the preceding Lunar build, the extracted Full Edition ran each boss in Chromium with scripted input and fixture checkpoints. The automated boss and chart evidence is carried forward with its original ZIP SHA-256. The archive comparison confirms identical track and chart bytes and standalones that differ only in application version metadata. [Version comparison](../../artifacts/lunar-forge-2027/qa/version-equivalence.json) Each MP3 played to its natural end at 1×. The browser then displayed the aftermath and the saved clear. The runs verify boss and result transitions in the game. The preceding chapter progress came from the fixture.

| Encounter | Audio played | Scripted input events | Boss HP |
| --- | ---: | ---: | ---: |
| Hollow Lân | 164.91 s | 462 | 0% |
| The Mirror Current | 234.31 s | 1204 | 0% |
| Vô Niên | 381.54 s | 1926 | 0% |

The Chromium Full → Lite transfer carried encrypted RF-USP progress with the pack absent and merged a separate stage and collectible record twice. A second run used the same installed pack with two Local Accounts and confirmed separate campaign progress. It restored the earlier passport through Time Machine in Lite while the pack was absent. The exported saves from Full and Lite report application version 0.5.0. The original v0.5.0 Lite HTML also installed the pack and played MARKET AT 5:59 locally.

## Startup and size

The four paired cold-start runs per edition alternate the verified Forge Universe and Lunar Forge v0.5.0 standalone HTML files on the same host. Each Chromium run began with a fresh browser, offline at 360×800 with 4× CPU throttling. The event pack was absent at startup. The interval ends when Quick demo is visible in Song Select.

| Edition | Forge Universe v0.5.0 median | Lunar Forge v0.5.0 median | Paired median change |
| --- | ---: | ---: | ---: |
| Full | 15,949 ms | 16,105.5 ms | +156.5 ms |
| Lite | 4,818 ms | 4,383 ms | -435 ms |

This small comparison describes the stated startup workload. Physical-device performance and memory under storage pressure remain open. The release ZIP is 229,300,866 bytes. Full is 97,057,808 bytes, Lite is 7,631,326 bytes and the Lunar pack is 103,326,467 bytes.

## Changes for this candidate

The isolated Lunar branch adds the Lunar provider and content sources, UI and CSS, integration hooks for native play, account validation and merge, standalone and release build integration, and QA harnesses. The existing Generator V1, V2 and V3 sources remain the baseline. See the [local changelog](../../artifacts/lunar-forge-2027/CHANGELOG.md) for the player-facing changes.

## Boundaries and readiness

The P0 checks for human musicality, cultural direction, mobile touch latency, native pickers, and physical storage pressure checks remain open. Scripted browser input, viewport emulation and fixture-based progress are reported as such. GitHub runner execution and remote publication are outside this local run. Additional victory presentation polish and dedicated icon treatments remain open. The [manual acceptance checklist](MANUAL_ACCEPTANCE.md) records the outstanding work.
