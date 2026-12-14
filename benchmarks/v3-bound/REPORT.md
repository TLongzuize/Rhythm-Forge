# RF Generator V3 · strike-2

**NO-GO for Stable.** This is an offline candidate for the v0.6.0 roadmap. V2 remains the default. V3 retains the `rf-v3` identity and Experimental badge. The build metadata is still 0.5.0. Do not mistake this build for the released tag.

## Scope and provenance

- Source branch `codex/v060-generator-v3` in Rhythm-Forge, based on `1896537a1a63a50dcc47a70aebeee40d07ebe2ae`. The measurement baseline is [accent-1](../v3-accents/REPORT.md) at `d58c983129c5978ad60c3c3fc69e11fc08df8828`. This work continues the existing branch, including 81ec015.
- The owner reported missing, early and late notes on MacBook. Prior votes apply to earlier comparisons. No votes were collected for this candidate. The accepted [protocol](../v3-lock/PROTOCOL.md) covers both attempts. No private music, models or device telemetry are required at runtime.
- `04030c9` froze the first timing study. `c860510` introduced full replacement. `88e3b22` froze another five recordings after a failed test. `e7b6d1b3f85d0e37dbc59401037ccc28c485c6da` locked the bounded engine. `280a31cd176d746287a55b7ce05027bf12ab0718` fixed local storage recovery. The clean release build was made from `8e914fe1e64a2310254751e3c5cea71734e12c87`. Subsequent evidence and documentation are outside the release files.

## Design and alternatives

Analysis produces an event timeline, spectral transients, quieter pulse cues, sustained lines and silence ranges. V3 composes and ranks playable phrases, then recovers accents. In [engine.js](../../src/v3/engine.js) the winning layout now passes through [strike.js](../../src/v3/strike.js) before extra density detail. This separates the choice of notes and fingers from fine timing. No audio decoder offsets, song identifiers or reference labels enter the timing rule.

- Only balanced and technical Hard and Expert qualify, at the default confidence and density at least 1.00. The nearest prefiltered spectral attack has to be 9–42 ms from a gesture. Moving by a single analysis hop or less adds little information. Strong waveform edges, a nearby pulse that would be abandoned, bends, quiet spans, rests of 600 ms or more and endpoints veto the move.
- Keep the gesture intact. Never move a hold or a chord containing one. Check the real preceding and following key in each lane, including a long hold whose start may be far behind. Require at least 80 ms after release, more than 200 ms to the same finger and at least 80/65 ms between Hard/Expert gestures. Check the proposed timestamp against a closed one-second burst limit of 18 keys and a maximum increase of one. The stored geometry separately counts half-open windows. Report old and new times through the existing lineage path.
- The first attempt used the entire measured displacement. It gained 204 strict flux matches on the two development recordings, but failed the one-point F1 veto against the second reference on Up on a Housetop Expert (−1.2821 points) and The Ice Giants Expert (−1.1111). That version remains reproducible as `strike-1`. Its [raw results](../v3-lock/overview.csv) are retained. Its release archive is superseded.
- A separate draft inserted more gestures in repeated gaps. In Galaxy Hard it added four in the review window for just one net recovery at 25 ms on each estimate. Another alternative ignored proposed moves larger than two hops. On a projection of the two development songs this lost nearly all the wider-window gain. A midpoint compromise also attenuated the small, better-supported moves. The selected rule caps travel at 12 ms, just under half the primary matching tolerance. That preserves small corrections while limiting movement toward a later peak on slow attacks. Spacing is checked on the final timestamp. The projected alternatives informed selection only. All numbers below use actual regenerated charts.
- Keep explicit calls to `accent-1`, `strike-1` and older revisions available. Never retime an existing save or replay. New V3 charts use `strike-2`. The worker and standalone build both load the extra module. Neither V1 nor V2 generation was changed.

## Evaluation

Use balanced, 1.00×, confidence 0.1, seed 1337, 22,050 Hz mono via FFmpeg 7.1.5. A chord counts once for timing and by key for workload. For each 24 s window including the tail, independently maximize one-to-one matches then minimize absolute error at 10 ms and 25 ms. Median and p95 include only matched pairs at 25 ms. Count unmatched heads and unmatched reference events separately. Matches cannot cross a window edge. Reported totals pool events over Hard and Expert. These observations are correlated within each recording.

