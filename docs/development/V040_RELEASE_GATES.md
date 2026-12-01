# Winter Forge v0.4.0 release qualification

Status **Development candidate. Production release gates remain open.**

The build metadata is `0.4.0`. Local artifacts live under `artifacts/v0.4.0/` and the Web build lives under `dist/`. The ZIP must contain both named standalone files and the production Web build. [Edition checklist and measurements](V040_EDITIONS.md) Release qualification applies to the exact generated artifacts and requires the entire browser, device, gameplay, save and event matrix.

The 27 November expansion replaces the six-stage route with 18 campaign stages and a three-song Frost Warden encounter. The latest candidate includes shared-HP Gauntlet, rehearsals, Encore, archived surveys and 23 active recordings. The earlier soundtrack results apply to their original artifacts. Current expansion evidence is tracked in the handoff and [expansion design](V040_WINTER_EXPANSION.md).

| Gate | Current evidence | Remaining qualification |
|---|---|---|
| RF Account | Chromium and Firefox exercised legacy conversion and same-name isolation. Chromium, Firefox and WebKit exercised offline account creation, PIN after reload, wrong/right PIN, duplication and isolated deletion. Chrome completed a fresh-account customization and play journey | Native mobile, quota, reset and concurrent-tab qualification |
| RF-USP | Same-account full merge exercised in desktop browser fixtures | Real cross-device transfer and old/new compatibility matrix |
| Binary container | Round-trip, renamed import, truncation and limits tested. Desktop Node round-tripped an encrypted backup of eight MP3s totaling 16.7 MB | Large actual media backups across platforms |
| Integrity | SHA-256, media binding and structural consistency checks passed. Chrome verified safe corrupted-payload refusal. Three browser engines passed injected IndexedDB rollback | Broader malformed input and quota tests |
| Derived statistics | RP, XP and Level caches recalculated in fixtures | Mixed legacy, current play and future progression records at scale |
| Encryption | Wrong-password and valid encrypted browser imports, KDF bounds, authenticated metadata tests | Native Safari and mobile file handling |
| Recovery | Current Chrome Web restored a named checkpoint and rejected a damaged file. The final HTML preserved the seasonal Gauntlet after history reset and exported a valid backup on Chromium, Firefox and WebKit. Earlier fixtures passed an injected import abort and success on retry | Interrupted file operations, partial recovery and complete Undo Merge journey |
| Migration | Representative v0.3.0 migration and induced transaction interruption passed in Chromium, Firefox and WebKit | Browser quota, legacy fallback and larger library matrix |
| Compatibility | Synthetic newly introduced module round-trip tested | Full version round-trip, including merges with untouched future records |
| Smart Merge | Repeated encrypted merge in Chrome. Stored play collision, tombstone, reset epoch and offline double-spend tests | Browser branch-conflict resolution and real device merges |
| Version Freedom | Opt-in Web cache passed offline reload in Chrome | History and upgrade behavior on actual hosted and offline devices |
| RP 2.0 | Representative feature/accuracy fixtures, automated manual-key playback earned RP | Human calibration, more diverse chart sequences and replay paths |
| XP and Level | Pure ledger rules and browser manual-key award exercised | Stress, branch merges, and every allowed source |
| Achievements | Stable reward identities and duplicate tests. A new Chrome player earned First Clear and retained it in a validated full backup | Broader unlock and consistency matrix |
| Gameplay | ScoreV2 accumulator equivalence with batch scoring, desktop playback evidence | Long-running mixed modes, replay/Ghost and real touch input |
| Pause and Resume | Chromium, Firefox and WebKit offline hold/resize, countdown, audio gesture recovery, repeated pause and blur | Native Safari, replay/autoplay during countdown and physical rotation |
| Mobile | Chromium checked chord, hold, release, touch cancellation, resume and retry on Web and standalone in both portrait and landscape. Song Select swipes, remapped boss taps, and selected menus and dialogs have separate browser evidence | Physical Android Chrome, iOS Safari and tablets, including rotation, input latency and RF-USP transfer |
| Background Generation | Chrome checked actual IndexedDB commits during another song’s play, pause and countdown and during Frost Warden with a seeded unlock. Cancellation, revision conflict, deletion and account switch also exercised | Wider browser, editor and long-audio stress matrix |
| Task Manager | Cancels, retries, serial queue, ownership and late result tests | Long-song memory and main-thread fallback under stress |
| UI/UX | Desktop and portrait Winter map, keyboard activation, focus handling, bottom Song Select dock and full/skip intro transitions exercised | Full screen-by-screen accessibility and hardware review |
| Winter Theme | Animated socketed bulbs follow the curved garland on Home, splash and menu headers. The menus have softly drifting aurora, snow, frost edges and ornaments. Intro and menu motion honor Reduced Motion. The gameplay root excludes this menu decoration | Human polish and performance acceptance |
| Soundtrack | 23 active recordings, 88 valid playable charts, and 18 distinct campaign tracks. The eight requested removals and the NEFFEX mirror are outside both distributions. Chromium played through the main route and both routes in the cavern | Human review of chart and recording pairings on target devices |
| Expedition | Offline Chromium covered both Cavern routes and the main campaign in two playback segments. The final candidate continued from a seeded checkpoint with the already verified prerequisites | Human completion on supported devices |
| Frost Warden | Unit fixtures cover visual intensity, timing-zone geometry, lane change boundaries, holds and defeated-state cleanup. Chromium checked Expert touch on remaps and all three rounds in the campaign | Human balance at each difficulty and physical input timing |
| Winter Journey | All 30 levels unlocked in a simulation of distinct stage mastery. Repeats grant zero extra reward | Human endgame and reward timing, rendering polish |
| Gift Forge | All eight crafts are reachable in simulation. Branch merges deduplicate identical crafts and flag overspending | Pricing playtest and browser conflict resolution |
| Aurora Symphony | Offline Chrome on the final candidate reached the two-route ending, exported a configurable PNG postcard, cleared the medley and an archived survey and validated the account backup | Human concert clear and physical offline QA |
| V1 | Four deterministic charts matched v0.3.0 baseline outputs | Full cross-browser generation regression |
| V2 | 35 existing tests and representative before/after benchmark | Wider human timing and pattern calibration |
| V3 | Experimental spectral-1 remains in place. Fresh tests covered five MAESTRO performances, 12 Onset_Leveau tracks and two dense full recordings. Consensus holdout at 25 ms reached 60.66% precision and 66.87% recall | Broader dense-mix and physical-device assessment. The Experimental designation remains appropriate |
| Standalone | Offline account, previews, menu audio and encryption exercised in Chromium, Firefox and WebKit. A 4× CPU-throttled Chromium cold-start sample showed the fallback by 0.2 s and reached the ready prompt by 11.2 s | Startup and peak memory on real phones and tablets, plus browser-specific storage behavior |
| Security | Bounds, derivation caps, authenticated encryption, record consistency, 16.7 MB encrypted media round-trip and three browser transaction fault tests | Peak memory on mobile, file-write interruption and quota thresholds |
| QA | Automated development suite and selected real-browser workflows | All remaining required journeys and P0 gate sign-off |

