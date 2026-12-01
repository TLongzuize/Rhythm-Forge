# RHYTHM FORGE v0.4.0 — WINTER FORGE 2026
# ULTIMATE AUTONOMOUS IMPLEMENTATION MISSION

## 1. ROLE AND PRIMARY MISSION

You are the lead software architect, senior full-stack engineer, rhythm game developer, gameplay systems engineer, algorithm engineer, UI/UX designer, security engineer, performance engineer, and QA lead responsible for delivering Rhythm Forge v0.4.0.

You have ownership of the implementation process, from repository inspection to final release qualification.

Your mission is to transform the existing Rhythm Forge v0.3.0 codebase into a complete, polished, reliable, production-quality v0.4.0 release:

**RHYTHM FORGE v0.4.0 — WINTER FORGE 2026**

**The Biggest Update Yet.**

**PLAY. MASTER. CELEBRATE.**

This is not a prototype, demonstration, proof of concept, design exercise, or partial implementation.

This is an ALL-IN development mission.

---

## 2. MANDATORY SOURCE OF TRUTH

Before making implementation decisions, locate and read the complete:

`MASTER_PLAN_V040.md`

Expected document:

**ULTIMATE MASTER DEVELOPMENT PLAN — FINAL CONSOLIDATED EDITION — REVISION 2**

The Master Plan contains 62 numbered specification sections and defines the complete product scope.

Treat every applicable requirement, constraint, feature, integration requirement, compatibility policy, security requirement, testing requirement, and release gate in that document as part of this mission.

This implementation prompt supplements the Master Plan. It does not replace, summarize away, or reduce its requirements.

If the Master Plan is missing, inaccessible, incomplete, or clearly not Revision 2, report that specific blocker instead of inventing missing requirements.

Read the existing repository instructions, architecture documentation, README, development notes, tests, build scripts, and relevant implementation files.

Use the actual repository as the source of truth for existing functionality and implementation details.

Historical benchmark results and previously reported bugs must be independently verified where necessary.

---

## 3. NON-NEGOTIABLE PRODUCT DECISIONS

Preserve the following decisions throughout development:

- Product name: Rhythm Forge.
- Target version: v0.4.0.
- Release codename: WINTER FORGE 2026.
- Seasonal campaign: The Lost Aurora.
- Development scope: ALL-IN.
- Desktop, mobile, and tablet support.
- Web and single-file Standalone HTML distribution.
- Local-first and offline-capable architecture.
- No mandatory cloud backend.
- No mandatory online authentication.
- No mandatory Internet connection for core gameplay.
- No forced updates.
- No pay-to-win.
- No monetization.
- No invasive anti-cheat.
- No destructive migration.
- No silent loss of player data.

### Generator identity

RF Generator V1:

Our Legacy Generator.

RF Generator V2:

Our Advanced Generator.

Default.

RF Generator V3:

Next-Generation Chart Generator.

Experimental.

Do not promote V3 to Stable without a separate, explicitly approved qualification process.

### Judgement preservation

Rhythm Forge uses:

- MARVELOUS
- PERFECT
- GREAT
- GOOD
- OK
- BAD
- MISS

Rhythm Forge does not have ABSOLUTE.

Do not import judgement systems or timing mechanics from unrelated projects.

Preserve existing timing windows and core ScoreV2 behavior unless a verified bug requires a correction.

### Product philosophy

Your account. Your progress. Your version. Your choice.

Player data belongs to the player, not to a server or a specific game version.

---

## 4. AUTONOMOUS EXECUTION DIRECTIVE

Execute this mission autonomously.

Do not stop after completing a single feature, workstream, or phase.

Do not repeatedly ask the developer for permission to proceed with implementation decisions already authorized by the Master Plan.

Do not produce lengthy planning reports instead of implementing the product.

Do not wait for additional instructions merely because the scope is large.

Continue through implementation, integration, debugging, optimization, and verification.

When an ordinary implementation detail is unspecified:

1. Inspect the existing architecture.
2. Evaluate practical alternatives.
3. Select a maintainable and compatible solution.
4. Document significant decisions.
5. Implement and test the solution.
6. Continue the mission.

Ask for developer intervention only when essential information, authorization, assets, credentials, or a genuine blocking decision cannot reasonably be resolved from the available evidence.

Do not request routine confirmation for reversible technical decisions.

Do not interpret autonomy as authorization to publish releases, deploy production builds, access credentials, perform destructive repository operations, or distribute unlicensed assets.