Flux is a spectral reference with assumptions similar to the engine. The other reference uses agreement between two offline onset networks. Neither can infer which instrument a person wants to follow. Their target counts differ. A matched target is evidence of timing agreement, not an instruction to play every peak. For labeled synthetic scores, required accents take precedence over optional ornamentation.

All 25 recordings passed the fixed per-recording timing and workload checks. The first 14 use the same hashed V2 control as the previous work. The first six timing reserves were generated fresh for strike-1 and reused for strike-2. The five new recordings generated V2 fresh. Reuse requires identical source, decoded PCM and settings. Both V3 variants were generated again. All 20 earlier accent-1 note hashes matched. Tracing did not change the candidate. In all 100 candidate charts the ordered fingers, chord membership, hold times, releases and number of keys were preserved against accent-1. Easy and Normal remained identical. No recorded peak rose. The highest was 18.

| Pooled upper levels | Reference count | V2 ≤10 / ≤25 ms | accent-1 | strike-2 | F1 at 25 ms, old → new |
|---|---:|---:|---:|---:|---:|
| All 25, flux | 38,410 | 5,135 / 14,458 | 22,453 / 26,735 | 23,647 / 27,092 | 69.76 → 70.70% |
| All 25, networks | 27,692 | 5,554 / 13,064 | 20,601 / 24,541 | 21,337 / 24,738 | 74.45 → 75.05% |
| New five, flux | 7,018 | 552 / 2,009 | 3,374 / 4,120 | 3,524 / 4,154 | 65.14 → 65.68% |
| New five, networks | 4,250 | 926 / 1,625 | 2,729 / 3,649 | 2,856 / 3,679 | 73.86 → 74.47% |

**What changed.** Of 38,234 distinct upper-level gestures, 3,155 shifted. At 25 ms flux gained 379 reference events and lost 22. Networks gained 217 and lost 20. Unmatched candidate heads total 11,142 against flux and 13,496 against the networks. Early/late matched heads beyond 10 ms fell from 2,272/2,010 to 1,796/1,649 against flux and from 3,398/542 to 2,981/420 against the networks. Strict matches are recomputed separately, so counts need not be exact complements.

**Rhythmic continuity.** As an additional diagnostic, compare consecutive reference intervals under 600 ms when the same two consecutive gestures map to the same two events before and after. For flux, 1,632 intervals got closer and 463 got worse among 16,138 comparable pairs. For networks, 1,361 got closer and 476 got worse among 15,908. This excludes unmatched or reassigned gestures. Across the 100 upper-level chart/reference combinations, p95 absolute timing error increased in seven and p95 interval error increased in three.

**Adverse examples.** Little Town accounts for 121 of the 150 additional strict flux matches on the last five. Jingle Calm and Silent Night did not change. The Machine Thinks lost two standard flux matches on Hard and one on Expert, plus one network match on Hard. Malvado lost one flux match on each upper level. The MIDI validation Expert F1 also dropped from 0.6763 to 0.6731. These results meet the fixed limits but do not demonstrate a universal advantage.

## Owner recordings

Whole-song flux, Hard and Expert. The two time errors are median and p95 in milliseconds for strike-2. See [intervals](intervals.csv) for paired timing tails and signed errors, including the second clock.

| Recording | Level | V2 ≤25 | accent-1 ≤10 / ≤25 | strike-2 ≤10 / ≤25 | Median / p95 | Missed / other |
|---|---|---:|---:|---:|---:|---:|
| Galaxy Collapse | Hard | 711 | 1,693 / 1,823 | 1,752 / 1,831 | 2.73 / 9.47 | 143 / 914 |
| Galaxy Collapse | Expert | 723 | 1,704 / 1,852 | 1,763 / 1,859 | 2.80 / 10.04 | 115 / 1,200 |
| Volatile Reaction | Hard | 247 | 477 / 535 | 491 / 549 | 3.71 / 17.29 | 177 / 205 |
| Volatile Reaction | Expert | 248 | 485 / 549 | 498 / 560 | 3.71 / 17.71 | 166 / 316 |