The [refinement report](V040_FINAL_REFINEMENT.md) records the current test matrix and separates screen-size emulation from real-device qualification.

## Three-edition checklist

- [x] Web, Standalone Full and Standalone Lite share v0.4.0. Full has all 23 active recordings and Lite excludes the Winter payloads.
- [x] Offline demo and edition routing exercised on Chromium, Firefox and Playwright WebKit. Full campaign artwork and audio regression also passed.
- [x] Encrypted Full → Lite → Full → Web transfer, Smart Merge and Lite Time Machine preserve the completed seasonal fixture on all three engines.
- [x] Chromium Lite generation with V1/V2/V3, encrypted media backup, simulated portrait and landscape multi-touch, and Profile, Performance and Postcard PNG checks.
- [x] Same-condition 4× CPU-throttled Chromium startup, interactivity, renderer memory and gameplay benchmark.
- [x] Production Web subpath and opt-in offline reload on Chromium. The three browser engines loaded Web from the subpath.
- [ ] Dedicated Lite mid-hold pause and audio recovery on WebKit. Chromium and Firefox passed. WebKit passed ordinary pause and exit.
- [ ] Native Android Chrome, iOS Safari and tablet input, file handoff, startup and storage qualification on physical devices.
- [ ] Human campaign, soundtrack and boss-balance acceptance on all four difficulties.
- [ ] Authorized remote release and hosted Web smoke check.

