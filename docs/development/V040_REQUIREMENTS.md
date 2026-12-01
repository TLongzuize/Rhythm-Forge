# Rhythm Forge v0.4.0 requirements

The IDs follow Master Plan Revision 2. The mission prompt supplements these rows. Status applies to the stated scope only. Use the handoff for evidence and outstanding acceptance cases.

## 00 · PROJECT OVERVIEW

- Status · IN PROGRESS
- Specification · Master Plan §0
- Evidence · Local v0.4.0 Web, Standalone Full, Standalone Lite and ZIP created from v0.3.0 baseline ad835c8. The platform and human acceptance matrix remains open. [Edition checkpoint](V040_EDITIONS.md)

## 01 · PRODUCT VISION

- Status · IN PROGRESS
- Specification · Master Plan §1
- Evidence · Local-only architecture retained. Product pillars below remain open.

## 02 · EXISTING FEATURE PRESERVATION

- Status · IN PROGRESS
- Specification · Master Plan §2
- Evidence · 205/205 baseline tests. Current tests preserve the legacy judgment and generator contracts. Common desktop account, library and gameplay paths exercised. Full preservation matrix remains open.

## 03 · RF LOCAL ACCOUNT 1.0

- Status · IN PROGRESS
- Specification · Master Plan §3
- Evidence · Chromium verified legacy conversion, same-name isolation and project preservation. Chromium, Firefox and WebKit verified creating a profile, rejecting a wrong PIN, switching with the correct PIN after reload, duplicating the profile and deleting the duplicate without removing the original. Native mobile and storage qualification remain open.
  - 3.1. Account Manager · IN PROGRESS
  - 3.2. Account Customization · IN PROGRESS

## 04 · LOCAL PLAYER PROFILE

- Status · IN PROGRESS
- Specification · Master Plan §4
- Evidence · Profile shows local history, recent plays, skill profile, RP/XP/level, challenges and achievements. Historical v0.3.0 history beyond its retention cap cannot be reconstructed. Full lifetime and section acceptance pending.
  - 4.1. Profile Overview · IN PROGRESS
  - 4.2. Profile Sections · IN PROGRESS

## 05 · RF UNIVERSAL SAVE PROTOCOL — RF-USP 1.0

- Status · IN PROGRESS
- Specification · Master Plan §5
- Evidence · The RF-USP 1.0 protocol and portable modules are documented. Chromium, Firefox and WebKit exercised encrypted offline export and same-account reimport. Actual device transfer and mixed-version compatibility are open.
  - 5.1. Save Types · IN PROGRESS
  - 5.2. Save Manifest · IN PROGRESS
  - 5.3. Data Modules · IN PROGRESS
  - 5.4. Binary Container Integration · IN PROGRESS

## 06 · RF SAVE MANAGER

- Status · IN PROGRESS
- Specification · Master Plan §6
- Evidence · Save Manager handles preview, Quick Save, branch checkpoints and restore. Chrome rejected a corrupted backup, preserved the account, then restored a named Time Machine checkpoint and created a recovery snapshot.
  - 6.1. Save Operations · IN PROGRESS
  - 6.2. Save Status · IN PROGRESS
  - 6.3. Time Machine · IN PROGRESS

## 07 · CROSS-VERSION COMPATIBILITY

- Status · IN PROGRESS
- Specification · Master Plan §7
- Evidence · IndexedDB namespaces isolate existing v0.3.0 saves. Chromium, Firefox and WebKit verified a representative interrupted migration left the original database and destination intact, then retried successfully. Synthetic future modules survived re-export. Actual cross-version transfer remains open.
  - 7.1. Backward Compatibility · IN PROGRESS
  - 7.2. Forward Compatibility · IN PROGRESS
  - 7.3. Downgrade and Return · IN PROGRESS
  - 7.4. Shared Database Protection · IN PROGRESS

## 08 · SMART SAVE MERGE

- Status · IN PROGRESS
- Specification · Master Plan §8
- Evidence · Keyed records, tombstones, conflicting IDs, reset epochs, duplicate rewards and Aurora Shard overspend exercised in targeted tests. Chrome repeated the same encrypted import. Cross-device branch work remains open.
  - 8.1. Merge Rules · IN PROGRESS
  - 8.2. Conflict Resolution · IN PROGRESS