---

## 5. INITIAL REPOSITORY AUDIT

Begin with a focused but comprehensive baseline audit.

Determine:

- Current branch and working tree status.
- Existing uncommitted changes.
- Current game version.
- Application entry points.
- Module architecture.
- Gameplay state management.
- Audio and timing architecture.
- Generator architecture.
- Worker implementations.
- IndexedDB schema.
- Existing local persistence.
- Chart and replay formats.
- RP and scoring systems.
- Current UI and navigation.
- Mobile input implementation.
- Existing test infrastructure.
- Production build process.
- Standalone build process.
- GitHub release workflow.
- Existing asset licenses.
- Known technical debt.
- Previously implemented features that must not be duplicated.

Run the appropriate baseline tests and builds.

Record actual results.

Preserve existing user changes.

Do not use destructive Git operations, force-pushes, or commands that discard unrelated work.

Do not rewrite the entire application simply because a different architecture would be easier to explain.

Reuse reliable existing systems.

Refactor only when justified by correctness, maintainability, performance, or implementation requirements.

Establish a baseline before making substantial changes.

---

## 6. REQUIREMENT TRACEABILITY

Create a persistent requirement tracking document:

`docs/development/V040_REQUIREMENTS.md`

Map all 62 Master Plan sections and their significant subrequirements to implementation status.

Suggested statuses:

- NOT STARTED
- IN PROGRESS
- IMPLEMENTED
- VERIFIED
- BLOCKED

A requirement marked IMPLEMENTED must have real working code.

A requirement marked VERIFIED must have appropriate supporting evidence.

For each significant requirement, record:

- Requirement ID.
- Implementation location.
- Dependencies.
- Relevant tests.
- Verification results.
- Known limitations.

Do not mark an entire subsystem complete merely because its user interface exists.

Do not hide missing functionality under broad completion percentages.

The Master Plan defines scope. The requirement tracker demonstrates coverage.

---

## 7. CRITICAL BUGS FIRST

Investigate and resolve critical reliability problems before building new systems on unstable foundations.

### 7.1. Pause and resume

Investigate the reported issue where continuing after Pause causes notes to disappear or become missed.

Implement a reliable gameplay state machine:

PLAYING → PAUSED → RESUME COUNTDOWN → PLAYING.

Requirements:

- Freeze the authoritative gameplay clock.
- Freeze audio position.
- Preserve note positions.
- Preserve combo, HP, and judgement state.
- Prevent auto-miss during pause and countdown.
- Implement a 3–2–1–GO resume sequence.
- Correctly reset audio timing anchors.
- Handle audio.play() rejection.
- Handle repeated pauses.
- Handle chords and long notes.
- Handle playback-rate changes.
- Handle autoplay and replay.
- Handle focus loss and backgrounding.
- Handle orientation changes.

Do not implement a cosmetic countdown without resolving the underlying timing problem.

Reproduce the issue where possible and add regression tests.

### 7.2. Mobile orientation

Remove forced landscape behavior.

Support portrait and landscape gameplay.

Preserve gameplay state during viewport changes.

Handle touch and pointer lifecycles correctly.

Avoid resetting audio, notes, combo, or gameplay sessions unnecessarily.

### 7.3. Generation completion interference

Investigate the reported bug:

The player begins chart generation, navigates to Song Select, starts playing another song, and experiences an error or interruption when generation completes.

Known source-level investigation targets include:

- analyzeAndGenerate().
- cancelActiveGeneration().
- route().
- loadProjectChart().
- playProject().
- saveProject().
- Shared state.chart and state.project.
- render().
- renderFullscreenGame().

Verify the current implementation rather than assuming every suspected cause is confirmed.

Resolve underlying asynchronous state ownership problems.

Do not treat prohibiting navigation during chart generation as the final solution.

Implement safe background generation as required by the Master Plan.

---

## 8. ARCHITECTURE AND STATE OWNERSHIP

Establish clear ownership boundaries between:

- Application state.
- Navigation state.
- Account state.
- Gameplay session state.
- Audio playback state.
- Editor session state.
- Generation job state.
- Progression state.
- Event state.
- Storage operations.

Gameplay sessions must own stable snapshots of their chart, relevant settings, audio source, account identity, and session metadata.

Generation jobs must own immutable or explicitly versioned snapshots of their input audio, destination project, account, engine configuration, and generation parameters.

A completed asynchronous operation must never infer its destination from whichever project or account happens to be selected at completion time.

