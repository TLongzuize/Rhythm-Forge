# Generator V3 recovery qualification

Historical checkpoint. See the [pulse-1 follow-up](../v3-pulse/REPORT.md) for subsequent timing feedback, comparison data and the current decision.

**NO-GO for Stable.** Use this build for playtesting. Keep V2 the default and V3 Experimental. Human onset agreement fails both required thresholds. Missed weak sounds, extra attacks in sparse recordings and poor correspondence to piano key releases remain material. The previous MacBook feedback belongs to the earlier generator. One player preferred recovery-1 on both Galaxy difficulties and reported a tie on Volatile Reaction. See the [player check](#player-check) for limitations.

## Scope and implementation

Work continued on `codex/v060-generator-v3` from `81ec015757a2d91de9f115802d98d5707e549de1`. The engine froze at `0a0b51aaa0417a292b163f921cf3cc97645c69d0`. The final game build is at `4b3dd1089711d238bfb98f0702d378b4729475e2`. Its standalone review wrapper was finalized at `8380553266bb6c7d387c0627daa8ac02ea945992`. The package keeps the source version 0.5.0. The [prior report](../v3-contour/REPORT.md) describes the old candidate. The [frozen protocol](PROTOCOL.md) includes the later stress test. All earlier splits are regression sets after inspection. The three sensitivity transformations were locked after the runtime freeze, on known recordings.

1. `timeline.js` and `sustain.js` extract additional evidence once per analysis. `recovery.js` reuses the bounded tonal FFT cache. Sparse passages get a 20 ms scan of partials that persist across frames. Adjacent bins in two earlier frames discount vibrato. A candidate needs concentrated energy and sufficient change relative to the current sound. The 12 ms attack correction approximates the lag of this particular analysis window. Recheck it if the window changes.
2. In rhythmic passages, one detector looks for a spectral peak near a measured envelope in a short, recurring subdivision. The second looks for a weaker broadband event with an independent rise between accents on both beat parities. Both require acoustic witnesses before and after the event. They supply timestamps from the recording. Tempo and the primary event list stay intact.
3. `composer.js` accepts additional events only with clearance, outside quiet ranges, under the standard confidence setting. Masked subdivisions are technical difficulty detail. A strong tonal proposal can replace a weak late crest only if the other measurement aligns and no hold evidence is displaced. Selection protects prominent arrivals from weaker flanking taps and treats weak isolated Hard bursts conservatively. A separate chord check requires two independently growing and persistent peaks, excludes simple harmonics and tests for a shared fundamental. This is limited evidence of polyphony.
4. The additions enter the existing phrase and layout search before fingering, release and peak checks. Keep proposals sorted, assign a phrase, and include them in the optional trace. No post-layout note injection. Activity scores still compare against the primary event set, so a recovered pitch can be counted as weak by internal scoring. Use external labels for accuracy. Beat/Relax and explicit legacy revisions retain their previous planning paths. The engine ID remains `rf-v3`. The default V3 revision is `recovery-1`. `compositionRevision: 'contour-1'` selects the preceding V3 control. No changes to V1, V2, saved chart schema, replay format or distribution repository.

## Experiments and controls

- Loosening the old veto indiscriminately was a poor trade. The earlier Galaxy ablation reached 131 matches and 34 outside heads. The first targeted recovery reached 135. Adding alternating pulse evidence, protecting accents and restricting isolated Hard transitions gave better coverage without that flood of extras. A permissive trial added five unwanted heads on Unity. Requiring runs of adjacent supported subdivisions and stronger pitch evidence removed them. Unity Expert stayed at 116 matches out of 131 detected heads.
- The level benchmark's original arm followed the active composer. The first run therefore failed the historical identity check. Pinning that comparator to contour-1 restored the original measurement. A fourth independent arm checks the current composer without gain. Both the historical checker and separate limits against contour-1 are required. Piano results now explicitly separate both V3 revisions.
- A prototype moved simultaneous-pitch tests into the primary FFT loops. Its three-run median on Galaxy was 3,190 ms versus 3,250 ms for this version. The ranges overlapped, and the change duplicated eligibility logic across multiple detectors. It was discarded. Software profiles on different machines are not interchangeable.

## Musical evidence

The private replay covered 12 full MP3s, 12 Onset_Leveau recordings and five MAESTRO excerpts. All 29 were generated with both V2 and V3 on the same hash-checked mono PCM at 22,050 Hz. The score table covers the 23 labelled windows only. Expert results below aggregate matched heads over each tier. Chords count once for timing. One-to-one matching within 25 ms maximizes matches then minimizes total absolute error. Error percentiles exclude misses. A second pass to 50 ms distinguishes late/early neighbors from gaps without giving additional credit. Machine-only secondary cues explain some remaining heads. Unexplained heads can still be musically reasonable.

| Expert reference | Earlier matches / detected | New matches / detected | Reference count | Earlier → new gaps | Earlier → new outside |
| --- | ---: | ---: | ---: | ---: | ---: |
| Human annotations, development | 214 / 305 | 227 / 329 | 302 | 66 → 53 | 91 → 102 |
| Human annotations, original holdout | 111 / 183 | 127 / 207 | 166 | 41 → 25 | 72 → 80 |
| Six machine agreement windows | 532 / 804 | 544 / 817 | 610 | 52 → 42 | 175 → 176 |
| Piano MIDI attacks | 1230 / 1529 | 1237 / 1537 | 1949 | 592 → 585 | 299 → 300 |

**FAIL** on the 90% human precision and recall requirement. Precision rose from 60.66% to 61.35% and recall from 66.87% to 76.51%. Fourteen remaining misses have neighbors within 50 ms. Violin2 improved from 38 to 51 of 73 with two more unmatched heads. Classic2 gained one match while adding five outside heads. Pop1 Hard kept 24 matches but F1 fell from 0.7500 to 0.7164. Classic3 Easy and Normal now have four keys each instead of empty charts. Expert only matches three of its four labels with eleven heads. A nonempty chart can still be poor.

### Galaxy Collapse, 200–220 s

The supplied recording and decoded PCM match the frozen reference. The 149 targets are machine agreements. The table gives matched heads for each generator and timing or extras for recovery-1. [Earlier results](../v3-contour/recording-scores.csv) and [current results](recording-scores.csv) retain every section and difficulty.

| Difficulty | V2 | Contour | Recovery | Misses | Median / p95 ms | Secondary | Outside |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Easy | 16 | 20 | 20 | 129 | 6 / 19 | 2 | 14 |
| Normal | 26 | 31 | 31 | 118 | 8 / 24 | 6 | 16 |
| Hard | 57 | 124 | 133 | 16 | 5 / 19 | 19 | 12 |
| Expert | 57 | 129 | 139 | 10 | 5 / 19 | 23 | 17 |

Expert now catches the missing 208,980 and 209,080 ms pair at 208,992 and 209,072 ms. Gaps fell from 18 to eight. Two unchanged near misses are still early by 48 and 28 ms. Median error improved from 6 to 5 ms with p95 unchanged. Outside heads rose from 16 to 17 on Expert and 10 to 12 on Hard. The main gain is continuity. A global timing shift would move correctly aligned notes too.

### Pattern, release and sensitivity checks

[Pattern counts](patterns.csv) use adjacent heads sharing a lane within 200 ms for jacks, a hand change between two singles for switches, and overlapping four-head windows with gaps up to 180 ms for streams (all singles) and handstreams (a triple or wider). A rest starts at 600 ms. These are descriptive counts, sensitive to density.

- In the stress passage Hard has 12 chords, 126 switches, zero jacks and a 13-key peak over one second. Expert has 23 chords, 107 switches, four jacks and a 15-key peak. Earlier Expert peaked at 16. Neither contains an LN. Across all 29 recordings Expert jacks rose from 609 to 650 and switches fell from 5,408 to 5,195. Only three handstream windows were present. The evidence for sustained high-level handstreams remains thin.
- The prior synthetic gate passed 388/388 required V3 anchors. NEON CIRCUIT Hard and Expert each have 96 heads, with 35 versus 48 chords and 11 versus zero hand changes between singles. The new legato controls improved on Expert from 20/28 to 28/28 and from 29/33 to 33/33. The masked synthetic stayed at 51/51 and 59/60. Silence stayed empty. Hiss, glissando and amplitude modulation still yielded a single initial Expert head each.
- Five piano performances had 195 correct chord heads from 253 attempts before and 259 from 327 now, out of 708 MIDI chord groups. The separate [soft excerpts](soft.json) improved from 0/42 to 8/42 and 4/75 to 12/75. The nearest key-up median error on matched hold heads remains about 267 ms versus 266 ms earlier, with p95 about 1.49 s. Key-up does not account for pedal or player intent. Playability of releases remains unresolved.
- [Sensitivity](sensitivity.json) covered 432 charts. No new chart was empty, versus ten empty contour-1 charts. No individual attack F1 loss exceeded five points and no split/difficulty average fell by over two points. Expert matches on the original holdout changed from 80 to 100 at low level, 109 to 117 with echoes and 110 to 125 after MP3 compression, each out of 166. With reflections, precision declined from 109/177 to 117/197. The new proposal stage also responds to reflections.
- On the previously criticized Volatile Reaction Hard excerpt, 101 distinct heads became 99. Weak taps at 5.124 and 5.232 s became one accent at 5.181 s, a head appeared at 17.570 s, and the 19.351 s hold became a tap at 19.316 s. The 12.571–13.070 s hold remained. The overall preference was a tie. The player did not rate these individual changes.

## Reliability and cost

**PASS** on structural replay. 232/232 V2 and V3 charts were nonempty, up from 230/232. No overlap or release conflict was found in the new charts. A separate analysis with tracing reproduced the 116 new V3 note sequences. V2 and the explicit contour-1 control each reproduced 116/116 old sequences. [Digests](digests.csv) cover the ordered notes including lanes and holds, grouped by recording. A future intentional revision needs a new hash column and an explicit control arm. Never replace a historical digest just to make the check pass.

**PASS** on [stress](stress.jsonl). 96 sets of four difficulties were generated twice. Three short signals cover five modes, two resource classes, and 0.55×, 1.00× and 1.45× density. The extra ten-minute loop covers Balanced only. Its analysis took 3,807 ms with process peak RSS about 245 MiB for the run. This is Node process high-water memory, not a mobile browser memory estimate.

**Measured overhead.** The isolated three-way Node comparison on the full Galaxy recording rotated run order after a short warm-up. Before times were 3,807 / 2,824 / 2,901 ms. The candidate took 3,587 / 3,250 / 2,965 ms. The roughly 12% higher median is a cost of the additional analysis on this host. With only three trials per engine, the difference is an estimate. Absolute CPU times vary considerably with other Cloud work.

| Chromium Web on Galaxy | First decode and generation | Three cached runs in ms | Longest sampled timer delay | Generation workers stopped |
| --- | ---: | --- | ---: | ---: |
| Desktop viewport | 5,656 ms | 858, 873, 928 | 74 ms | 4/4 |
| 390 × 844, touch, 4× CPU throttle | 7,083 ms | 1,058, 1,083, 1,092 | 638 ms | 4/4 |

A second Chromium [retention run](performance.json) on the same generator before the final audio-unlock fix made 101 generations of Signal Shift. The first took 945 ms, and the next 100 had a median of 184.5 ms with p95 of 334 ms. Every generation worker was terminated. After forced collection at 10 and 100 cached generations, used JS heap was 14,916,892 and 14,942,912 bytes. Both samples had 1,491 DOM nodes, one document and 60 listeners. This provides bounded-session evidence. The profiler excludes worker peaks, media decoder allocations and other native memory.

The compact stall is a responsiveness risk. The polling probe cannot attribute it to a single stage. Signal Shift Chromium UI measured 927 ms cold and 2,844 / 28,104 ms for 10 / 100 sequential cached generations including saved-note checks. Cancellation was observed at 78% with existing charts intact. This is repeated use of one source. A queue of 100 different recordings was not tested.

## Build and browser evidence

Test environment was Linux Cloud, four CPU equivalents and 16 GiB memory, using Node 22, Python 3.13, FFmpeg and Playwright 1.57.0 with a virtual audio sink. WebKit here is the Linux engine. Physical Safari, the Intel MacBook Pro and Redmi were not exercised.

- **PASS** on dependency installation, syntax checks, 287/287 unit tests, Web build, two identical local archive builds, verification against Web and SDK validation of First Signal. [Artifact hashes](build.json) identify the final local Web, Lite, Full and SDK distribution. No private recordings are bundled.
- **PASS** on all nine generation flows on the final build across Chromium, Firefox and WebKit on Web and offline Lite/Full. Checks include V2 default, V3 identity, corrupt or silent input, 4 charts, progress, cancellation, save and reload, density changes, quiet file switch, keyboard play and replay score plus accuracy during the first rest. The compact Chromium test also checked worker shutdown, cache use and import/export.
- **PASS** on all nine pack workflows on the final build, checking install, Firefox First Signal, reload, sample play and offline requests. Additional Chromium checks covered storage failure, concurrent changes, encrypted transfer and replay restoration, Winter migration, practice, account isolation and setlists. Six standalone legacy mid-hold tests passed across all three engines, including one WebKit Lite retry after a missed score checkpoint. The extended Chromium pack checks, batch and profiles preceded the final audio-unlock change. The final build repeated the WebKit Lite mid-hold flow successfully. Other legacy runs preceded the unlock change.
- **WebKit startup.** On the earlier build, Lite sometimes stalled on the splash fade both during initial entry and on reload. A timed-out run reproduced even when tested alone. The original unlock swapped a preloaded source for an empty WAV, then restored the demo from an asynchronous callback. A controlled delayed resolution during Chromium Lite gameplay reproduced an actual source replacement and playback stop at 0.52 s. The game now primes the existing recording muted and closes that operation before changing song. An obsolete callback cannot reset the new session. Both late resolution and rejection passed on Web and Lite. The earlier preload strategy stalled at the fourth consecutive WebKit start in a paired trial. The final package passed eight consecutive WebKit Lite starts, with 230–297 ms from the click to Home. This removes a demonstrated race. The sample cannot establish that every earlier WebKit stall had the same cause.
- **Dashboard results.** An earlier retry could pass without revealing why Watch replay was missing. Two instrumented failures showed a 24 s WAV with buffered ends of 23.759 s and 17.832 s but a seekable end of zero. The attempted seek to 23 s restarted playback at zero. The smoke test now seeks only when the media advertises that range, otherwise it plays naturally to the last second. It keeps the 5 s deadline for results, requires Watch replay and checks the results screen.
- **Dashboard input.** The first note test also assumed that media time equals audible time. In one probe the K input at 0.995 s got PERFECT with 43.61 ms reported output delay, outside the 45 ms MARVELOUS window. The test now observes the native interactive AudioContext latency and schedules the same keystroke against audible time. The MARVELOUS requirement and all game timing logic remain unchanged. In a concurrent run one input arrived at 1.182 s despite the wait targeting 1.044 s and failed. The next run passed with the key at 1.072 s. Two subsequent isolated runs passed, with the first key at 1.052 and 1.053 s. Wall-clock grading can still fail under contention. See [browser results](browser-results.json) for the isolated reruns and the original failures.
- The first A/B page allowed native fullscreen to cover its Back button on Firefox and WebKit. Restricting it to the review iframe fixed navigation but WebKit reported permission errors when the game still tried fullscreen. A first fix checked `document.fullscreenEnabled`, but even reading it produced a WebKit permission error on each transition. The wrapper now opts into inline playback with `data-inline-playback` on its iframe. The game checks that opt-in before accessing the fullscreen API. The hosted wrapper loads a single local Blob of the packaged Lite file and uses its normal audio import and chart preview. Unrelated fullscreen behavior stays on the normal path. The final hosted wrapper passed six starts, working Back navigation, rejection of an invalid WAV, and zero external HTTP requests on each of Chromium, Firefox, WebKit and a 390 × 844 touch viewport on Chromium. The test waits for playback to advance past 0.5 seconds on each side. It does not evaluate the player's timing or enjoyment.
- A downloaded review initially failed in Chromium because the file-origin Blob had an opaque origin. The parent could not access its controls and IndexedDB was unavailable. For local files only, the review now uses inherited-origin srcdoc instead. **PASS** on six Chromium file starts. The hosted path retains the Blob. The delivered review has SHA-256 `54d54e44218f467b70c1d20b6732f95405888ffaa65a17d71448647ad0c20757`. Rebuilding the review shuffles its blind sides. The release archive has deterministic hashes.
- **PASS** on the Lunar add-on build in a scratch copy, pinned workflow SHA-256 and final packaged SDK validation of 15 songs and 60 charts. **NOT RUN** on the full separate Lunar event, seasonal isolation and theme browser matrices for this candidate. Hosted macOS CI, signed owner approval and a physical-device release check were outside this local run.
- **FOLLOW-UP** after the automated run recorded one overall preference per pair for recovery-1 versus contour-1. The older Volatile rating should remain attributed to contour-1. No measurements were made of Bluetooth latency, thermal throttling, long-term battery consumption or finger comfort.

## Reproduction

From the repository root with the workflow tools installed, point `audio` to the private audio_file_to_test folder and `piano` to the separate MAESTRO evaluation directory described in the prior report. Keep all scratch output outside the repository. The generated A/B review contains licensed Volatile audio and note data. The local Galaxy WAV is supplied by the player.

```bash
work=$(mktemp -d)
out="$work/matrix"
mkdir -p "$out" "$work/prior"
git archive 81ec015 src scripts package.json | tar -x -C "$work/prior"
npm ci
npm run typecheck
npm test
npm run build
npm run release:local
base=$(python3 scripts/build-local-release.py --basename)
zip="artifacts/v0.5.0/$base.zip"
python3 scripts/verify-release-artifact.py "$zip" --web dist
unzip -q "$zip" -d "$work/rc"
node "$work/rc/SDK/scripts/rfpack.mjs" validate "$work/rc/First-Signal.rfpack"

node scripts/benchmark-v3-acceptance.mjs "$out"
cp "$out/scores.json" "$out/acceptance.json"
node scripts/benchmark-v3-voices.mjs > "$out/voices.json"
for split in development holdout; do
  node scripts/benchmark-v3-recovery.mjs "$split" > "$out/synth-$split.json"
  node scripts/benchmark-v3-levels.mjs "$split" > "$out/levels-$split.json"
  node scripts/benchmark-v3-contour.mjs "$split" "$piano" > "$out/$split.json"
done
node scripts/check-v3-contour.mjs "$out"
node scripts/check-v3-recovery.mjs "$out"
node scripts/benchmark-v3-piano.mjs "$piano" train validation test unseen-test unseen-validation reserve-test reserve-validation > "$out/piano.json"
node scripts/benchmark-v3-soft-piano.mjs "$piano" "$work/prior" > "$out/soft.json"
node scripts/stress-v3.mjs "$out/Signal-Shift.wav" > "$out/stress.jsonl"
node scripts/benchmark-v3-sensitivity.mjs "$audio" > "$out/sensitivity.json"

# The old replay reports empty charts. The current scoring command returns
# nonzero below 90% agreement. Inspect the files even on these failures.
node "$work/prior/scripts/replay-v3-audio.mjs" "$audio" "$work/old"
node scripts/replay-v3-audio.mjs "$audio" "$work/replay"
node scripts/score-v3-audio.mjs "$audio" "$work/replay"
node scripts/check-v3-recovery.mjs "$out" "$audio" "$work/replay"
node scripts/report-v3-patterns.mjs "$work/old" "$work/replay" > "$out/patterns.csv"
node --expose-gc scripts/profile-v3-revisions.mjs "$audio"/Only*Galaxy* "$work/prior" .
node scripts/prepare-v3-recovery.mjs "$audio" "$work/rc/$base-Lite.html" "$work/Review.html"
```

To audit committed tables offline, run both checker scripts with `benchmarks/v3-recovery` as the only argument. The checkers will not regenerate music. For renderer retention measurements run `RF_V3_SESSION=1 node scripts/profile-v3.cjs http://127.0.0.1:4173 "$out/Signal-Shift.wav"` with the built Web app served locally. For browsers use the [prior browser commands](../v3-contour/REPORT.md) with the paths above. Serve only Review.html from a separate local folder on a secure origin or localhost. Run `node scripts/browser-v3-recovery.cjs chromium http://127.0.0.1:3000/Review.html "$audio/rc-playtest/galaxy.wav"`. Repeat for firefox and webkit, and append `mobile` to the Chromium run for the touch viewport. Keep the private library out of the served folder. For startup regressions run these additional commands from the same shell.

```bash
lite="file://$work/rc/$base-Lite.html"
node scripts/browser-v3-startup.cjs webkit "$lite"
node scripts/browser-v3-audio-prime.cjs "$lite" "$out/Signal-Shift.wav"
node scripts/browser-v3-audio-prime.cjs http://127.0.0.1:4173 "$out/Signal-Shift.wav"
npm run browser:test
```

## Player check

On 2026-12-13 the owner returned “Hòa / B / A”, interpreted in displayed pair order as overall preferences. The hosted and downloadable copies of Review.html matched the SHA-256 recorded above. The key comes from that file's stored pair order. Generating a fresh review would reshuffle the sides.

| Pair | Passage | A | B | Choice |
| --- | --- | --- | --- | --- |
| 1 | Volatile Reaction 0:20–0:44 Hard | recovery-1 | contour-1 | Tie |
| 2 | Galaxy Collapse 3:20–3:40 Hard | contour-1 | recovery-1 | B |
| 3 | Galaxy Collapse 3:20–3:40 Expert | recovery-1 | contour-1 | A |

Both wins cover the same passage without holds. The suggested AB, BA, AB order happened to put recovery-1 first in every pair. Actual order, device, offset and reasons for the choices were unreported. These preferences cannot isolate timing, missed accents, layout or release quality. The original 90% thresholds still apply.

For future comparisons, balance which revision plays first independently of the hidden side assignment, and record the order. Use headphones and one unchanged game offset, volume and 1× rate. Pair one uses Volatile Reaction Hard at 20–44 s. Pairs two and three use the local hash-verified Galaxy excerpt on Hard and Expert. Mark A, B or tie separately for rhythm, missing accents, hand comfort and LN where present. Include the device, browser, offset, an approximate timestamp and whether a note feels early or late. Reveal only after writing down the result. Test a fresh generation and cancellation on the phone to check the compact stall. The next engineering priority is to distinguish genuine rearticulation from ongoing resonances and reflections in sparse passages while preserving weak entrances. New independent music is needed before making a broader claim.