## 09 · RF SAVE SECURITY & INTEGRITY SYSTEM 1.0

- Status · IN PROGRESS
- Specification · Master Plan §9
- Evidence · Binary bounds, authenticated metadata, SHA-256, KDF bounds, preview/commit isolation and record/media consistency checks are covered by fixtures. Chrome verified corruption leaves progress intact. The desktop Node stress run round-tripped eight real MP3s totaling 16,653,798 bytes. Storage faults and device peak memory remain open.
  - 9.1. Security Philosophy · IN PROGRESS
  - 9.2. RF Binary Save Container 1.0 · IN PROGRESS
  - 9.3. SHA-256 Integrity Verification · IN PROGRESS
  - 9.4. Derived Statistics Validation · IN PROGRESS
  - 9.5. Play Record Validation · IN PROGRESS
  - 9.6. Progression & Economy Validation · IN PROGRESS
  - 9.7. Optional Password Encryption · IN PROGRESS
  - 9.8. Password Management · IN PROGRESS
  - 9.9. Import Validation Pipeline · IN PROGRESS
  - 9.10. Save Integrity Report · IN PROGRESS
  - 9.11. Safe Save Recovery · IN PROGRESS
  - 9.12. Anti-Tampering Policy · IN PROGRESS
  - 9.13. Additional Security Requirements · IN PROGRESS
  - 9.14. Storage Reliability · IN PROGRESS
  - 9.15. Security Compatibility · IN PROGRESS

## 10 · RF VERSION FREEDOM

- Status · IN PROGRESS
- Specification · Master Plan §10
- Evidence · Version archive links, optional release checks and opt-in offline Web storage are available. Chrome verified an offline reload. Live release discovery and cross-version coexistence beyond fixtures remain open.
  - 10.1. Update Notifications · IN PROGRESS
  - 10.2. Historical Archive · IN PROGRESS

## 11 · RF POINTS 2.0

- Status · IN PROGRESS
- Specification · Master Plan §11
- Evidence · RP 2.0 uses unified difficulty, song grouping, ranking eligibility and versioned scoring. Chrome gave positive RP for automated manual key presses with real audio. Human calibration and broader chart comparison remain open.
  - 11.1. Core Metrics · IN PROGRESS
  - 11.2. Unified Chart Difficulty · IN PROGRESS
  - 11.3. Play RP Formula · IN PROGRESS
  - 11.4. Total RP · IN PROGRESS
  - 11.5. Ranked Eligibility · IN PROGRESS
  - 11.6. RP Versioning · IN PROGRESS

## 12 · FORGE XP & PLAYER LEVEL

- Status · IN PROGRESS
- Specification · Master Plan §12
- Evidence · Forge XP, level, caps and ledger claims use atomic commits. Desktop Chrome verified XP award through real audio with automated key input. Extended source, merge and balance checks remain open.

## 13 · ACHIEVEMENTS & CHALLENGES

- Status · IN PROGRESS
- Specification · Master Plan §13
- Evidence · Achievements and weekly challenge progress in profile, personal rhythm goals in Practice Studio. Week boundary, cross-branch and goal evidence pending.
  - 13.1. Achievements · IN PROGRESS
  - 13.2. Weekly Challenges · IN PROGRESS
  - 13.3. Personal Rhythm Goals · IN PROGRESS

## 14 · SONG MASTERY & COLLECTIONS

- Status · IN PROGRESS
- Specification · Master Plan §14
- Evidence · Song mastery and seasonal collection surfaces, ledger-backed unlocks, and equip controls present. Broader cosmetics and browser QA pending.
  - 14.1. Song Mastery · IN PROGRESS
  - 14.2. Cosmetic Collections · IN PROGRESS

## 15 · GAMEPLAY FEEL 2.0

- Status · IN PROGRESS
- Specification · Master Plan §15
- Evidence · Canvas rendering preserves existing hit feedback and adds combo milestones and optional aurora visuals. A 24-second Chrome run measured 16.7 ms p95 frame interval. Multi-device frame pacing remains open.

## 16 · JUDGEMENT PRESERVATION

- Status · IN PROGRESS
- Specification · Master Plan §16
- Evidence · All seven judgement tiers and existing ScoreV2/timing windows retained. Full end-to-end regression required.

## 17 · GAMEPLAY MODIFIERS