- **Galaxy 3:20–3:40.** Hard adjusts 200.477→200.489 s, 216.288→216.276, 217.160→217.171 and 217.291→217.300. Expert also moves 217.915→217.903. Flux at 10 ms goes 159→160 and 160→161. At 25 ms the charts still hit 161 and 162 of 170, leaving 9 and 8 misses, with 17 and 24 other heads. Median/p95 are 3.02/6.80 and 2.98/6.80. Networks stay at 144 and 145 of 149, improving from 128 to 130 strict matches on each. Player-reported omissions in this section remain open.
- **Volatile 0:20–0:44.** For a whole-file import, flux matches at 25 ms rise 58→60 and 59→60 of 78. With 107 and 124 heads, 47 and 64 remain outside the reference. Median/p95 are 3.85/15.90 and 3.76/15.59. An isolated 24 s cut produces a different chart. Its Hard/Expert matches stay at 62/65 with strict scores rising 55→57 and 58→59. Do not credit the cut's stronger score to the whole-file path.
- Adding 44, 88, 132 or 553 leading silent samples and subtracting only that known shift leaves the review-window 25 ms counts equal or higher than accent-1. The minimum F1 against each version's own unpadded chart is still just 0.7300 Hard and 0.6838 Expert on Volatile, versus 0.9341 and 0.9358 on Galaxy. Different decoders can still alter note selection. Equivalent seeds on identical samples cannot test this.

## Which omissions deserve attention?

The same musical event can be paired to different heads by the two independent references. [This additional analysis](gaps.csv) uses the [post-freeze rule](../v3-lock/PROTOCOL.md). It pairs the two references within two spectral hops (16 ms) first, keeping all attacks in the single-reference matchers. A joint hit requires the same gesture on both clocks. A dispute means an attack has a nearby gesture within 25 ms of at least one clock but fails that identity test. If neither clock has a nearby gesture, classify the closest head as early or late within 60 ms of their midpoint, or as a wider gap. The midpoint is a review location. It is never a timing correction fed back to the engine.

| Hard + Expert, 23,698 paired targets | Joint hits | Disputed | Early | Late | Wider gap | Interior pulse gaps | Persistent across both levels |
|---|---:|---:|---:|---:|---:|---:|---:|
| V2 | 10,133 | 2,415 | 3,104 | 3,527 | 4,519 | 221 | 89 |
| accent-1 | 21,632 | 309 | 477 | 243 | 1,037 | 195 | 83 |
| strike-2 | 21,876 | 186 | 398 | 203 | 1,035 | 198 | 83 |

Interior pulse gaps are a subset of wider gaps with two nearly equally spaced neighboring joint hits. Better coverage of flanking attacks can also expose more of these gaps. Count persistent gaps once per recording, since the CSV repeats that number on both difficulties. A missing onset might be an intentional rest or an instrument the chart ignores. This diagnostic selects likely places to listen. It does not claim to know the intended accents.

- Galaxy 3:20–3:40 has 137 points of agreement. Hard covers 136, missing 3:36.776. Expert covers all 137. Both counts are unchanged from accent-1. The narrower target selection hides the other unpaired sounds. The player's earlier feedback about Expert remains credible.
- Full Volatile 0:20–0:44 has 55 points of agreement. Hard covers 48 and Expert 49, also unchanged. Both lack a nearby note at 20.062, 30.379, 37.378, 41.842 and 43.208 seconds. A note falls late near 22.853 on both. Hard has a further omission at 42.439. The standalone cut behaves differently.
- The offline **Mốc cần nghe lại** buttons in Hear.html jump to these two-second neighborhoods. Start with the unmodified music and switch to V3 inside the same loop. Check for a rest, a sustained note, a distinct drum or a different line before inferring that adding a key would help.

### Why automatic infill was rejected

The [five projections](../v3-lock/PROTOCOL.md) were scored on the same recordings after fixing their rules. The first three use the preceding or following performed interval as a potential subdivision. Two more compare octave-band attack changes a few steps away. All are optimistic projections before hand, lane or burst constraints. Net gain can include reassigned heads. The denominators below are proposed new gestures.

| Proposal | Added | Extra flux matches | Extra network matches | Common interior gaps recovered on both levels |
|---|---:|---:|---:|---:|
| Uniform midpoint | 5,648 | 547 | 260 | 39 |
| Nearby transient | 225 | 163 | 81 | 14 |
| Transient with envelope or pulse support | 11 | 11 | 3 | 0 |
| Similar attack on either side | 25 | 20 | 9 | 1 |
| Similar attacks on both sides | 9 | 9 | 4 | 1 |