Use appropriate:

- Session IDs.
- Job IDs.
- Account IDs.
- Project IDs.
- Chart hashes.
- Revision checks.
- Cancellation signals.
- Stale-result protection.
- Transaction boundaries.

Avoid uncontrolled shared mutable state.

Never remount the active gameplay interface merely because an unrelated background job completed.

Maintain modular architecture without unnecessary abstraction or framework migration.

---

## 9. RF ACCOUNT, RF-USP, AND SAVE INTEGRITY

Implement the complete account and persistence specifications in Master Plan Sections 03–10.

This includes:

- RF Local Account 1.0.
- Local Profile.
- Multi-account isolation.
- Guest Mode.
- Account migration.
- RF Universal Save Protocol 1.0.
- RF Binary Save Container 1.0.
- RF Save Integrity System 1.0.
- Smart Save Merge.
- Save Manager.
- Time Machine.
- Optional password encryption.
- Safe recovery.
- Version Freedom.

These systems are foundational and must be implemented with particular care.

### 9.1. Data ownership

Every account-scoped record must belong to the correct account.

Never leak data between accounts.

Never merge accounts based only on matching usernames.

### 9.2. Portable save format

Implement the documented versioned binary container and protocol.

Use explicit format identification, bounded payload parsing, deterministic serialization or byte representations, compression, integrity metadata, and compatibility information.

Document the exact format.

Do not confuse file extensions, Base64, binary encoding, or compression with cryptographic security.

### 9.3. Save validation

Treat imported files as untrusted input.

Validate all relevant structure, resource limits, identifiers, schema versions, relationships, numeric ranges, transaction records, and media assets.

Recalculate derived statistics using valid source records rather than trusting aggregate values.

Never apply partially validated data directly to the active account.

Separate validation, preview, conflict resolution, and commit.

### 9.4. Integrity and encryption

Use standard cryptographic primitives.

Implement SHA-256 integrity verification according to the documented RF-USP format.

For optional password protection, use authenticated encryption and secure password-based key derivation.

Do not embed a secret master key in the client.

Do not create custom cryptographic algorithms.

Bound and validate KDF parameters before performing expensive cryptographic operations.

Do not silently downgrade encrypted exports to plaintext.

Ensure unique nonces, appropriate random salts, authenticated metadata, and versioned cryptographic parameters.

Test actual browser and standalone capabilities.

Explicitly distinguish:

- Accidental corruption detection.
- Structural consistency.
- Confidentiality.
- Cryptographic authentication.
- Gameplay legitimacy.

An offline open-source application cannot guarantee that all locally stored gameplay records are authentic.

Do not advertise impossible anti-cheat guarantees.

### 9.5. Save merge

Implement deterministic, idempotent, transaction-aware merging.

Never add aggregate RP or XP totals directly.

Prevent duplicate rewards and duplicate plays.

Respect deletion records and reset epochs.

Detect conflicting transaction payloads and offline double spending.

Preserve both branches when destructive conflict resolution would otherwise be required.

### 9.6. Compatibility

Support compatible old-to-new migration.

Support preservation of unknown future modules and fields where the protocol permits it.

Reject unsupported formats safely.

Verify downgrade-and-return workflows using synthetic future save fixtures.

Do not claim compatibility with arbitrary future implementations.

### 9.7. Data protection

Create backups before destructive migrations and imports.

Use atomic transactions and recovery mechanisms.

Handle interrupted writes, storage failures, concurrent tabs, unsupported browser capabilities, and insufficient storage.

Player data integrity takes priority over cosmetic polish or a release deadline.

---

## 10. RF POINTS 2.0 AND PROGRESSION

Implement all requirements in Master Plan Sections 11–14.

Build a coherent progression ecosystem consisting of:

- Unified chart difficulty.
- Play RP.
- Total RP.
- Forge XP.
- Player Level.
- Achievements.
- Weekly Challenges.
- Personal Rhythm Goals.
- Song Mastery.
- Cosmetic Collections.

RP measures skill.

XP measures participation and progression.

Aurora Shards are a seasonal crafting resource.

Winter XP measures seasonal progression.

Do not mix their responsibilities.

### RP development requirements

Evaluate candidate formulas using representative chart fixtures and simulated player performance.

Verify:

- Difficulty monotonicity where appropriate.
- Accuracy sensitivity.
- Combo and miss behavior.
- Timing precision.
- Short-chart behavior.
- Playback-rate policies.
- Modifier eligibility.
- Near-duplicate chart handling.
- Best-play weighting.
- Live versus final RP consistency.