- Status · IN PROGRESS
- Specification · Master Plan §17
- Evidence · Mirror transforms the session snapshot, Hidden/Sudden affect note visibility, modifier metadata persists. Replay/ghost and Local Rank scenario verification pending.

## 18 · SMART PRACTICE 2.0

- Status · IN PROGRESS
- Specification · Master Plan §18
- Evidence · Weakest-section selection and bounded practice, adaptive retry rate and accuracy target in app.js/rf-practice.js. Manual and physical-device playtests pending.
  - 18.1. Practice My Weakest Section · IN PROGRESS
  - 18.2. Adaptive Speed · IN PROGRESS
  - 18.3. Practice Goals · IN PROGRESS

## 19 · PRACTICE PATTERN TRAINER

- Status · IN PROGRESS
- Specification · Master Plan §19
- Evidence · Twelve trainer patterns and local click track in rf-practice.js, wired through the existing engine. Structural and browser tests pending.

## 20 · PB RIVAL

- Status · IN PROGRESS
- Specification · Master Plan §20
- Evidence · PB Rival HUD uses events from matching recorded play and shows score, accuracy and combo deltas. Full replay and performance validation pending.

## 21 · SETLIST MODE

- Status · IN PROGRESS
- Specification · Master Plan §21
- Evidence · Quick and custom setlists, ranking per play, reorder/skip, next song and summary reachable via Practice Studio. Transition and audio lifecycle testing pending.

## 22 · PERFORMANCE HIGHLIGHTS

- Status · IN PROGRESS
- Specification · Master Plan §22
- Evidence · Timestamped result highlights and replay seek in app.js/rf-practice.js. Personal improvement overlay and full checks remain.

## 23 · APPLICATION STRUCTURE 2.0

- Status · IN PROGRESS
- Specification · Master Plan §23
- Evidence · Desktop and mobile navigation routes wired including Profile, Save Manager, Tasks, and Winter Forge. Review keyboard focus and responsive layouts.
  - 23.1. Desktop · IN PROGRESS
  - 23.2. Mobile · IN PROGRESS

## 24 · VISUAL DESIGN 2.0

- Status · IN PROGRESS
- Specification · Master Plan §24
- Evidence · Profiles, saves, tasks and event UI styling in src/styles.css. Visual review across platforms pending.

## 25 · SONG SELECT 2.0

- Status · IN PROGRESS
- Specification · Master Plan §25
- Evidence · Library sorting, favorites, PB previews, mastery, difficulty recommendation, practice/retry and missing-media relink wired. Regression and visual QA pending.

## 26 · RESULT SCREEN 2.0

- Status · IN PROGRESS
- Specification · Master Plan §26
- Evidence · RP/XP and unranked reason, practice actions/highlights, share, replay and event results wired. Further reward/level/mastery display and visual tests pending.

## 27 · MOBILE EXPERIENCE 2.0

- Status · IN PROGRESS
- Specification · Master Plan §27
- Evidence · Chromium, Firefox and WebKit passed responsive viewport rotation while a hold was paused. The latest standalone passed banner controls and layout at desktop, 320 px and 390 px portrait and 844×390 landscape. A Chromium touch fixture judged a real note on the correct lane. Physical rotation, touch and tablet QA remain open.
  - 27.1. Orientation · IN PROGRESS
  - 27.2. Portrait · IN PROGRESS
  - 27.3. Landscape · IN PROGRESS
  - 27.4. Mobile Requirements · IN PROGRESS

## 28 · ACCESSIBILITY & PERFORMANCE SETTINGS

- Status · IN PROGRESS
- Specification · Master Plan §28
- Evidence · Existing reduced motion/effect/hud/lane sizing controls and winter motion toggles in Settings. Contrast/focus and low-performance device review pending.

## 29 · THE LOST AURORA

- Status · IN PROGRESS
- Specification · Master Plan §29
- Evidence · The Lost Aurora includes 18 campaign stages across four chapters and the finale. Rescue and side dialogue, both Cavern branches, chapter shortcuts, the two-route ending and unlockable Encore stages are implemented. Earlier six-stage completion applies to the earlier artifact. See the current handoff for the full route check and human balance gate.

## 30 · EVENT INTRODUCTION & HUB