The midpoint arm decreased network F1 by as much as 12.76 percentage points. None of the five arms achieved even half as many additional network matches as new gestures. Both timbre filters recovered just one of 83 common gaps and none on the two reported recordings. These results reject the proposed rules. They do not establish that a more selective musical interpretation cannot recover some attacks. [Original proposals](proposals.json), [scores](interpolation.csv), [repetition selections](timbre.json) and [repetition scores](timbre.csv) are retained. Future work should seek independent instrument or human annotations before trying to infer a player's preferred line from agreement of two transient detectors alone.

## Difficulty and independent controls

Galaxy Easy/Normal/Hard/Expert use 0/189/432/610 chord gestures and 68/70/71/72 holds. The upper levels have 833/883 overlapping four-single streams, 8/68 adjacent same-finger repeats, 1,656/1,456 hand changes on adjacent singles and 13/12 rests of at least 600 ms. More repetitions on Expert warrant player review. Only three four-gesture windows containing a three-key chord qualify as handstreams in all 100 candidate charts. This is weak coverage of that pattern. Chart legality cannot answer whether a phrase feels natural.

[Scored stems](roles.json) cover straight, shuffled, changing-meter accelerating and dense arrangements. Both V3 revisions matched 95/100 required entrances on Easy and 100/100 on each other level within 10 ms. Hard/Expert used 133/149 optional events. All 13 added drum events were played and none received an attack when absent. No shared required hit was lost and no silent slot received a strike. V2 played 66/66/67/72 required entrances at 25 ms. These scores predate the bounded change. A first scoring pass fed dense ornaments in instrument order, producing 20 false unmatched heads on each upper V3 level. We sorted the labels and reran every engine, verifying unchanged PCM hashes, heads, required events and matches. The matcher now rejects unordered inputs.

The older pulse, rush, quiet and Neon fixtures score 388/388 for V3 and 239/388 for V2. The separate historical Expert annotation gate is 153 matched, 169 detected, 166 annotated. See [recordings](recording-scores.csv) for all 184 scored rows from 23 recordings. The wider replay covers 29 local sources. These are regression checks after prior development exposure.

## Build and regression ledger

Node 22.24.0, Python 3.13.5, FFmpeg 7.1.5, Playwright Core 1.57.0 and a local PulseAudio null sink on shared Linux Cloud. A null sink permits clock and playback tests but cannot establish audible synchronization. No private audio has been placed in the review pages, source, builds or logs. The licensed excerpts in the review have local attribution.

| Check | Result | Evidence |
|---|---|---|
| Clean checkout, npm ci, typecheck, build, release:local | PASS | [Archive digests](build.json), three byte-identical packages of 132,783,786 bytes and 175 entries. 141 Web files, Full, Lite, SDK and First Signal. The project manifest and generated package names retain 0.5.0. |
| Package verifier, extracted SDK | PASS | Web tree and standalone hashes verified. First Signal validated via the extracted SDK, 68 notes. The local Lunar Forge package validated 15 songs and 60 charts. |
| Unit tests | FAIL then PASS | Initial 311/312 with a standalone tempo VM timeout. After harness fix 8fd865c, standalone 2/2 and full run 312/312 in 150.47 s, zero skipped. |
| Audio and chart stress | PASS | 96 four-level configurations repeated, up to ten minutes. Longest measured analysis 19,930 ms and composition 1,718 ms, process high-water mark 271,108 KiB. This is a process peak, not retained memory. |
| Account unavailable on Lite | FAIL before fix, PASS after | Rejected storage previously exposed the generator without an owner. Now there is an explicit retry. A pending open is shared and a rejected open can be replaced. Both scenarios recover with V2 default and V3 selectable. |
| Dashboard | Intermittent | The native K arrived outside the MARVELOUS window on several runs. The unmodified test passed on Chromium headless shell against the extracted Web build with HTTP ranges. All assertions and timeouts are intact. |
| Galaxy hits and replay | PASS on final run | Real browser key events from Playwright, No Fail at 1×, autoplay off. Four stored errors +14.73, +17.10, +23.83 and +12.34 ms. All were MARVELOUS. HUD and replay agreed at 839 and 2.12%. Other keys were deliberately left alone. An earlier run on the preceding build missed the ≤25 ms gate. |
| MacBook Pro and Redmi Note 14 4G | NOT RUN | Previous feedback concerns an older build. No current player or physical device result. |