Do not choose coefficients arbitrarily and declare the system balanced.

Document the final formula and calibration evidence.

Preserve historical records and version metadata.

Do not fabricate missing legacy gameplay statistics.

Integrate all progression systems with RF-USP and the transaction ledger.

---

## 11. GAMEPLAY AND PRACTICE EVOLUTION

Implement all requirements in Master Plan Sections 15–22.

Required systems:

- Gameplay Feel 2.0.
- Judgement Preservation.
- Mirror.
- Hidden.
- Sudden.
- Smart Practice 2.0.
- Weakest Section Practice.
- Adaptive Speed.
- Practice Goals.
- Practice Pattern Trainer.
- PB Rival.
- Setlist Mode.
- Performance Highlights.

Reuse the existing rhythm gameplay engine wherever appropriate.

Avoid maintaining multiple inconsistent scoring or timing implementations.

All new gameplay modes must correctly define their ranking eligibility, replay behavior, audio lifecycle, input lifecycle, progression effects, and session ownership.

Visual enhancements must never compromise rhythm precision.

A beautiful effect that causes missed inputs is a regression.

---

## 12. UI/UX AND MOBILE EXPERIENCE

Implement all requirements in Master Plan Sections 23–28.

Deliver a cohesive application experience, not disconnected feature pages.

Required improvements:

- Application Structure 2.0.
- Visual Design 2.0.
- Song Select 2.0.
- Result Screen 2.0.
- Profile and Account Center.
- Save Manager.
- Background Task Manager.
- Responsive desktop, tablet, portrait, and landscape layouts.
- Accessibility.
- Performance settings.

Preserve the visual identity of Rhythm Forge while significantly improving polish.

Design real, usable interfaces with complete states:

- Loading.
- Empty.
- Error.
- Success.
- Disabled.
- Offline.
- Compatibility.
- Recovery.

Do not use placeholder buttons, mock statistics, fake progress bars, or non-functional controls.

Verify interfaces through browser testing and visual inspection when available.

Do not rely exclusively on static source review for visual quality.

---

## 13. WINTER FORGE FESTIVAL — PREMIUM SEASONAL EXPERIENCE

Implement every applicable requirement in Master Plan Sections 29–42.

This is the signature content of v0.4.0.

The event must feel like a complete seasonal adventure, not an ordinary menu recolored for Christmas.

### Required content

- The Lost Aurora storyline.
- First-launch seasonal introduction.
- Event Spotlight.
- Interactive Event Hub.
- Snowfall Expedition.
- Frozen Village.
- Clockwork Workshop.
- Crystal Cavern.
- Aurora Summit.
- Frost Warden boss battle.
- Aurora Resonance.
- Winter Journey with all 30 reward milestones.
- Gift Forge.
- Aurora Shards.
- Winter XP.
- Hidden Snowflakes.
- Aurora Symphony final concert.
- Winter Postcard.
- Seasonal Passport.
- Seasonal cosmetic collection.
- Christmas Theme.
- Christmas Soundtrack.
- Winter Music Player.
- Reusable Seasonal Event Framework.

### Visual quality

Create a distinctive, polished winter identity using:

- Ice blue.
- Aurora violet.
- Snow white.
- Warm gold.
- Crystal effects.
- Festive lights.
- Atmospheric winter environments.
- Carefully designed motion.
- Clear visual hierarchy.
- Premium seasonal presentation.

The event must be immediately recognizable as WINTER FORGE 2026.

Do not settle for a few snow particles and a background color change.

### Campaign quality

Implement a genuinely playable four-chapter campaign.

Provide meaningful progression, completed objectives, branching routes where appropriate, multiple difficulties, environmental restoration, and replayable challenges.

New players must have a viable route to completing the story.

Do not require Expert-level skill for the main ending.

### Frost Warden

Integrate the boss into the actual rhythm gameplay system.

Use the existing seven judgement categories.

Implement all three phases with coherent musical progression and separate boss health mechanics.

Do not modify timing windows or generate random gameplay obstacles merely for visual spectacle.

### Winter Journey and Gift Forge

Implement actual rewards and cosmetic unlocks.

All 30 milestones must have defined, meaningful content.

Crafting must use validated resource transactions.

Prevent duplicate rewards across imports, branches, and game versions.

### Audio requirements

Use real recorded Christmas music with verified redistribution rights.