## Integrated regression coverage

Rows track the scenarios in Master Prompt §19. An observation applies to the named fixture or platform.

| # | Scenario | Evidence |
|---|---|---|
| 1 | Migrate v0.3.0 songs and historical results | Chrome and Firefox representative origin migration |
| 2 | Create, generate, play, earn RP/XP and export | Chrome new-player journey with automated keys and real audio, achievement and validated full backup |
| 3 | Generate A while playing B | Chrome confirmed A in IndexedDB while B kept playing with the same canvas and source |
| 4 | Complete during play, pause, countdown or boss | Chrome verified all four phases against committed projects. A synthetic unlock prepared the Frost Warden fixture |
| 5 | Cancel immediately before completion | Chrome gated a real worker reply and checked IndexedDB for missing charts |
| 6 | Change or remove the destination | Chrome tested revision conflict and deletion before releasing real replies |
| 7 | Switch accounts while a job is running | Chrome confirmed the charts stayed with the original owner |
| 8 | Repeated pause without extra judgments | Desktop browser fixture checked score and audio freeze |
| 9 | Hold re-grab | Chromium, Firefox and Playwright WebKit at 0.5× |
| 10 | Rotate during gameplay | Desktop viewport rotation passed. Physical rotation remains open |
| 11 | Complete Winter Forge | Both Cavern routes and the current finale exercised across two offline segments. The final run resumed from verified prerequisites. Human playtest remains open |
| 12 | Earn and craft | Gift Forge and 30-level reachability tests. Exact standalone crafted and equipped a cosmetic, then validated its presence in the full backup |
| 13 | Repeat import without duplication | Chrome applied the same encrypted file twice. Unit fixture compared resulting records and totals |
| 14 | Merge modified branches | Unit tests cover reset order, compatible records, conflicting plays, stale tombstones, and two independently crafted branches |
| 15 | Future save survives older round-trip | A synthetic newer version survived import and re-export. Cross-version app sequence remains open |
| 16 | Corruption preserves the active account | Chrome refused a damaged payload before preview and kept the project and result |
| 17 | Correct and invalid encryption authentication | Chrome and Firefox Web plus desktop offline engine fixtures and Node coverage |
| 18 | Bound oversized or malformed inputs | Node binary header, resource limits and consistency cases. Mobile resource measurements and the full storage failure suite remain open |
| 19 | Recalculate forged RP, XP and Level caches | RF-USP tests recomputed all three against underlying records |
| 20 | Exact Standalone starts offline | Offline game and encrypted account save in Chromium, Firefox and viewport-only WebKit. The full mobile, physical input and storage matrix remains open |

## External verification blockers

- Native Safari 26.5 passed a loopback smoke test for startup, artwork, MP3 capability and GZIP/AES-GCM. Its WebDriver process exits with `Unable to start the server: Operation not permitted`, which leaves the full native input and file matrix open.
- Android Debug Bridge returned an empty connected-device list. Local Apple device discovery did not have `devicectl` or `simctl`.
- Browser fixtures simulate presses and seasonal clears. Real human input and human campaign/music/balance acceptance still require participants and devices.