**Timing and performance caveats.** Comparing the same full Galaxy recording in three alternating warm runs, the process median was 36.76 s (35.87–37.69) on accent-1 and 33.75 s (27.27–39.72) on strike-2. Note hashes were stable within each revision. Both reached a shared process high-water mark of 201,516 KiB. These ranges overlap. The runs do not establish a speedup or a per-revision allocation measurement.

During the initial unit failure the VM reported roughly 62% CPU steal over the measured interval. In a paired probe, the old VM path took 12,389 and 9,977 ms through tempo estimation and the new one 1,715 and 1,404 ms, returning the same 120 BPM and chart payload length. The harness now uses the native global of a new realm on Node 22. The 20-second deadline and test logic are unchanged. No game code depends on Node's VM.

**Browser diagnostics.** Dashboard transport from a successful in-page poll to an actual operating-system key event was sometimes over 100 ms. A prototype tried measuring the transport during lead-in. The round trip varied enough that anticipation still left a key 164 ms late. We rejected compensation, kept the original sender and recorded unsuccessful prototypes separately, including two setup errors in temporary test code. An unrestricted final pass alone would hide this issue. In Firefox Web one run timed out waiting for audio to advance and another showed 1,624/11.04% live versus 1,680/11.83% on replay in the first rest. A traced run and an unchanged run passed. The traced success placed the last live change at 3.621 s, replay at 3.653 s. It does not establish what caused the mismatch. The discrepancy remains open.

### Product tests in extracted distributions

These results apply to the packaged HTML and Web tree in [build.json](build.json). The Web game used localhost and a byte-range server for seek tests. Full and Lite ran as files. UI checks covered V2's selection, V3 on all four levels, malformed audio and silence, cancellation after progress, quieter input, density and restoration, stored chart equality after reload, keyboard play and replay. The dashboard, distribution packs and the offline review are separate suites.

| Flow | Chromium | Firefox | WebKit |
|---|---|---|---|
| V3 generation through replay on Web | PASS | FAIL then PASS, intermittent | PASS |
| Same flow on Lite | PASS | PASS | PASS |
| Same flow on Full | PASS | PASS | PASS |
| Hear.html, five cuts, four click overlays, loop, source checks | PASS | PASS | PASS |
| All eight offline A/B takes, first take through results | FAIL then PASS | FAIL then PASS | FAIL then PASS |

The A/B package compares default V2 with strike-2 and uses an unchanged embedded Lite player. Each successful browser run validated the displayed chart size, the audio duration, a mark in each take, local feedback, previous-player cleanup and zero network requests. Chromium used a 390×844 touch viewport. The other two ran at 1280×800. The separate results table passed automatic checks for all 1,496 combinations of segment, level and reference at the UI, including the two review cuts. Layout was checked at 390 and 1,280 px in Chromium.

The initial A/B automation attempted to click a loader that disappeared during the native action on Chromium pair 4 and Firefox pair 3. The app auto-launches after 10 seconds. Previously Playwright kept looking for a replacement button. An attempted frame observer did not capture the first load. The final test records every displayed note count from the parent before the chart starts, targets the actual button, and permits detachment only with a visible game canvas. It still requires matching chart counts, playback, correct durations and feedback. Initial WebKit navigation to the 13 MB local review exceeded 20 seconds. With the same navigation limit the later run completed all eight takes. This does not establish a fix for slow native startup.

**Media stress on Linux WebKit.** The earlier controlled attempts in [preload.csv](../v3-lock/preload.csv) showed no advantage for changing loading order or preload policy. Separate repeated media handoffs gave inconsistent results on this host. Browser media errors included code 4. No playback workaround was adopted based on those trials. WebKit on Linux with a virtual audio output is different from Safari on macOS.

**UI batches and memory.** Chromium Web generated all four levels from a 24 s WAV in 6.927 s. A second job was cancelled at 78%, with the previous chart set unchanged in a deep comparison of stored chart data. Ten warm repetitions took 22.814 s. One hundred took 183.456 s, checking saved notes on every iteration. These are successive jobs with the same input, not one hundred different songs. The playback and replay scores still agreed after reload.

Linux sampled [proportional set size](browser-memory.csv) at roughly five-second intervals across the test process tree including the browser, test driver and local servers. The first observer could not enumerate descendants on this kernel and was discarded. Absolute maxima in the working sample were 731,012 KiB for batch, 774,241 for Chromium Galaxy, 820,338 under Chromium slowdown, 1,131,603 for Firefox and 1,584,031 for WebKit. The WebKit sampler started after the job began. Stages use the latest completed-job record. Short spikes can escape sampling. This is a whole test setup and cannot prove freedom from leaks or browser-only memory usage on a phone.