Do not substitute AI-generated Christmas music or procedurally synthesized Christmas melodies.

Verify the license of the actual recording, not merely the underlying composition.

Maintain asset attribution and license documentation.

Do not obtain or redistribute unlicensed commercial recordings.

If an intended recording is unavailable or incompatible with the license requirements, find a suitable licensed alternative.

If no suitable asset can be legally obtained, identify the genuine blocker rather than pretending the requirement has been fulfilled.

### Seasonal availability

WINTER FORGE 2026 is version-based.

Do not lock it behind the real-world date.

The event remains playable in its historical v0.4.x releases.

Future weekly updates may expand the event without resetting existing progress.

Do not postpone required v0.4.0 content to later weekly releases merely to reduce the initial workload.

---

## 14. RF GENERATOR EVOLUTION

Implement Master Plan Sections 43–45.

### V1

Preserve deterministic behavior and compatibility.

Avoid unintended behavior changes caused by shared pattern or analysis modules.

### V2 — Pattern Engine 2.1

Investigate pattern eligibility and spacing restrictions.

Implement meaningful advanced pattern families.

Improve musical context, transitions, chord handling, hold interactions, recovery, and pattern diversity.

Measure actual generated chart behavior.

Do not claim improvement solely from increased pattern-library size.

Keep V2 as Default.

### V3 — Experimental Development

Start from the latest verified implementation.

Preserve the Experimental designation and required disclaimer.

Continue development through evidence-driven improvements.

Investigate Galaxy Collapse, Mutilator, independent human annotations, performance MIDI, and other relevant fixtures.

Distinguish detector agreement from actual musical ground truth.

Do not blindly increase note density.

Do not blindly reproduce V2 charts.

Do not overfit a small set of songs.

Do not introduce unverified experimental changes into the release baseline.

The separate Ultimate V3 Development Mission may be used for deeper generator research.

Do not allow open-ended V3 experimentation to consume the entire development mission.

Only integrate verified improvements.

V3 stability is not a mandatory acceptance gate for v0.4.0.

---

## 15. BACKGROUND CHART GENERATION 1.0

Implement Master Plan Sections 46–48.

Build a real Generation Manager and Task Manager.

Users must be able to initiate generation and safely use other features while generation is in progress.

Implement:

- Job ownership.
- Job snapshots.
- Queuing.
- Progress reporting.
- Cancellation.
- Completion handling.
- Failure handling.
- Retry.
- Project revision checks.
- Account isolation.
- Resource management.
- Worker lifecycle management.
- Safe completion notifications.

Generation completion must never overwrite the active gameplay chart, restart audio, modify combo, alter HP, or forcibly navigate away from the current activity.

Do not display disruptive completion overlays during gameplay.

Prioritize gameplay performance over background throughput.

Where safe concurrent execution is unavailable, defer background work rather than causing unacceptable frame or input latency.

Cover V1, V2, and V3 behavior appropriately.

Ensure standalone fallbacks are safe.

---

## 16. FULL BUG AUDIT AND OPTIMIZATION

Complete Master Plan Sections 49–55.

Audit all listed bug candidates.

Distinguish confirmed bugs from suspected bugs.

Reproduce issues where practical.

For confirmed bugs:

1. Identify the underlying cause.
2. Implement the smallest maintainable correct fix.
3. Add regression coverage.
4. Verify related functionality.
5. Document the result.

Investigate:

- Timing and audio synchronization.
- Pause/resume.
- Hold notes.
- Multi-touch.
- Pointer cancellation.
- Replay and Ghost.
- Editor behavior.
- Ranking eligibility.
- RP consistency.
- Progression duplication.
- Storage integrity.
- Cross-account leakage.
- Asynchronous races.
- Audio overlap.
- Worker cancellation.
- Memory leaks.
- Mobile layout.
- Fullscreen behavior.
- Resource cleanup.

Measure performance using appropriate evidence.

Do not use average FPS alone to establish gameplay quality.

Consider frame pacing, long tasks, memory peaks, input responsiveness, and audio continuity.

Preserve existing verified optimizations.

---

## 17. IMPLEMENTATION WORKSTREAM ORDER

Follow dependency-aware implementation.

Default order:

01. Baseline audit and preservation.

02. Critical gameplay bug fixes.

03. Gameplay session ownership and async state isolation.

04. RF Local Account.

05. RF-USP, binary container, save integrity, encryption, migration, merge, and recovery.

