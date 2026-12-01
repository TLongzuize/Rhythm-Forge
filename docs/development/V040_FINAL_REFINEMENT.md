# Rhythm Forge v0.4.0 · Final refinement checkpoint

November 29, 2026 · Local release candidate. Publication remains pending.

## Implementation

- **One RP source.** Results and exported performance read the saved ranked RP. The HUD shows a live projection. The legacy provisional performance rating remains in the versioned analysis payload for existing data and analysis clients. Post-play insights presents timing spread, input bias, consistency, combo recovery, measured skill patterns and practice targets.
- **Local profile.** Local Rank identifies the active account by its display name or Guest. One best eligible grade per recording supplies the SS, S and A shelf. The existing ScoreV2 grade thresholds remain in use. Historic grade codes are mapped to their current equivalent in the UI, with saved results preserved. There are 24 achievement cards across Play, Timing, Progression, Practice and Winter Forge. Eligible ledger unlocks can confer titles and frames. The active account controls its statistics and the separate Profile PNG.
- **Three rounds.** Frozen Armor shifts the receptor shells around stable anchors. Whiteout adds veiling, drift and speed shifts. Aurora Overdrive adds recognizable dashed decoys. Normal gets one inner-lane swap in each of the last two rounds. Hard mirrors Whiteout and rotates Overdrive. Expert gets two windows per round. A hold retains the input that started it. Reducing motion keeps the warnings and positional challenge. Defeated armor cannot recover and the song plays to its end. The last round shows a skippable victory before Results.
- **The Lost Aurora.** The rehearsal cylinder connects Mira, Tavi and the Warden from the village to the final concert. There are revised chapter, boss and ending scenes. Coming Soon appears once after the last chapter's stages. Fourteen recordings changed. There are 23 active recordings, 88 current gameplay charts and 23 distinct illustrated scene assets. Historical chart definitions remain available for prior saves. Retired recordings are outside both distribution builds.
- **Art direction.** Gold village windows, copper workshop machinery, ice-blue cavern landmarks and violet summit light carry across the illustrated scene cards and gameplay backgrounds. The original Home layout keeps its controls and logo. The wreath adds individual fir branches, berry clusters and twinkling lights. Snow, aurora, socketed bulbs and ornaments share the menu layer. The startup adds a staged aurora reveal and fades over a loaded shell. Reduced Motion shortens the fade and suppresses decorative animations.
- **Navigation and settings.** Classic uses the original v0.3-era baseline layout and visual rules. Winter styling is attached to the seasonal shell. Event routes and event results retain their own appearance under Classic. Song Select has one gameplay Options dialog, a reachable dock and an in-bounds desktop Play button. Profile, Settings and Results have revised layout and hierarchy.

## Evidence

| Engine | Build and theme | Coverage | Result |
|---|---|---|---|
| Chromium | Offline standalone · Winter | 360×640, 360×800, 390×844, 430×932, 844×390, 600×960, 1024×768, 1280×800, 1920×1080, 2560×1080. Home, Song Select, Generator, Editor, Tasks, Profile, Save Manager, Settings, Practice, Versions and event hub. Responsive geometry and selected screenshots. | Pass for listed route checks |
| Chromium | Offline standalone · Classic and Winter | Toggle and reload in portrait, seasonal event exception, Options focus and practice, intro skip during and before the animation, system and in-game Reduced Motion, touch scrolling from a song card. | Pass |
| Chromium | Offline standalone · Winter event | Both cavern routes, all three rounds, final victory ordering, Aurora Symphony, postcard PNG, encore, archived survey and encrypted save validation. The playthrough uses automated inputs and accelerated audio. | Pass for automated journey |
| Chromium | Offline standalone · Winter event, 390×844 | Imported completed save. Expert touch input on the fixed and both remapped layouts, visual attack rendering and phase text. | Pass for emulated touch |
| Chromium, Firefox, WebKit | Standalone | Account, encrypted export/import, selected previews, menu audio continuity. Playback fixtures include mid-hold resize, pause, countdown interruption, 0.5× hold re-grab and blur. | Pass for tested paths |
| Chromium | Production Web · default theme | v0.3 migration, separate account IDs, ranked keyboard fixture, matching Local Rank identity and score, shared Results/PNG title, grade and RP, background generation completion, corrupt-file rejection and checkpoint restore. | Pass for tested paths |
| Chromium | Production Web and offline standalone · Winter portrait, Classic landscape | Emulated touch chord, hold and release, cancellation, resume and retry at 390×844 and 844×390. Options interaction, setlist editing, all seven additional event tabs, dialogue, RF-USP import preview, profile card and postcard downloads. | Pass for listed interactions |
| Physical iOS and Android phones and tablets | Production Web and standalone | Private storage, native file dialogs, audio latency, prolonged touch, rotation, cold-start rendering and real-device transfers. | Not tested during this checkpoint |
| Human playtest on all four difficulties | Seasonal soundtrack and combat | Musicality, readability, learning curve and final Easy-to-Expert balance. | Not tested |

Evidence lives under `artifacts/v0.4.0/qa/`. The viewport matrix, account, playback, touch and campaign logs have the `refinement-` prefix. Representative images include `refinement-options-phone.png`, `refinement-profile-360x640.png`, `refinement-winter-landscape.png`, and the three `winter-polish-boss-*-390.png` captures. Opening the 360×640 Home exposed an Import button hidden by the fixed dock. The map also placed a snowflake action across the Village pin in portrait. These were corrected and retested. Results spacing and the Options panel were adjusted after reviewing phone screenshots.

The four Web and standalone touch runs save their captures under `qa/device-matrix/` and their result in `refinement-device-matrix.log`. The standalone keeps the soundtrack and art outside executable JavaScript, decoding assets when requested. It still contains all media in one file and is about 92 MiB. Native device memory and startup duration remain open. The local packager validates a temporary ZIP before replacing the last verified artifact.

In a 360×800 Chromium cold-start run with the browser cache disabled and CPU throttled 4×, Web reached the ready prompt in about 2.6 s and standalone in about 11.2 s. The first contentful paint occurred at 0.1 s and 0.2 s respectively. Both entered Home after Skip. These are emulated samples and may vary with host load. The test is available with `RF_VERIFY_STARTUP=1` in `scripts/browser-v040-device-matrix.cjs`.

After restoring a test checkpoint before Aurora Overdrive, Chromium replayed that round, the concert, the encore and a survey. The fixture equipped the Warden achievement title and concert frame and verified both in a validated full RF-USP backup. The campaign and reward logs identify the difference between the complete automated route and this targeted replay.

The Node suite passed 249 of 249 tests. The Web build, standalone HTML, and ZIP were generated locally. The ZIP passed an integrity check. Publishing workflows and Git refs were left untouched.

Still open are physical-device latency and performance, a human review of the soundtrack and difficulty, and screenshots plus interaction tests for every overlay across both builds and themes. Existing console, account, merge, save format and generator evidence applies to the particular fixtures in the [release gates](V040_RELEASE_GATES.md).

## Files

- `app.js`, `rf-account-ui.js`, `rf-progression.js` and `rf-save-data.js` contain UI and local-data changes.
- `rf-winter.js`, `rf-winter-ui.js`, `winter-charts.js` and `public/winter/` contain campaign, combat, charts and audio/artwork.
- `src/` contains the game and menu CSS. `scripts/` contains asset preparation, browser verification and packaging.
- `docs/development/mission/` contains the master documents. `docs/archive/` contains the earlier generator, performance and standalone reports.