**Content and saves.** Chromium passed all three editions, First Signal, shared packs, independent account settings, practice and setlists, zero community rewards, encrypted RF-USP merge and replay restoration, interrupted catalog recovery, quota handling and both partial Winter routes. Firefox Lite and Full passed. Its first Web attempt timed out at DOMContentLoaded after 9 s. The unchanged Web edition passed in isolation. WebKit Web and Lite passed. On Full, the separate Lunar test passed pack installation, the hub, ten layouts, dialogue, audio and pause. It uses different deadlines from the pack lifecycle suite.

**WebKit Full pack lifecycle — FAIL.** Three runs of the unchanged pack test hit its 9 s DOMContentLoaded limit before opening the pack manager. First Signal could not be exercised in that specific cell. The other eight pack cells passed, including the isolated Firefox Web retry. Successful Full game and Lunar tests do not close a separate failed pack gate.

The older [startup isolation study](../v3-groove/startup.txt) showed that parsing the embedded offline assets contributes substantially even with execution disabled. On the current build the initial diagnostic exceeded 30 s. For a [paired follow-up](webkit-startup.jsonl) we kept the same media and changed only the disposable copy's storage from long HTML attributes to inert script text and its corresponding reader. Reversing the transformation reproduced the input exactly. For each variant one of three navigations completed within 30 s. The originals completed in 25.29 s or timed out twice. The alternative completed in 29.58 s or timed out twice. Linux reported 33–66% aggregate CPU steal during these six trials. This is evidence of host contention and a large offline file. There is no clean attribution of the failure to the host alone and no support for shipping this packaging change. The 30 s profiling results cannot pass the 9 s release test. Do not infer Safari performance from Linux WebKit.

**Disposition.** The measured timing improvement qualifies the bounded pass for continued testing on the branch. It does not qualify V3 as Stable. Outstanding evidence includes the shared omissions, version sensitivity to small lead-in changes, the intermittent Firefox Web replay discrepancy, the WebKit Full pack startup failure and physical play. The [raw exit ledger](browser-status.txt) includes diagnostic failures and retries. Exit code 0 means that invocation succeeded. Earlier dashboard variants, the first frame-observer attempt and the alternative packaging measurements are diagnostic only. The test archive includes individual logs. No release, PR, tag, main merge, distribution repository change or deployment was made.

### Native import of original MP3s

Each measurement uses the actual Web UI and worker. Scores use the flux reference on the two fixed excerpts of whole-file imports. The first numbers use raw file coordinates. The next numbers subtract only the measured lag of decoding relative to FFmpeg. This aligns the diagnostic reference with the chart. It does not alter in-game offsets. Generation time includes the measured UI work and reflects one loaded Cloud run per condition.

| Song | Engine | UI time (s) | Lag in samples at 22,050 Hz | Raw H/E | Decoded H/E | p95 H/E (ms) | Playback |
|---|---|---:|---:|---:|---:|---:|---|
| Volatile | chromium | 15.74 | 0 | 61 / 60 | 61 / 60 | 17.71 / 16.42 | audio/mpeg |
| Volatile | firefox | 14.82 | 0 | 61 / 60 | 61 / 60 | 17.71 / 16.42 | audio/mpeg |
| Volatile | webkit | 36.13 | 553 | 22 / 23 | 59 / 59 | 15.98 / 16.79 | audio/wav |
| Galaxy | chromium | 31.26 | 0 | 164 / 163 | 164 / 163 | 6.71 / 6.71 | audio/mpeg |
| Galaxy | firefox | 40.89 | 0 | 160 / 162 | 160 / 162 | 6.71 / 6.8 | audio/mpeg |
| Galaxy | webkit | 66.36 | 553 | 15 / 15 | 161 / 161 | 5.9 / 5.9 | audio/wav |
| Galaxy | chromium 3× | 45.37 | 0 | 164 / 163 | 164 / 163 | 6.71 / 6.71 | audio/mpeg |