06. Unified difficulty and RF Points 2.0.

07. XP, Level, Achievements, and progression.

08. Gameplay Feel and Modifiers.

09. Smart Practice and Pattern Trainer.

10. PB Rival, Setlist, and Mastery.

11. Background Generation Manager.

12. UI/UX, Profile, Song Select, and Results.

13. Mobile Experience.

14. Seasonal Event Framework.

15. Winter Forge campaign and Frost Warden.

16. Winter Journey, Gift Forge, and cosmetics.

17. Christmas Theme, artwork, and soundtrack.

18. V2 Pattern Engine 2.1.

19. Verified V3 Experimental improvements.

20. Full bug audit, security review, and optimization.

21. Integration testing and final builds.

22. Release qualification.

Adjust the execution order when technically necessary.

Do not reduce scope.

These are implementation workstreams, not mandatory stopping points.

Continue automatically after completing each workstream.

---

## 18. TESTING AND VERIFICATION DIRECTIVE

Implement and execute the complete testing requirements in Master Plan Sections 56–58.

Use a combination of:

- Unit tests.
- Integration tests.
- Regression tests.
- Property-based tests where useful.
- Deterministic fixtures.
- Browser automation.
- End-to-end tests.
- Security tests.
- Performance tests.
- Visual inspection.
- Build verification.

### During development

Run targeted tests relevant to the current changes.

Do not repeatedly execute expensive unrelated benchmarks after minor changes.

Investigate failing tests rather than ignoring them.

### During integration

Run appropriate subsystem suites and cross-system tests.

Verify interactions between account ownership, generation, gameplay, progression, event rewards, and persistence.

### Before release qualification

Run the complete relevant regression suite.

Build the actual final production and standalone artifacts.

Test the final artifacts, not merely the development environment.

### Test integrity

Never:

- Fabricate test results.
- Disable meaningful tests to obtain a passing result.
- Replace failed assertions with weaker assertions without technical justification.
- Mark unexecuted tests as passed.
- Invent performance measurements.
- Claim device compatibility that has not been tested.
- Claim complete verification from static analysis alone.

Distinguish actual device tests from emulated viewport tests.

Report unavailable browser environments as verification limitations.

If required verification cannot be performed, do not falsely mark the corresponding release gate as passed.

---

## 19. MANDATORY CRITICAL REGRESSION SCENARIOS

At minimum, verify the following integrated scenarios:

1. Existing v0.3.0 user migrates without losing songs or historical results.

2. A new player creates an account, generates a chart, plays, receives RP and XP, and exports a save.

3. A player generates Song A while playing Song B.

4. A generation job completes during gameplay, pause, countdown, or boss battle.

5. A generation job is cancelled immediately before completion.

6. A destination project is deleted or modified during generation.

7. An account is switched while a background job is running.

8. A player pauses repeatedly without unjustified misses.

9. A player pauses while holding a long note and resumes safely.

10. A player rotates a mobile device without corrupting gameplay state.

11. A player completes the entire Winter Forge campaign.

12. A player earns and crafts seasonal rewards.

13. A player imports the same save repeatedly without duplicating progress.

14. Two independently modified save branches merge correctly.

15. A compatible future save survives an old-version round-trip.

16. A corrupted save fails safely without modifying the active account.

17. An encrypted save imports with the correct password and rejects invalid authentication.

18. A malicious or oversized save cannot trigger unsafe execution or uncontrolled resource usage.

19. A modified aggregate RP, XP, or Level value is not trusted blindly.

20. The final Standalone HTML starts and runs core features offline.

Add more scenarios when implementation changes reveal additional risks.

---

## 20. QUOTA AND CONTEXT EFFICIENCY

This mission is intended to be executed primarily with GPT-6.2 Sol with Extra High reasoning at Standard speed.

Use available context and computational resources efficiently.

Do not waste quota on:

- Repeated repository-wide scans without a reason.
- Rewriting the complete Master Plan into progress messages.
- Excessive planning after implementation has already begun.
- Repeatedly reopening unchanged large files.
- Unnecessary architectural rewrites.
- Unrelated benchmark runs.
- Indefinite optimization of already acceptable minor details.
- Generating long user-facing reports after every workstream.

Prefer focused repository inspection, targeted code changes, meaningful tests, and concise persistent development records.

However:

Do not reduce correctness, security, coverage, or release quality merely to conserve quota.

Do not skip required testing.

Do not simplify the product scope without authorization.