- Status · IN PROGRESS
- Specification · Master Plan §30
- Evidence · The first-launch intro, Home spotlight and Winter tabs are wired. The banner can be dismissed per profile and restored via Menu music. Dismissal survived reload and profile switching in Chromium, Firefox and WebKit. Full assistive-technology and physical-device acceptance remain open.
  - 30.1. First Launch · IN PROGRESS
  - 30.2. Event Spotlight · IN PROGRESS
  - 30.3. Event Hub · IN PROGRESS

## 31 · SNOWFALL EXPEDITION

- Status · IN PROGRESS
- Specification · Master Plan §31
- Evidence · The current route, stage unlocks, map lights, character quests, archived surveys and the First Voice recording are implemented. Chrome verified both prop interactions and the secret preview. Human chart playtest remains open.
  - Chapter I — Frozen Village · IN PROGRESS
  - Chapter II — Clockwork Workshop · IN PROGRESS
  - Chapter III — Crystal Cavern · IN PROGRESS
  - Chapter IV — Aurora Summit · IN PROGRESS

## 32 · FROST WARDEN — RHYTHM BOSS BATTLE

- Status · IN PROGRESS
- Specification · Master Plan §32
- Evidence · The three-song battle places Warden armor above the playfield and uses the standard player meter. Misses cost HP across all difficulties, with recovery possible before HP runs out. The current touch fixture verified all phase captions fit and exercised receptor frost, faded notes and visual echoes. The earlier Chrome Gauntlet fixture verified carried HP. Human tuning remains open.
  - Phase I — Frozen Armor · IN PROGRESS
  - Phase II — Blizzard Awakening · IN PROGRESS
  - Phase III — Aurora Overdrive · IN PROGRESS
  - 32.1. Boss Damage · IN PROGRESS
  - 32.2. Boss Features · IN PROGRESS

## 33 · AURORA RESONANCE

- Status · IN PROGRESS
- Specification · Master Plan §33
- Evidence · Boss accuracy affects glow strength; glow is optional. Frame pacing and combo response checks pending.

## 34 · WINTER JOURNEY

- Status · IN PROGRESS
- Specification · Master Plan §34
- Evidence · All 30 reward entries and thresholds are defined. A simulation reached level 30 through distinct stage mastery and confirmed duplicate claims grant zero reward. Human playtime and economy calibration remain open.

## 35 · GIFT FORGE

- Status · IN PROGRESS
- Specification · Master Plan §35
- Evidence · Eight cosmetics and transactional shard spending. A simulation reached all crafts via first clears and distinct mastery. An RF-USP fixture deduplicated identical purchases and reported incompatible offline spending. Human pricing calibration remains open.

## 36 · HIDDEN SNOWFLAKES

- Status · IN PROGRESS
- Specification · Master Plan §36
- Evidence · Six local discoverable snowflakes and secret reward. Claim idempotence passed in tests; visual and content QA pending.

## 37 · AURORA SYMPHONY

- Status · IN PROGRESS
- Specification · Master Plan §37
- Evidence · The current concert supports an alternate ending after both Cavern routes, customizable postcards, Encore and offline surveys. The old six-stage artifact had an end-to-end concert and RF-USP pass. See the handoff for verification of the current artifact. Human gameplay acceptance remains open.

## 38 · WINTER POSTCARD & PUBLIC PROFILE CARD

- Status · IN PROGRESS
- Specification · Master Plan §38
- Evidence · Local PNG exporter for the Winter Postcard and public profile card. Account privacy controls optional stats. Offline Chromium validated the postcard’s PNG signature. Public card privacy QA remains open.

## 39 · CHRISTMAS THEME — LIMITED EDITION

- Status · IN PROGRESS
- Specification · Master Plan §39
- Evidence · The original Home control layout carries an evergreen wreath, hanging ornaments and a lit garland. Song Select, Generator, Editor, Tasks, Profile, Save Manager, Settings, Practice, Versions, the event hub and results have themed page details. The startup and loader are decorated and the playfield excludes this menu decoration. Physical-device and human visual acceptance remain open.

## 40 · CHRISTMAS SOUNDTRACK

- Status · IN PROGRESS
- Specification · Master Plan §40
- Evidence · All 23 active recordings appear automatically in Menu music. Chromium, Firefox and WebKit exercised the playlist, custom media isolation and offline RF-USP backup and merge. The soundtrack includes 84 charts with per-recording credits, source URLs and digests. See the release gate for remaining review.
  - 40.1. Winter Music Player · IN PROGRESS