Each [raw measurement](media/) contains progress values, correlation checks at four points, timing at both tolerances and playback events. Linux WebKit used the existing Web Audio to WAV path. Its lag of 553 samples is approximately 25.08 ms on both tracks. The displayed raw counts show how a decoder mismatch can dominate an evaluation. Verification of the source type, duration and playhead advance cannot establish when a loudspeaker emits a transient. The Chromium stress run requested a 3× DevTools slowdown and four reported cores. It cannot reproduce physical mobile audio latency, memory pressure or thermal throttling.


## Reproduction and maintenance

Run at the repository root with Node 22, Python 3.13 and FFmpeg. These commands rescore stored heads and references without audio. The projection is an exploratory calculation on the four named songs. It intentionally omits the layout check of the final engine.

```sh
node scripts/check-v3-groove.mjs --strike
node scripts/audit-v3-strike.mjs --verify
node scripts/audit-v3-gaps.mjs | cmp - benchmarks/v3-bound/gaps.csv
node scripts/project-v3-gaps.mjs | cmp - benchmarks/v3-bound/interpolation.csv
node scripts/project-v3-gaps.mjs --timbre | cmp - benchmarks/v3-bound/timbre.csv
node scripts/project-v3-timing.mjs
node scripts/check-v3-groove.mjs --accent
node scripts/check-v3-groove.mjs
```

Use [windows](windows.csv) for 4,440 individual window scores and error percentiles, [overview](overview.csv) for per-song changes, [changes](changes.csv) for moved times and reference assignments, [intervals](intervals.csv) for gross gains, losses and rhythm error, [comparison](comparison.csv) for earlier cuts, [phase](phase.csv) for leading-silence sensitivity and [density](density.csv) for the configuration matrix. Do not infer lost reference counts solely by subtracting chart heads. See [the earlier attempt](../v3-lock/overview.csv) and [the projection](projection.txt). To reproduce the rejected run from stored data, use the scripts and tables from commit 50e6479 together. The strike option now selects the bounded experiment.

To regenerate, choose a writable scratch directory and point AUDIO at the authorized private input directory. The 25-song check requires the same source hashes and decoder. Omitting AUDIO permits the public subset in the generator command only. Do not add a replacement file under the expected name. Use precomputed diagnostic references unless deliberately replicating the offline model setup. The final five clocks can be rebuilt using `scripts/reference-v3-accents.py flux "$OUT/refs" --bounded-reserve` and its `network` counterpart with the research Python environment. Never ship the model weights.

```sh
mkdir -p "$OUT"
node scripts/benchmark-v3-accents.mjs --strike "$OUT/outputs" "$AUDIO"
node scripts/report-v3-accents.mjs --strike "$OUT/outputs" "$OUT"
node scripts/benchmark-v3-roles.mjs > "$OUT/roles.json"
node scripts/benchmark-v3-transfer.mjs --strike > "$OUT/transfer.json"
node scripts/benchmark-v3-transfer.mjs --strike --volatile > "$OUT/volatile.json"
node scripts/project-v3-gaps.mjs --audio "$AUDIO" | cmp - benchmarks/v3-bound/proposals.json
# The offline timbre control uses NumPy (tested with 2.2.4).
python3 scripts/project-v3-timbre.py "$AUDIO" | cmp - benchmarks/v3-bound/timbre.json
node scripts/benchmark-v3-phase.mjs "$AUDIO" --strike > "$OUT/phase.csv"
node scripts/benchmark-v3-sensitivity.mjs "$AUDIO" --strike > "$OUT/sensitivity.json"
node scripts/check-v3-accent-density.mjs "$AUDIO" --strike > "$OUT/density.csv"
node scripts/benchmark-v3-acceptance.mjs "$OUT"
node scripts/stress-v3.mjs "$OUT/Signal-Shift.wav"
node scripts/benchmark-v3-bends.mjs --strike
node scripts/benchmark-v3-intonation.mjs development --strike
node scripts/benchmark-v3-intonation.mjs reserve --strike
node scripts/benchmark-v3-recovery.mjs development --strike
node scripts/benchmark-v3-recovery.mjs holdout --strike
node scripts/replay-v3-audio.mjs "$AUDIO" "$OUT/replay"
node scripts/score-v3-audio.mjs "$AUDIO" "$OUT/replay"
```

Phase scoring uses the stored unpadded heads. For a future revision make a fresh reference path and review split. The transfer run here reused V2 via `--reuse-v2`, which checks PCM, settings, windows and targets. The private replay also reused the hash-verified V2 control. The unflagged commands above regenerate V2. The worker, validation code, V3 revision selection and standalone module list must remain consistent.