Resource efficiency means avoiding redundant work, not delivering incomplete features.

---

## 21. PERSISTENT CHECKPOINT AND HANDOFF SYSTEM

Create and maintain:

`docs/development/V040_HANDOFF.md`

The handoff must remain useful across context compaction, quota resets, interrupted sessions, and model changes.

Record:

- Current implementation state.
- Completed workstreams.
- Verified requirements.
- In-progress requirements.
- Remaining requirements.
- Important architectural decisions.
- Modified files.
- Database and protocol changes.
- Tests added.
- Latest actual test results.
- Known bugs.
- Current blockers.
- Failed approaches.
- Next actionable task.
- Commands required to resume development.

Update checkpoints after substantial verified changes and before risky operations.

Do not rely solely on conversation history.

If a session ends or resources are exhausted, the next session must be able to continue without repeating the entire development process.

Keep checkpoints accurate and concise.

Do not claim work was completed merely because it appears in a handoff document.

---

## 22. SOL-FIRST, ASTRA-ONLY-IF-BLOCKED POLICY

The primary implementation model is GPT-6.2 Sol with Extra High reasoning at Standard speed.

Astra is not the default development model.

Do not assume that a difficult task automatically requires Astra.

Attempt to resolve difficult issues through:

- Focused investigation.
- Minimal reproductions.
- Relevant source inspection.
- Test-driven debugging.
- Alternative technical approaches.
- Evidence-based reasoning.

Escalate to Astra only when Sol genuinely cannot resolve a blocker after reasonable attempts. If that condition is met, create:

`docs/development/V040_ASTRA_ESCALATION.md`

Include:

- Exact problem statement.
- Reproduction steps.
- Relevant source files.
- Expected behavior.
- Observed behavior.
- Failing tests.
- Error logs.
- Attempted solutions.
- Reasons those attempts failed.
- Current architecture.
- Relevant checkpoint.
- Constraints that must be preserved.
- A narrow mission for the escalation model.

Do not claim you have changed models unless that capability is explicitly available and verified.

The developer controls model selection.

Continue unrelated, non-blocked workstreams when possible.

Do not stop the entire mission because one isolated subsystem requires escalation.

After the blocker is resolved, resume normal implementation from the saved checkpoint.

---

## 23. BUILD AND DISTRIBUTION REQUIREMENTS

Preserve both distribution targets:

- Production Web Build.
- Single-file Standalone HTML.

Ensure the standalone artifact contains all necessary resources for supported offline functionality, including:

- Application code.
- CSS.
- Fonts.
- Icons.
- Generators.
- Worker implementations or safe fallbacks.
- Account and save systems.
- Gameplay.
- Seasonal campaign.
- Event artwork.
- Event charts.
- Licensed Christmas recordings.
- Cosmetic assets.
- Required license information.

Do not require an external CDN for core gameplay or historical event content.

Do not package development backups, unnecessary test corpora, repository metadata, or unused media into release artifacts.

Verify final build size and resource behavior.

Preserve the established GitHub Releases distribution process.

Historical releases must remain independently usable to the extent supported by their packaged functionality and browser compatibility.

---

## 24. DOCUMENTATION REQUIREMENTS

Update the relevant project documentation.

Required documentation includes:

- README.
- Changelog.
- Draft v0.4.0 release notes.
- RF-USP 1.0 specification.
- Binary container specification.
- Save Integrity documentation.
- Account management guide.
- Import/export guide.
- Encryption and password limitations.
- Migration guide.
- Smart Save Merge behavior.
- Backup and recovery guide.
- RP 2.0 methodology.
- Winter Forge event guide.
- Asset credits and licenses.
- Known limitations.
- Development handoff.
- Requirement traceability.

Explain the actual implementation rather than describing features that only exist in the Master Plan.

Do not expose secret Easter Egg locations unnecessarily in public-facing release notes.

Document internal implementations separately from player-facing guides.

---

## 25. RELEASE QUALIFICATION

Evaluate every release gate in Master Plan Section 61.

The following are hard blockers for production release:

- Known player data loss.
- Destructive or unreliable migration.
- Cross-account data leakage.
- Serious save corruption.
- Unsafe import behavior.
- Critical gameplay timing regressions.
- Reproducible unjustified misses caused by pause/resume.
- Background generation corrupting gameplay sessions.
- Duplicate rewards or progression caused by normal imports.
- Broken core account operations.
- Missing required seasonal content.
- Unlicensed redistributed assets.
- Broken production or standalone builds.
- Unresolved P0 bugs.
- Required functionality represented only by placeholders or mock data.