## 41 · VERSION-BASED SEASONAL EVENT

- Status · IN PROGRESS
- Specification · Master Plan §41
- Evidence · Version-based eligibility and event-local Passport, test confirmed 0.4.x enabled and 0.5.0 disabled. Cross-version event merge needs QA.
  - 41.1. Official Policy · IN PROGRESS
  - 41.2. Seasonal Passport · IN PROGRESS
  - 41.3. Future Event Framework · IN PROGRESS

## 42 · WINTER FORGE SEASON ROADMAP

- Status · IN PROGRESS
- Specification · Master Plan §42
- Evidence · Roadmap retained in Master Plan. Core stages remain in v0.4.0 development scope.

## 43 · RF GENERATOR V1

- Status · IN PROGRESS
- Specification · Master Plan §43
- Evidence · V1 remains Classic. Four deterministic chart outputs matched the v0.3.0 comparison baseline. Visible workflows and broader audio regression remain open.

## 44 · RF GENERATOR V2 — PATTERN ENGINE 2.1

- Status · IN PROGRESS
- Specification · Master Plan §44
- Evidence · V2 remains Default. Pattern Engine 2.1 was benchmarked against the baseline on five excerpts. Expert realized pattern-family count increased on four of five. Human suitability and full-length stress testing remain open.
  - 44.1. Pattern Eligibility · IN PROGRESS
  - 44.2. Advanced Patterns · IN PROGRESS
  - 44.3. Pattern Grammar · IN PROGRESS
  - 44.4. Diagnostics · IN PROGRESS
  - 44.5. V2 Maintenance · IN PROGRESS

## 45 · RF GENERATOR V3 — EXPERIMENTAL UPDATE

- Status · IN PROGRESS
- Specification · Master Plan §45
- Evidence · V3 spectral-1 remains Experimental. Fresh MAESTRO, Onset_Leveau and full Galaxy/Mutilator comparisons recorded. MAESTRO original test matched 67 of 280 chords. Consensus onset holdout at 25 ms reached 60.66% precision and 66.87% recall. Dense-mix reference uncertainty and device performance remain open.
  - 45.1. Baseline · IN PROGRESS
  - 45.2. Objectives · IN PROGRESS
  - 45.3. Benchmark Cases · IN PROGRESS
  - 45.4. Release Policy · IN PROGRESS

## 46 · BACKGROUND CHART GENERATION 1.0

- Status · IN PROGRESS
- Specification · Master Plan §46
- Evidence · Chrome verified actual IndexedDB commits during another song’s active play, pause, countdown and Frost Warden. Late cancel, revision changes, deletion and original-owner commit on profile switch verified. Long-audio fallback stress remains open.

## 47 · GENERATION MANAGER

- Status · IN PROGRESS
- Specification · Master Plan §47
- Evidence · Queue, statuses, cancellation, retry and original-owner destination are implemented. Unit and production browser fixtures cover serialization and races. Long-audio memory and fallback stress remain open.
  - 47.1. Job States · IN PROGRESS
  - 47.2. Task Manager · IN PROGRESS
  - 47.3. Resource Management · IN PROGRESS

## 48 · ASYNC STATE ISOLATION

- Status · IN PROGRESS
- Specification · Master Plan §48
- Evidence · Session snapshots own the chart, settings, media and account. Browser fixtures verified that a changed revision, removed destination or switched owner cannot redirect a late generation result. Broader editor and multi-tab signal refresh remain open.

## 49 · CRITICAL BUG FIX — PAUSE/RESUME

- Status · IN PROGRESS
- Specification · Master Plan §49
- Evidence · The v0.3.0 canvas detachment was reproduced. Playwright Chromium, Firefox and WebKit passed stable canvas, score/audio freeze, repeated pause, half-rate hold re-grab, gesture recovery and focus loss. Replay, autoplay and physical input remain open.

## 50 · CRITICAL BUG FIX — MOBILE ORIENTATION

- Status · IN PROGRESS
- Specification · Master Plan §50
- Evidence · The default orientation is automatic. Chromium, Firefox and WebKit passed portrait-to-landscape viewport rotation while paused without resetting the game. Physical touch, fullscreen and rotation remain open.

## 51 · CRITICAL BUG FIX — GENERATION COMPLETION

