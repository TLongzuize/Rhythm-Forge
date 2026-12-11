# Forge Universe v0.5.0 release qualification

Forge Universe v0.5.0 is the base Content Pack release for Web, Full and Lite. Lunar Forge 2027 v1.0.0 is an optional `.rfpack` installed through Content Packs. The base ZIP includes the trusted Lunar event provider required to unlock the full expedition after installing the separate pack.

The base ZIP built for the optional pack has a different checksum from the original seek and resume ZIP. See the [current Lunar qualification](../lunar-forge-2027/QUALIFICATION.md) and [artifact receipt](../../artifacts/lunar-forge-2027/qualification-sha256.json) for the two downloads and their test evidence.

## Published Lite v0.5.0 and RF-USP round trip

On December 11, 2026, the Lite distribution repository published `Rhythm-Forge-v0.5.0-FORGE-UNIVERSE-Lite.html` (7,663,484 bytes) with SHA-256 `692e38b1f02a406d5cf5f81dcdfa1f230af5fe51e95bef592a9a8e45c3a7a2e0`. The downloaded release asset, the Lite HTML from the main v0.5.0 release, and the files served by GitHub Pages and both Vercel domains matched byte for byte. The release workflow checked this digest before publishing. [Lite v0.5.0 release](https://github.com/TLongzuize/Rthythm-Forge-Lite/releases/tag/v0.5.0) · [SHA256SUMS.txt](https://github.com/TLongzuize/Rthythm-Forge-Lite/releases/download/v0.5.0/SHA256SUMS.txt) · [Release workflow run](https://github.com/TLongzuize/Rthythm-Forge-Lite/actions/runs/48797884260)

| Live round trip | Desktop Chromium result |
| --- | --- |
| [Web](https://tlongzuize.github.io/Rhythm-Forge/) → [Lite on GitHub Pages](https://tlongzuize.github.io/Rthythm-Forge-Lite/) → Web | **PASS.** Winter 18/18, Lunar 3/15, one Lantern Seal and the equipped Mộc Dương avatar survived the round trip. |
| Web → [Lite on Vercel](https://rflite.vercel.app/) → Web | **PASS.** The same test fixture and assertions passed on the Vercel deployment. |

Each run used fresh browser profiles and the public Save Manager to export, preview and import an AES-GCM-encrypted RF-USP v1 save. The test installed the GitHub release download of Lunar Forge 2027 v1.0.0 through Content Packs on Lite, opened Market at 5:59 and verified that its audio clock advanced. On the destination Web profile, both event totals appeared before Lunar was reinstalled. After separate installation and reload, the final export matched the source export for both seasonal modules, Winter equipment and the account ledger. Lite retained the Winter Passport, and the Winter campaign remained available in Web and Full. [Lunar pack download](https://github.com/TLongzuize/Rhythm-Forge/releases/download/v0.5.0/LUNAR-FORGE-2027.rfpack)

**iPhone and iPad testing remains deferred.** The two live round trips used desktop Chromium and seeded test progress.

## Original seek and resume candidate

**GO for Local Review. NO-GO for Stable/Production.** This decision applies to the seek and resume candidate with ZIP SHA-256 `9272a4ded2fea7389512909844f937c9b2ef99ec6fcdb99cb8a4f7e96a6b1fa9`. Production gates remain open for real-device operation, human campaign acceptance, GitHub runner verification, and owner approval.

The evidence below is scoped to the original Desktop candidate with the checksum above. Its ZIP and QA receipts are retained in the original review checkout.

## Candidate and evidence

The Local Review reruns on December 6, 2026 used fresh extractions of the same ZIP. The standalone interface receipt binds the Full and Lite evidence and this workspace report to that archive. The earlier Local Review receipt covers Web screens, large-pack updates, RF-USP transfers, Winter playthroughs and the startup benchmark. The packaging receipt binds the embedded report snapshot, standalone HTML, Web tree and sample pack. [Standalone interface receipt](../../artifacts/v0.5.0/qa/standalone-screen-matrix/qualification-sha256.json) · [Earlier Local Review receipt](../../artifacts/v0.5.0/qa/local-review-seek-candidate/qualification-sha256.json) · [Packaging receipt](../../artifacts/v0.5.0/qualification-sha256.json)

Historical evidence remains tied to its tested archive. The independent input ZIP had SHA-256 `22ab26960414cfc1037da73fd1f6ba869017db418141df456c288b4a173eecf0`. The candidate before the mid-hold WebKit fix had SHA-256 `21b87a22d872fb837f8cfb3c13d4ef018cd720c0d3c12be071f629e3d8f92a06`. The pre-seek-fix ZIP, used as the startup benchmark baseline for this rerun, had SHA-256 `6c3d73313cedc07dc93cc93374579e50ae9caf4f4db9f582a3e8a315b12a01ff`. [Pre-seek-fix evidence](../../artifacts/v0.5.0/qa/local-review-followup/qualification-sha256.json)

| Component | Release artifact |
| --- | --- |
| Web | `Web/` in the ZIP |
| Full | `Rhythm-Forge-v0.5.0-FORGE-UNIVERSE-Full.html` |
| Lite | `Rhythm-Forge-v0.5.0-FORGE-UNIVERSE-Lite.html` |
| Developer kit | `SDK/` and `First-Signal.rfpack` in the ZIP |

## Local Review checklist

Use the ZIP and SHA-256 listed above. Review the extracted `Web/` through a local server and open Full and Lite as standalone HTML. Full and Web include the bundled Winter campaign. Lite covers the demo, imported packs and Winter save portability.

### Verified for this candidate

- [x] Match the ZIP, Full, Lite, First Signal, and freshly extracted Web tree to the recorded digests. The archive passes ZIP integrity and member checks. The two matching builds for these same bytes are recorded in the packaging receipt. [Fresh extraction verification](../../artifacts/v0.5.0/qa/local-review-seek-candidate/artifact-verification.json) · [Packaging receipt](../../artifacts/v0.5.0/qualification-sha256.json)
- [x] Pass all 267 automated tests and typecheck against the candidate source. The three new tests cover immediate Pause, a superseded seek, and cancellation of a pending native Pause. [Unit test log](../../artifacts/v0.5.0/qa/webkit-seek-resume/node.log) · [Typecheck log](../../artifacts/v0.5.0/qa/webkit-seek-resume/typecheck.log)
- [x] Exercise Pack Manager and media playback in all nine combinations of Chromium, Firefox, WebKit and Web, Full, Lite. The Chromium cases also cover Setlists, account isolation, encrypted RF-USP and replay recovery. [Pack regression log](../../artifacts/v0.5.0/qa/webkit-seek-resume/final-pack-regression.log)
- [x] Rerun natural mid-hold Pause and Resume on Full and Lite in all three browser engines. Verify frozen audio and score, resize, countdown interruption, denied audio recovery and hold re-grab. [Full log](../../artifacts/v0.5.0/qa/webkit-seek-resume/final-playback-Full.log) · [Lite log](../../artifacts/v0.5.0/qa/webkit-seek-resume/final-playback-Lite.log)
- [x] Retest Skip intro and the replay slider on extracted WebKit Lite. Count only clicks that reached Pause while `seeking` was true. Verify that native Pause follows `seeked` and that audio advances after Resume. [Seek regression log](../../artifacts/v0.5.0/qa/webkit-seek-resume/final-seek-resume.log)

### Local Review reruns on the seek and resume ZIP

- [x] Pass all 276 Web screen and viewport checks across Chromium, Firefox and WebKit. WebKit also passed reading, loading and exporting an archive across three storage chunks. [Screen logs and screenshots](#extended-browser-coverage-on-this-zip)
- [x] Pass all 552 Full and Lite interface checks across Chromium, Firefox and WebKit at the same four viewport sizes. [Standalone interface matrix](#full-and-lite-interface-matrix)
- [x] Update a 64.3 MiB pack on Web in all three engines. Verify quota recovery, Validate after reload, byte-identical export and native WAV/MP3 playback. [Large-pack log](../../artifacts/v0.5.0/qa/local-review-seek-candidate/large-pack.log)
- [x] Transfer an encrypted RF-USP backup through Full → Lite → Full → Web in all three engines. Verify repeated merge, Lite Time Machine and no standalone HTTP requests. [Transfer log](../../artifacts/v0.5.0/qa/local-review-seek-candidate/encrypted-edition-transfer.log)
- [x] Test Chromium Pack Manager at ten viewport sizes with Classic and Winter. Retry an interrupted update after reload, repair a corrupted catalog, reject a corrupted rollback, and test quota, abort, concurrent update and missing-archive recovery. Restore and merge the partial v0.4.0 save for each branch. [Extended Chromium log](../../artifacts/v0.5.0/qa/local-review-seek-candidate/chromium-extended.log)
- [x] Play both Crystal Cavern routes in separate Full accounts with scripted keyboard input and verify that each independently unlocks A voice beneath the ice and survives RF-USP export. [Route log](../../artifacts/v0.5.0/qa/local-review-seek-candidate/winter/routes.log)
- [x] Clear all three Frost Warden rounds in Full with scripted desktop input, verify the Continue actions, and confirm the win and persisted stage records. The emulated Chromium touch case also passed. [Desktop boss log](../../artifacts/v0.5.0/qa/local-review-seek-candidate/winter/boss-retry.log) · [Emulated touch log](../../artifacts/v0.5.0/qa/local-review-seek-candidate/winter-touch.log)
- [x] Complete 32 interleaved Full and Lite startup runs against the pre-seek-fix ZIP. Neither edition met the threshold for a repeatable startup slowdown in this workload. [Benchmark summary](../../artifacts/v0.5.0/qa/local-review-seek-candidate/benchmark/summary.json)

### Open checks that need access or approval

- [ ] Human desktop campaign and timing acceptance remains open. A person should play both Cavern branches and the three Frost Warden rounds, assess cue readability and input timing, and verify the expected checkpoint on resume. The completed desktop evidence uses scripted input.
- [ ] Native Android browser, picker, storage pressure and touch quality remain open pending a controllable device. iPhone and iPad testing is temporarily deferred. The installed Safari on this Mac was present, but its WebDriver server could not start in the available environment. [Safari driver log](../../artifacts/v0.5.0/qa/safari-macos/driver.log)
- [ ] GitHub runner verification and owner approval remain open for Stable/Production. The Local Review uses local artifacts.

## WebKit Lite seek and resume fix

Before the fix, Playwright WebKit 26 at 390×844 reproduced the stalled audio clock after Skip intro and replay scrubbing. The game transitioned to playing after Resume, and native `currentTime` stayed at the destination. The new regression failed against those bytes because native Pause occurred before the `seeked` event. The fix freezes the game and shows the Pause overlay immediately. It defers native Pause until the seek settles and cancels pending work when the playback session exits or changes. Resume keeps the existing countdown and returns to the audio retry state if a seek remains active when play is attempted. [Pre-fix regression](../../artifacts/v0.5.0/qa/webkit-seek-resume/browser-baseline.log)

The packaged regression uses an imported long-intro chart and its recorded replay. It measures both public controls in headless WebKit Lite with native fullscreen disabled. It checks that the score and settled position remain frozen, then verifies actual audio progress after Resume. The installed Safari and physical iPhone/iPad versions remain untested. [Current WebKit Lite regression](../../artifacts/v0.5.0/qa/webkit-seek-resume/final-seek-resume.log) · [Earlier reproduction](../../artifacts/v0.5.0/qa/local-review-followup/seek-run-status.jsonl)

## Extended browser coverage on this ZIP

All 276 Web layout checks passed. The matrix covers 23 states per engine at desktop 1440×900, portrait 390×844, landscape 844×390, and tablet 768×1024. It measures visibility and layout bounds for pack dialogs, gameplay, Pause, results, replay, editor, accounts and save screens. The gameplay segment uses natural playback to reach results and enter replay. Playwright WebKit ran the visual checks with native fullscreen disabled. [Chromium log](../../artifacts/v0.5.0/qa/local-review-seek-candidate/chromium-visual.log) · [Firefox log](../../artifacts/v0.5.0/qa/local-review-seek-candidate/firefox-visual.log) · [WebKit log](../../artifacts/v0.5.0/qa/local-review-seek-candidate/webkit-visual.log) · [Screenshot inventory](../../artifacts/v0.5.0/qa/local-review-seek-candidate/screen-sweep-screenshots.json)

Spot checks reviewed four screenshots. [Desktop Pause](../../artifacts/v0.5.0/qa/local-review-seek-candidate/chromium-web/screen-sweep/desktop-pause.png) · [Portrait Pack Manager](../../artifacts/v0.5.0/qa/local-review-seek-candidate/chromium-web/screen-sweep/portrait-pack-manager.png) · [Landscape Editor](../../artifacts/v0.5.0/qa/local-review-seek-candidate/chromium-web/screen-sweep/landscape-editor.png) · [Tablet Save Preview](../../artifacts/v0.5.0/qa/local-review-seek-candidate/chromium-web/screen-sweep/tablet-save-preview.png)

Chromium 143, Firefox 144 and WebKit 26 passed the 64.3 MiB pack update on Web at desktop 1440×900. An injected 48 MiB available-storage estimate blocked the update. An injected catalog-write quota error preserved the active version and archive keys. After removing both injected faults, the update survived reload, passed Validate, exported with the original SHA-256 and advanced the native audio clock for both WAV and MP3 in gameplay. The SDK-built update fixture was 67,447,297 bytes with SHA-256 `d01b576f635ea2a5e79d8bb0852c7776a8cc405823c37f3b2be7ae15d633cdd8`. Chromium and Firefox used Blob archive storage, and WebKit used chunk storage. These results cover controlled desktop quota failures. Physical storage pressure and large-library RAM remain open. [Large-pack log](../../artifacts/v0.5.0/qa/local-review-seek-candidate/large-pack.log) · [Fixture inventory](../../artifacts/v0.5.0/qa/local-review-seek-candidate/fixtures.jsonl)

Chromium, Firefox and WebKit passed encrypted RF-USP Full → Lite → Full → Web, repeated merge and Lite Time Machine. The harness compares the Winter passport, player name, equipped items, play records and ledger entries across the transfer. Those entries include the finale achievement, Aurora Shards and Winter XP. Chromium also passed Web opt-in offline reload, a partial Winter soundtrack read, and restoration of three generated chart projects with media from an encrypted Lite save to Full. [Transfer log](../../artifacts/v0.5.0/qa/local-review-seek-candidate/encrypted-edition-transfer.log)

## Full and Lite interface matrix

The standalone sweep opens Full and Lite directly from the verified extraction. It uses desktop 1440×900, portrait 390×844, landscape 844×390, and tablet 768×1024, with touch emulation for the last three. Each edition exercises 22 shared screen states plus its Winter screen. Full opens the campaign landing page and checks that the map is present. Lite displays the campaign availability notice and the postcard control after importing a completed Winter save.

The sweep checks visibility, horizontal overflow and whether each target intersects the viewport after scrolling. It reaches gameplay, Pause, results and replay through the regular controls and lets the demo end naturally. It also checks for page errors and attempted HTTP requests. Playwright WebKit runs with native fullscreen disabled. The viewport checks are desktop-host automation.

All 552 standalone checks passed on this ZIP, with 23 states at each viewport in each browser and edition. The run produced a screenshot for every check. [Screenshot inventory](../../artifacts/v0.5.0/qa/standalone-screen-matrix/screen-sweep-screenshots.json)

| Browser engine | Full | Lite |
| --- | ---: | ---: |
| Chromium 143.0.7499.4 | [92/92](../../artifacts/v0.5.0/qa/standalone-screen-matrix/chromium-Full.log) | [92/92](../../artifacts/v0.5.0/qa/standalone-screen-matrix/chromium-Lite.log) |
| Firefox 144.0.2 | [92/92](../../artifacts/v0.5.0/qa/standalone-screen-matrix/firefox-Full.log) | [92/92](../../artifacts/v0.5.0/qa/standalone-screen-matrix/firefox-Lite.log) |
| WebKit 26.0 | [92/92](../../artifacts/v0.5.0/qa/standalone-screen-matrix/webkit-Full.log) | [92/92](../../artifacts/v0.5.0/qa/standalone-screen-matrix/webkit-Lite.log) |

The four screenshot spot checks cover desktop Pause and landscape Winter campaign in Full, plus the portrait Winter notice and tablet Editor in Lite. [Desktop Pause](../../artifacts/v0.5.0/qa/standalone-screen-matrix/chromium/full/screen-sweep/desktop-pause.png) · [Landscape Winter campaign](../../artifacts/v0.5.0/qa/standalone-screen-matrix/firefox/full/screen-sweep/landscape-winter-campaign.png) · [Portrait Winter notice](../../artifacts/v0.5.0/qa/standalone-screen-matrix/webkit/lite/screen-sweep/portrait-winter-save-portability.png) · [Tablet Editor](../../artifacts/v0.5.0/qa/standalone-screen-matrix/chromium/lite/screen-sweep/tablet-editor.png)

## Full and Lite startup comparison

The startup benchmark compares the Full and Lite HTML files from the verified pre-seek-fix ZIP and the current ZIP. It alternates the editions and balances the order of the candidates over eight paired rounds per edition. Each run opens a fresh, offline Chromium browser at 360×800 with 4× CPU throttling and HTTP cache disabled. The operating-system file cache stays enabled. The measured interval runs from navigation to the visible Quick demo control in Song Select. These measurements cover desktop-host startup. Device timing, memory and battery remain open. [Raw samples](../../artifacts/v0.5.0/qa/local-review-seek-candidate/benchmark/samples.jsonl)

The first attempt stopped after 21 runs for a machine move. The table uses only the complete 32-run series started after the move. The primary result is the median of the within-round deltas. [Interrupted samples](../../artifacts/v0.5.0/qa/local-review-seek-candidate/benchmark/interrupted-before-move/samples.jsonl) · [Benchmark summary](../../artifacts/v0.5.0/qa/local-review-seek-candidate/benchmark/summary.json)

| Edition | Pre-fix median | Current median | Paired median change | Slower pairs | Paired 95% bootstrap interval |
| --- | ---: | ---: | ---: | ---: | ---: |
| Full | 9,278.5 ms | 9,586.0 ms | −16 ms | 4/8 | −955 to +1,005 ms |
| Lite | 2,872.0 ms | 2,836.5 ms | +9 ms | 4/8 | −89 to +67 ms |

The predefined threshold requires a paired median increase of at least 250 ms and 5%, with at least seven of eight slower pairs. Both editions stayed below that threshold. Full's wider interval limits the precision of this estimate.

## Scope and decisions

- Setlist difficulty options come from the selected song. Submission and execution use exact lookup. An unavailable queued chart is skipped with its reason. Quick Setlist selects a real difficulty when it constructs each entry and leaves the account default intact.
- Validate and Export read the live catalog and compare a fresh parse to identity, version, manifest, asset intervals, sizes, hashes, and song and chart inventory. Rollback validates the retained archive before mutation. A corrected pack may repair an untrustworthy catalog version. Transactions are scoped to pack storage.
- RF-USP v1 resolves recorded chart ID and difficulty against the active catalog. It reports missing packs, disabled packs, a compatible revision in another version, or unavailable chart revisions. Old references without chart evidence show an unverified version difference. Play and replay records stay in the account save.
- The shared media reader checks complete WAV chunk structure, MP3 frame structure and recording duration, and structural PNG/JPEG constraints. Native playback verifies decoder support for the exercised files. The parser does not decode every sample or pixel. See the [pack specification](RF_CONTENT_PACK_1_0.md) for supported codecs and boundaries.
- The menu pulse registered the gameplay audio element with `AudioContext.createMediaElementSource()`, even though the pulse stopped in gameplay. WebKit could hang on the Pause click or report a changing paused position on this path. A controlled change to the failing Full and Lite files removed only gameplay audio from the pulse listeners and passed the original regression. Gameplay now uses the native media path. Menu preview and background music still drive the pulse, and hit sounds still use Web Audio.
- CI runs automated tests, builds reproducibly, verifies the package, and runs three browser engines on its extracted Web and standalone files. Stable, prerelease and Pages require manual dispatch with the approved CI-produced ZIP SHA-256 and the standalone legacy playback suite. Publications and deployments take verified artifacts downstream of those checks. Remote execution remains pending.
- Community imports support music and accent themes. Winter Forge's campaign, Frost Warden, training and rewards use the bundled official provider in Web and Full. Imported campaign, boss, reward, challenge and training capabilities remain outside the implementation. No V1/V2/V3 algorithms were changed.

## Regression evidence

The checklist and table cover the packaging tests and Local Review reruns for the same ZIP. Earlier test logs retain their original receipts.

| Check | Evidence |
| --- | --- |
| Automated tests | The candidate suite includes the earlier pack and integrity regressions plus the native Pause ordering and cancellation tests. The exact run is linked in the checklist. |
| Browser and edition matrix | Nine Content Pack lifecycle runs on Chromium 143, Firefox 144 and WebKit 26 across Web, Full and Lite. The fixture reimports the downloaded pack and exercises real audio, disable, dependencies, repair, update and rollback. |
| Corruption and interruptions | Chromium detected inconsistent catalog data in Validate, repaired it, rejected a corrupt rollback candidate, survived a reload during a pending update, and exercised abort, quota failure, race, and lost archive recovery on this ZIP. WebKit read recording bytes across three chunks. |
| Account and RF-USP | The same installed pack was shared by two accounts while scores and accent stayed isolated. Current Chromium coverage includes encrypted save and replay recovery. All three engines completed the encrypted cross-edition round trip, repeated merge and Lite Time Machine on this ZIP. |
| Winter route migration | Both partial v0.4.0 fixture variants were imported and merged again on this ZIP. Echo and Crystal each retained their stage, plays, and next unlocked Cavern stage. Winter retains 23 recordings, 88 active charts, 52 historical charts and four chapters. |
| Visual | Chromium, Firefox and WebKit passed 276 Web checks and 552 standalone Full and Lite checks on this ZIP. Chromium also passed ten Pack Manager viewport sizes with Classic and Winter. |
| Gameplay and legacy | The packaged Full and Lite regression verifies the mouse click during a held note, frozen audio and score, rotation with the same canvas, countdown interruption, recovery from rejected audio playback, and 0.5× hold re-grab. It also verifies that gameplay audio stays out of the menu analyser. The three-engine results are linked in the packaging receipt. The Frost Warden touch rerun passed on this ZIP in Chromium emulation. |
| Benchmark | Startup is compared per edition against the pre-seek-fix candidate. See the [Full and Lite startup comparison](#full-and-lite-startup-comparison). |

Find the packaging receipt and `SHA256SUMS` alongside the ZIP in `artifacts/v0.5.0/`. The standalone interface evidence is under `qa/standalone-screen-matrix/`. The other Local Review reruns are under `qa/local-review-seek-candidate/`, and the seek, Pause and pack lifecycle results are under `qa/webkit-seek-resume/`. Earlier runs retain their candidate receipts.

## Desktop Winter playthroughs

On December 6, 2026, the desktop runs used Chromium 143 offline at 1440×900 and Full Edition extracted from this ZIP. The extracted HTML matched SHA-256 `0c293bfe900d2b5306d7d4979ae4f9157ef7774d1c8ffb8f088521d56344a9a6`. Scripted keyboard events went through the game's ordinary key handlers and the audio clock ran at 1× with game autoplay off.

| Stage | Difficulty | Accuracy | Verified outcome |
| --- | --- | ---: | --- |
| Follow the echoes | Easy | 92.41% | Cleared and independently unlocked A voice beneath the ice. |
| Read the crystal pulses | Normal | 89.67% | Easy was unavailable. Normal cleared and independently unlocked A voice beneath the ice. |
| Frost Warden round 1 · Frozen Armor | Normal | 89.37% | Finished with 0% armor and 39% player HP. Continue opened round 2. |
| Frost Warden round 2 · Whiteout | Normal | 96.13% | Finished with 0% armor and 100% player HP. Seven remapped hits were accepted, and Continue opened round 3. |
| Frost Warden round 3 · Aurora Overdrive | Normal | 99.99% | Finished with 0% armor and 100% player HP. Seven remapped hits were accepted. The victory scene appeared and Aurora Symphony unlocked. |

The two Cavern runs started in separate browser contexts with an imported checkpoint through The door remembers. The checkpoint set the Door clear to 85% to keep the 94% shortcut closed. Each run's RF-USP export contained its own clear with the other route still unplayed. The boss run imported a checkpoint through Summit Crossing and played rounds 1, 2 and 3 in sequence. All three rounds showed warning and attack phases, and the RF-USP export contained all three completion records.

The first boss run cleared round 1 and timed out when the test tried to click Skip transition after the scene auto-dismissed. The rerun let the scene close on its timer before using the regular Continue actions. It retained the checks for armor, accepted input, unlocks and exported progress. Human timing and campaign acceptance are still open. iPhone and iPad testing is deferred. [Initial boss log](../../artifacts/v0.5.0/qa/local-review-seek-candidate/winter/boss.log) · [Boss rerun results](../../artifacts/v0.5.0/qa/local-review-seek-candidate/winter/boss.json) · [Branch results](../../artifacts/v0.5.0/qa/local-review-seek-candidate/winter/routes.json)

## Open P0 and P1

| Gate | State |
| --- | --- |
| P0 format, registry, and lifecycle | Local regression cleared for supported music and theme imports. |
| P0 Winter and RF-USP | Local migration, save, core reward and rollback cases cleared. The scripted desktop run cleared both Cavern branches and all three boss rounds. Human route and boss timing acceptance is open. |
| P0 security and integrity | Local structure, media, storage and account tests cleared. Real-device storage pressure and media decoder coverage remain open. |
| P0 UX | Natural-playback mid-hold Pause cleared on local WebKit Full and Lite. The WebKit Lite Skip intro and replay slider cases passed after the seek and resume fix. Native pickers, audio gestures, touch latency and physical portrait and landscape checks remain open. |
| P0 distribution | Two matching local builds and exact digests are recorded for this ZIP. Production approval and GitHub runner execution remain open. |
| P0 quality | Browser regression evidence is local. Android device coverage remains open. iPhone and iPad testing is deferred. |
| P1 | The scoped interface matrix passed for Web, Full and Lite in three browser engines and four viewport sizes. Beyond this matrix, additional modal and theme combinations, physical devices and broader decoder coverage remain open. |

## Developer acceptance on physical devices

iPhone and iPad checks are temporarily deferred.

- [ ] On Android, iPhone and tablet, open Web and the supported standalone file routes. Import a sample pack through the native picker. Disable, reinstall, export and restart the browser. Repeat with limited quota.
- [ ] Verify portrait and landscape safe areas, tap and hold timing, pause/resume, audio gestures and Bluetooth latency in a human session.
- [ ] Finish both Crystal Cavern routes and all three Frost Warden rounds manually. Verify a partial save reopens at the expected checkpoint.
- [ ] Exercise encrypted backup, Smart Merge, Time Machine and replay restoration after reinstalling the matching revision. Include an update that changes the chart.
- [ ] Verify the approved ZIP and Web/Full/Lite hashes against the detached receipt before using the manually triggered production workflows.

## Change locations

- Game and storage changes are under `src/app.js`, `src/rf-practice.js`, `src/rf-save-ui.js` and `src/packs/`. The standalone bundler includes the new save-content presentation module.
- Regression cases are in `tests/rf-hardening.test.js` and `scripts/browser-v050-packs.cjs`. The legacy and benchmark harnesses accept verified extraction paths.
- Playback ordering is covered by `tests/playback-session.test.js` and `scripts/browser-v050-seek-resume.cjs`.
- Artifact verification lives in `scripts/verify-release-artifact.py`. Shared automated verification and manual production gates are in `.github/workflows/`.

## Master Prompt cross-check

**Verified** means the main requirement has direct local or retained baseline evidence. **Partial** means a supported implementation exists with incomplete acceptance coverage. **Open** is a release gate that still needs evidence. **Process** has a local audit trail. The independent input table and the original attachment cover the same 64 numbered requirements.

| # | Requirement | Hardening disposition |
|---:|---|---|
| 01 | Primary mission | **Partial**. The Content Pack system is integrated and locally packaged. Stable P0 remains open. |
| 02 | Autonomous execution | **Process**. Local code, tests, build and qualification have an audit trail. Production approval is separate. |
| 03 | Development principles | **Verified**. Runtime remains dependency-free. Bounded parsing, atomic storage and scoped fixes were retained. |
| 04 | Protect existing systems | **Partial**. Baseline tests and legacy regression journeys cover the main paths. Physical acceptance remains open. |
| 05 | Generator freeze | **Verified**. V1, V2 and V3 algorithm sources were left at the Git baseline and V2 remains the default. |
| 06 | Baseline audit | **Verified**. The independent input ZIP was matched to SHA-256 `22ab26960414cfc1037da73fd1f6ba869017db418141df456c288b4a173eecf0`. Source baseline is `5ddfdbb`. |
| 07 | Architecture | **Partial**. Registry, parser, provider, storage, presentation and save resolution have clear interfaces. Winter uses its existing adapter. |
| 08 | Capabilities | **Verified**. Music and accent themes can be combined. Unsupported imports receive a validation error. |
| 09 | Package format | **Verified**. Binary 1.0 has executable browser and CLI readers and writers. |
| 10 | Manifest | **Verified**. Strict fields cover versions, dependencies, license, inventory and previews. |
| 11 | Identity and versions | **Verified for supported content**. Namespaces, recording-plus-chart revision and difficulty-aware replay lookup are covered. Winter IDs remain stable. |
| 12 | Asset resolution | **Partial**. Official and imported sources work. Their separate loading paths remain documented. |
| 13 | Registry | **Verified locally**. Validate checks current archive and catalog identity, inventory and integrity. |
| 14 | Install | **Verified locally**. Review, dependency and quota checks precede the atomic commit. |
| 15 | Enable, disable, uninstall and reinstall | **Verified locally**. Browser matrix covers the transitions and retained records. |
| 16 | Update and rollback | **Verified locally**. Interrupted writes and readiness survive. Rollback checks retained bytes while preserving the active copy on failure. |
| 17 | Dependencies | **Verified locally**. Version bounds, cycle and active-dependent conflicts have regression coverage. |
| 18 | Import, export and repair | **Verified locally**. Catalog comparison is shared, and actual downloaded bytes are reimported. |
| 19 | Data-only policy | **Verified locally**. Paths, types, text and theme tokens are restricted by schema. |
| 20 | Validation resistance | **Partial**. Hashes, archive framing, media structure and recovery checks pass. Real-device storage pressure and broader decoder coverage remain open. |
| 21 | Progression trust | **Verified locally**. Community play keeps scores and replays with Unranked status. The gameplay fixture confirms core reward gating. |
| 22 | Winter official expansion | **Partial as architecture**. Bundled provider retains complete Winter assets and game rules. Generic community campaign import is outside supported capabilities. |
| 23 | Migration | **Partial**. Completed and interrupted route saves and repeat merge are tested. The full history of every mid-boss state remains open. |
| 24 | Winter coupling | **Partial**. Pack data and provider are separated while bespoke game mechanics stay frozen. |
| 25 | Demo and sample | **Verified**. NEON CIRCUIT and First Signal remain playable and First Signal reproducible. |
| 26 | Pack Manager | **Verified locally**. Search, sort, lifecycle, storage and details use the real registry. |
| 27 | Art direction | **Partial**. Existing Winter visuals and safe pack accent display are covered. An expanded art library is outside hardening. |
| 28 | Navigation and version | **Verified locally**. Song Select reaches Packs, and edition/splash metadata stay at v0.5.0. |
| 29 | Install UX | **Verified locally**. Review, validation state, progress and error actions use real storage results. |
| 30 | Universal library | **Verified locally**. Library, practice and setlists validate exact chart availability. |
| 31 | Classic and Winter | **Verified on tested layouts**. Pack Manager uses both themes, and account accents follow the active pack. |
| 32 | RF-USP extension | **Verified locally**. Format stays at version 1 and archives remain separate. |
| 33 | Missing content | **Verified locally**. Missing, disabled, compatible version change and unavailable chart revision produce distinct outcomes. |
| 34 | Account isolation | **Verified locally**. The same installed pack is shared while score history and accent remain isolated between accounts. |
| 35 | Backup, merge and Time Machine | **Partial**. Critical encrypted round-trips and repeat merges are covered. Every damaged storage/device state remains outside the tested matrix. |
| 36 | Web | **Verified locally**. Pack lifecycle on Web and Chromium opt-in offline reload are exercised. |
| 37 | Full | **Verified locally**. Standalone lifecycle, interface, save transfer, both Crystal Cavern branches and all three Frost Warden rounds are exercised. |
| 38 | Lite | **Verified locally**. The standalone interface, demo, Winter save portability and imported packs are exercised, including WebKit byte-chunk storage. |
| 39 | Distribution | **Verified for Local Review**. ZIP, Web tree and standalone hashes are included in the detached receipt. |
| 40 | SDK | **Verified locally**. Pack builder, validator, inspect, template and migrate-chart exist. Extracted SDK validation is part of qualification. |
| 41 | Content creation docs | **Verified**. Spec and player/SDK guide explain supported validation and capabilities. |
| 42 | Asset loading | **Partial**. On-demand asset ranges worked in the multi-chunk test. Large-library RAM/interaction studies remain open. |
| 43 | Storage controls | **Partial**. Quota, atomic mutation, corruption, cleanup and repair are covered. Physical storage pressure is open. |
| 44 | Benchmarks | **Verified for the stated workload**. Candidate digests and the interleaved Full/Lite A/B measurements are recorded. Device battery and memory conclusions are open. |
| 45 | Device matrix | **Partial**. The Playwright matrix covers Web, Full and Lite across three browser engines and four viewport sizes. Physical-device coverage remains open. |
| 46 | All-screen visual QA | **Partial**. The current ZIP passed 828 checks across Web, Full and Lite. Further modal, theme and real-device combinations remain open. |
| 47 | Mobile usability | **Partial**. Emulated input and viewport reachability were exercised. Native file pickers, safe areas and keyboard remain physical checks. |
| 48 | Mobile gameplay | **Partial**. Automated touch, hold, cancellation and pause checks ran. WebKit passed mid-hold Pause on Full and Lite. Physical Safari and hardware timing remain open. |
| 49 | Screenshot QA | **Partial**. Web, Full and Lite screenshot inventories and selected desktop, portrait, landscape and tablet spot checks are in the receipts. Physical-device coverage remains open. |
| 50 | Test strategy | **Verified**. Prior unit assertions were preserved and audit regressions were added. |
| 51 | Pack lifecycle tests | **Verified locally**. Includes exported archive reimport, unavailable Setlist difficulty and catalog/rollback consistency. |
| 52 | Migration tests | **Partial**. The two Cavern branch copies and encrypted workflows are covered. Full device-transfer matrix remains open. |
| 53 | Recovery tests | **Verified locally**. Quota, abort, concurrency, catalog disagreement, missing asset and reload before commit were exercised. |
| 54 | Honest testing | **Verified for this report**. Browser emulation, scripted progress, prior evidence, and physical/human gaps are labeled. |
| 55 | Technical docs | **Verified for supported scope**. Format and player guides record capability and media limits. |
| 56 | Coding handoff | **Verified**. AGENTS, progress, qualification, SDK and evidence locations are documented. |
| 57 | Release documentation | **Verified for Local Review**. Notes, guide, spec, status and acceptance checklist are present. |
| 58 | Seven phases | **Process**. Baseline, implementation, migration, presentation, SDK, QA and packaging have outputs. |
| 59 | Checkpoints | **Verified**. Progress and independent input digest are retained. |
| 60 | Recovery of work | **Process**. Existing checkpoint and detached evidence allow handoff. A session interruption was not staged. |
| 61 | Feature freeze | **Verified**. Changes address release hardening. No new Generator or campaign rewrite was performed. |
| 62 | P0 release gates | **Open for Stable/Production**. Real-device and human campaign acceptance, GitHub runner verification, and production approval remain open. |
| 63 | P1 polish | **Partial**. Search, preview and storage controls passed local pack checks. Additional interface configurations and real-device media and storage coverage remain open. |
| 64 | Final report | **Verified for Local Review**. The checklist binds the current artifact and separates verified results, earlier evidence, and open checks by who can perform them. |