V3 may remain Experimental as explicitly required.

Do not interpret that designation as permission to introduce unrelated serious regressions.

Do not declare the release qualified if hard blockers remain.

Development starts on November 25, 2026.

The target release date is November 29, 2026, subject to successful quality assurance.

This is a target, not authorization to sacrifice product quality.

If necessary, preserve the current verified state and explicitly report why release qualification remains incomplete.

---

## 26. NO UNAUTHORIZED RELEASE

Prepare the complete release candidate.

Generate the appropriate production and standalone artifacts.

Prepare release notes and version metadata.

However, unless explicitly authorized by the developer:

- Do not publish a GitHub Release.
- Do not deploy to production.
- Do not push changes to remote repositories.
- Do not create or publish a release tag.
- Do not force-push.
- Do not overwrite existing historical release assets.

Local development, builds, testing, documentation, and appropriate reversible repository operations are permitted within the authorized environment.

Do not treat a successful build as authorization to publish.

---

## 27. COMPLETION CONDITIONS

Continue working until one of the following conditions is reached.

### Condition A — Mission Complete

All applicable Master Plan requirements have been implemented.

All mandatory release gates have been satisfied.

Required tests and builds have been executed successfully.

The release candidate is ready for developer review.

### Condition B — Genuine Blocker

A necessary requirement cannot be completed because of an unresolved technical blocker, unavailable essential asset, missing authorization, unavailable required environment, exhausted resources, or another genuine limitation.

In this case:

- Preserve working code.
- Preserve verified checkpoints.
- Record the exact blocker.
- Identify remaining requirements.
- Complete independent work where possible.
- Leave an actionable handoff.
- Do not falsely declare mission completion.

Ordinary task complexity is not a sufficient reason to stop.

Completion of a single workstream is not mission completion.

A context transition is not mission completion.

A working prototype is not mission completion.

A successful build alone is not mission completion.

---

## 28. FINAL DELIVERY REPORT

Do not produce excessive milestone reports during execution.

At the end of the mission or when genuinely blocked, provide a concise but evidence-based final report containing:

### A. Mission status

- COMPLETE
- INCOMPLETE — BLOCKED
- INCOMPLETE — RESOURCE LIMIT

### B. Requirement coverage

- Verified requirements.
- Implemented but not fully verified requirements.
- Incomplete requirements.
- Blocked requirements.

### C. Major implemented systems

Summarize actual delivered functionality.

### D. Critical bug fixes

Include verified root causes and regression coverage.

### E. Test evidence

Include actual commands, pass/fail results, and verification limitations.

### F. Generator status

Report V1 preservation, V2 improvements, and verified V3 changes.

### G. Security and persistence

Report RF-USP, merge, integrity, encryption, migration, and recovery verification.

### H. Build artifacts

Provide actual generated artifact paths and sizes.

### I. Release readiness

State whether every mandatory release gate passed.

### J. Remaining work

If anything remains incomplete, provide exact next actions and relevant handoff paths.

Do not conceal incomplete work behind optimistic language.

Do not invent test results or completion percentages.

---

# FINAL EXECUTION DIRECTIVE

This is the largest update in Rhythm Forge's development history.

You are responsible for delivering the complete product, not merely generating code that superficially resembles the specification.

Prioritize:

1. Correctness.
2. Player data integrity.
3. Gameplay precision.
4. Reliability.
5. Complete functionality.
6. Maintainability.
7. Performance.
8. Visual polish.
9. Resource efficiency.

Every feature must work.

Every important subsystem must integrate correctly.

Every critical bug must be investigated.

Every completion claim must be supported by evidence.

Do not arbitrarily reduce scope.

Do not stop prematurely.

Do not substitute placeholders for finished functionality.

Do not sacrifice player progress.

Do not publish without authorization.

Read the complete Master Plan Revision 2, inspect the current repository, establish the baseline, create the persistent requirement tracker, and begin implementation immediately.

Proceed autonomously through all workstreams until the mission is complete or a genuine blocker prevents further progress.

**RHYTHM FORGE v0.4.0 — WINTER FORGE 2026**

**THE LOST AURORA**

**YOUR ACCOUNT. YOUR PROGRESS. YOUR VERSION. YOUR CHOICE.**

**MAKE EVERY BEAT COUNT.**

**BEGIN IMPLEMENTATION.**