For a local build and blind review, use a clean checkout. QA uses Playwright Core 1.57.0 with its matching browsers and a working audio sink. The Python dashboard test also needs Python Playwright. Use the actual extracted release Web directory on localhost and its standalone HTML files via file URLs. Use a fresh output path for each review because the pair order is randomized.

```sh
npm ci
npm run typecheck
npm test
npm run build
npm run release:local
name=$(python3 scripts/build-local-release.py --basename)
zip="artifacts/v0.5.0/$name.zip"
python3 scripts/verify-release-artifact.py "$zip" --web dist
unzip -q "$zip" -d "$OUT/rc"
node "$OUT/rc/SDK/scripts/rfpack.mjs" validate "$OUT/rc/First-Signal.rfpack"
node scripts/prepare-v3-recovery.mjs "$AUDIO" "$OUT/rc/$name-Lite.html" "$OUT/Play.html" --strike
node scripts/render-v3-groove.mjs "$OUT/Play.html" "$OUT/Hear.html" --listen
node scripts/render-v3-groove.mjs "$OUT/Play.html" "$OUT/Timing.html"
node scripts/prepare-v3-recovery.mjs "$AUDIO" "$OUT/rc/$name-Lite.html" "$OUT/Baseline.html" --accent
node scripts/benchmark-v3-pulse.mjs "$AUDIO" "$OUT/Baseline.html" benchmarks/v3-pulse/targets.json --strike
node scripts/browser-v3-account.cjs "file://$OUT/rc/$name-Lite.html"
RHYTHM_FORGE_URL="$WEB" npm run browser:test
node scripts/browser-v3-acceptance.cjs chromium "$WEB" "$OUT/Signal-Shift.wav" batch
node scripts/browser-v3-accents.cjs "$OUT/Play.html" "$AUDIO/rc-playtest/galaxy.wav" --strike
for b in chromium firefox webkit; do
  mode=desktop
  if [ "$b" = chromium ]; then mode=mobile; fi
  node scripts/browser-v3-listen.cjs "$b" "$OUT/Hear.html" "$AUDIO"/*Galaxy_Collapse.mp3 "$AUDIO/rc-playtest/galaxy.wav"
  RF_REVIEW_COMPLETE=1 node scripts/browser-v3-recovery.cjs "$b" "file://$OUT/Play.html" "$AUDIO/rc-playtest/galaxy.wav" "$mode" "$AUDIO"/*Galaxy_Collapse.mp3
  node scripts/browser-v3-decoding.cjs "$b" "$WEB" "$AUDIO" standard
  node scripts/browser-v3-decoding.cjs "$b" "$WEB" "$AUDIO" volatile
done
node scripts/browser-v3-decoding.cjs chromium "$WEB" "$AUDIO" throttled
RF_QA_ROOT="$OUT/rc" RF_QA_WEB_ROOT="$OUT/rc/Web" RF_QA_EVIDENCE="$OUT/evidence" RF_QA_PRACTICE=1 RF_QA_RECOVERY=1 RF_QA_SAVE=1 RF_QA_HARDENING=1 node scripts/browser-v050-packs.cjs chromium firefox webkit
```

## Player review

Open Play.html directly before Hear.html. Use one device and audio route, speed 1× and an unchanged offset. Pairs 1 and 4 include licensed audio. For 2 and 3, select the original Galaxy MP3 once and wait for verification. The local player checks the hash and audio alignment. It never needs a copy of the owner's MP3 on a server. Compare the two versions of each pair before moving on.

1. Volatile Reaction Hard, 0:20–0:44, A then B. Listen for missing accents and notes arriving ahead of the line.
2. Galaxy Hard, 3:20–3:40, B then A. Mark early, late and missing sounds with M.
3. Galaxy Expert, the same 20 seconds, A then B. Check whether the extra chords and repeated fingers keep the pulse clear.
4. Optional Sugar Plum Fairy Expert, B then A. Check quiet transitions and hold releases.

Record preference or tie and relevant timestamps. Use N/A when an excerpt does not exercise holds. Hear.html can then replay individual discrepancies locally, including the difference between importing all of Volatile and importing a cut. On the actual MacBook and Redmi, also import the original recordings through the product, save, reopen and check playback and replay after seeking. A browser viewport or an automated score is not physical-device or enjoyment evidence.