- Status · IN PROGRESS
- Specification · Master Plan §51
- Evidence · The generation pipeline writes to the originating song and uses an atomic revision guard. Chrome and Firefox tested an isolated completion while another title was paused.

## 52 · ADDITIONAL BUG AUDIT

- Status · IN PROGRESS
- Specification · Master Plan §52
- Evidence · The audit fixed pause canvas detachment, late generation writes, hold nudge constraints, outdated save previews and colliding pre-reset best results. The full candidate audit remains open.

## 53 · PERFORMANCE OPTIMIZATION

- Status · IN PROGRESS
- Specification · Master Plan §53
- Evidence · Incremental ScoreV2 accumulation, cancellable decode/generation, save worker and stable playback canvas are in use. Desktop frame and large-save evidence is available. Peak memory remains a concern, particularly on mobile.

## 54 · MODULAR ARCHITECTURE

- Status · IN PROGRESS
- Specification · Master Plan §54
- Evidence · Playback, generation, account storage, binary saves, validation, merge, progression, practice, offline and event logic have module boundaries. App rendering and routing still share app.js.

## 55 · STANDALONE BUILD

- Status · IN PROGRESS
- Specification · Master Plan §55
- Evidence · The local rebuild produced a 59.8 MB standalone and 40.2 MB ZIP. Chromium, Firefox and WebKit exercised local startup, encrypted account save and bundled seasonal audio. Physical devices and the full offline matrix remain open.

## 56 · AUTOMATED TEST SUITES

- Status · IN PROGRESS
- Specification · Master Plan §56
- Evidence · The current suite passed 240/240, including the Winter progression and Gauntlet save tests. The earlier Chromium, Firefox and WebKit matrix additionally passed interrupted IndexedDB import and migration, rejected a stale preview written from another connection, and committed a safe retry. Device and quota tests remain open.
  - 56.1. RF-USP Compatibility Tests · IN PROGRESS
  - 56.2. Generator Tests · IN PROGRESS
  - 56.3. Save Tampering Tests · IN PROGRESS
  - 56.4. Encryption Tests · IN PROGRESS
  - 56.5. Recovery Tests · IN PROGRESS
  - 56.6. Security Performance Tests · IN PROGRESS

## 57 · BROWSER & DEVICE QA

- Status · IN PROGRESS
- Specification · Master Plan §57
- Evidence · Desktop Chrome, Firefox and Playwright WebKit exercised offline and Web routes. Native Safari smoke tested startup, Winter artwork, cryptography and MP3 capability. Physical Android, iOS and tablet QA remain open.

## 58 · END-TO-END USER JOURNEYS

- Status · IN PROGRESS
- Specification · Master Plan §58
- Evidence · Chrome covered returning player, fresh account through ranked play and exported backup, background generation, corrupt-save preservation, encrypted import and checkpoint recovery. See the gate matrix for each browser fixture, human acceptance and physical-device journey.

## 59 · DEVELOPMENT ORDER

- Status · IN PROGRESS
- Specification · Master Plan §59
- Evidence · Dependency-ordered local integration, persistent checkpoints and evidence are recorded. No changes were published.
  - 59.1. Codex Model Strategy · NOT STARTED
  - 59.2. Astra Escalation Policy · NOT STARTED
  - 59.3. Quota Management · NOT STARTED

## 60 · RELEASE MANAGEMENT

- Status · IN PROGRESS
- Specification · Master Plan §60
- Evidence · Version 0.4.0, documentation, migration and recovery guides, license credits, static Web, single-file HTML and a ZIP are prepared for local review.

## 61 · FINAL RELEASE GATES

- Status · IN PROGRESS
- Specification · Master Plan §61
- Evidence · All Master Plan §61 gates are tracked individually in V040_RELEASE_GATES.md with evidence and remaining acceptance. Production sign-off is open.

## 62 · FINAL SCOPE POLICY

- Status · IN PROGRESS
- Specification · Master Plan §62
- Evidence · The ALL-IN scope remains active. No scheduled, device, human, or full security gate was waived.

## November 29 refinement

- Current evidence and remaining acceptance criteria are in the [refinement report](V040_FINAL_REFINEMENT.md).
- The active candidate includes RP and local identity corrections, true boss remaps, revised story and recordings, account rewards, modernized sharing, and a verified ten-viewport layout matrix for the main routes. Physical device and human playtest gates remain open.
