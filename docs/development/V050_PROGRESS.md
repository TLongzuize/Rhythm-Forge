# Forge Universe development checkpoint

## Baseline and architecture

- Source checkpoint is `5ddfdbb6984bee3a7522446fb0d236b8d32bd84f` on `codex/rf-generator-v3`, matching the local tracking ref for `origin/main`. The v0.4.0 release source entered in `8aa1f2c`. This checkout contains no local v0.4.0 tag. The older Desktop ZIP is a different build from the Web/Full/Lite baseline in the repository.
- Tracked files were clean and the existing untracked `research/` and `work/` were retained. A verified Git bundle and baseline command logs are in the ignored `artifacts/v0.5.0/qa/` directory.
- Baseline passed 250 Node tests and syntax checks. The inventory is 23 active Winter recordings and 88 active charts. The chartbook also contains 52 historical charts. Legacy identity and data must remain readable.
- Accounts, saves, replays and campaign awards run through RF-USP and its IndexedDB stores. Imported song IDs are per account. The same Winter stage, chart and reward IDs are used across gameplay, RF-USP and progression. Full embeds media and charts while Lite omits both, with a versioned Web service worker providing explicit offline preparation.
- Plan adopted for v0.5.0. Use a bounded uncompressed binary archive and a separate IndexedDB catalog/archives transaction. Activate installed content through the registry. Keep Winter's existing game rules behind the official adapter. Keep community content data-only and its revision-specific results isolated from ranked progression.

## Core engine

The format parser, chart checks, digest verification and transactional registry are implemented. Browser lifecycle, actual audio playback, save round-trips, integration and release gates are evaluated independently below as evidence becomes available.

## Winter migration, manager and SDK

- Winter's bundled provider retains campaign rules and IDs, including the Crystal Cavern branches, three Frost Warden rounds, cosmetics and historical records. NEON CIRCUIT remains available in every edition.
- The manager has real archive review, install, update, rollback, repair, validation, export, uninstall and storage management. Pack songs flow into Song Select, Practice Studio and Setlists. Imported themes offer a per-account accent. Classic is the fresh-account default. Existing explicit theme preferences still load.
- RF-USP stays at version 1. A versioned optional pack-reference module and revision-scoped chart IDs support missing content without overwriting account records or manipulating package storage.
- The CLI builds, validates, inspects and migrates charts. First Signal is a synthesized, editable package. Local release packaging includes Web, Full, Lite, SDK, First Signal and docs. The Winter pack stays bundled because it uses the official campaign adapter and the existing multi-license distribution.

## Verification

- The full Node suite passed 258/258. The local ZIP and all editions built successfully.
- Chromium passed the pack lifecycle on the Web, Full and Lite. The ten requested viewport sizes were checked in Classic and Winter with screenshots. The first browser pass found a file input refresh race, which was corrected and retested.
- The first Chromium fault-injection run preserved the old pack through an interrupted commit. It returned a general storage error, which failed the expected interruption-status assertion. A distinct interruption result is implemented for the follow-up run.
- On Chromium, the legacy harness passed v0.3.0 migration, account isolation, encrypted Full → Lite → Full → Web transfer, repeat merge, Time Machine and explicit Web offline mode. The offline pause/re-grab regression passed on Chromium, Firefox and WebKit. The first edition run timed out checking the Winter intro because Classic is now the default. The repeat explicitly opts into Winter.
- Packaging remains local. The qualification report records exact run results, open manual device checks and the release decision.

## WebKit storage follow-up

The WebKit fixture could read an uploaded file and validate its checksum, but IndexedDB rejected Blob writes on the tested host with an UnknownError. Direct probes reproduced this with File, sliced Blob and memory-backed Blob values. ArrayBuffer succeeded. The registry now falls back to atomically stored 4 MiB byte chunks and resolves asset ranges without reading the rest of the archive. The previous Blob transaction aborts before the fallback starts.

The final WebKit Lite follow-up also validates the stored chunk bytes without fetching a Blob URL while checking integrity. It passed install, update, rollback, repair, reload, export and real sample playback. The multi-chunk fixture separately exercised cross-chunk audio reads and chart restoration.

## Local handoff

Browser lifecycle passed all nine engine/edition combinations. Chromium verified encrypted community replay round-trip, Quick Practice, setlists and skips for unavailable content. The baseline versus candidate benchmark and the final known limits are in [the qualification report](V050_QUALIFICATION.md). Physical-device QA, human Frost Warden and route tuning, and additional browser/screen combinations remain open. The Web, Full and Lite files, ZIP, SDK and sample are packaged for local review.

## Independent audit hardening

- The independently reviewed ZIP was preserved under the ignored QA directory under its original digest. Its source gaps were confirmed in Setlist execution, pack validation, RF-USP version reporting, MP3 structure checks, and automatic release workflow triggers.
- Setlist now offers actual song difficulties and matches the selection exactly at playback, with a visible reason when queued content becomes unavailable. Quick Setlist chooses an available difficulty when it constructs the queue.
- Validate and Export compare freshly parsed archive metadata with the live catalog. Rollback scans the retained copy before changing the active version. The browser and SDK use the same WAV, MP3 and artwork structure checks.
- RF-USP keeps its version and records. Import preview and Save Manager relate saved chart IDs and difficulty to the active inventory, separating missing or disabled packs from compatible updates and archived revisions.
- Local verification builds and hashes all edition artifacts, and browser QA uses an extraction from the built ZIP. CI verifies the same artifact flow. Production workflows are manually dispatched with the approved ZIP digest and run downstream of verification.
