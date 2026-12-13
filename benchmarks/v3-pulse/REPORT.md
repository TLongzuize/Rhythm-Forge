# V3 pulse timing follow-up

**NO-GO for Stable.** The owner heard missed beats and early and late notes in Galaxy Collapse Hard and Expert and also in the first excerpt, Volatile Reaction Hard. The prior two preferences for recovery-1 were relative judgments. There are no player ratings of pulse-1 yet. Keep V2 as the default and rf-v3 Experimental. Game runtime checkpoint `8a35d25fce7a0b017e145f67918e8e2740cc6067` follows `a5d8ebd`. No judgement, latency, save, replay, V1 or V2 changes.

## What changed

- The earlier spectral detector thresholds each band separately. The new pulse.js pools the three positive changes before applying a local contrast test. It reuses the existing 8 ms FFT frames. It estimates a repeated subdivision from weighted spectral peaks over 6.4 seconds and uses the estimate in the middle 1.6 seconds. Multiple low-frequency attacks and higher-frequency activity must support a concentrated phase. An empty rhythmic slot supplies no event.
- The estimated subdivision influences a measured peak less when the timing varies. The composer can move a weak candidate within 36 ms of both the measured peak and the target. It preserves high-confidence edges and hold evidence. A new attack needs a distinct local maximum and at least 40 ms of clearance to enter the ordinary spacing and fingering search. The selected layout can still change holds. Inspect sourceMs, pulsePeakMs and refinedMs in the optional trace.
- The guide applies to Balanced and Technical Hard and Expert at the normal confidence setting. Beat, Relax, Melodic, Easy and Normal retain their prior logic. Request compositionRevision recovery-1 to reproduce the preceding V3. The analysis cache is reusable. No new runtime dependencies.
- An envelope-only prototype that added weak events increased Volatile Hard from 99 to 117 heads. Choosing only the pooled peak time without sufficient phase support hurt strict Galaxy agreement on the earlier network reference. The first integrated version moved clean plucks up to 13 ms early, and preferentially boosting weak attacks then lost four mandatory accents in a tempo transition. Protecting waveform edges, requiring multiple frequency ranges and rejecting weak or empty periodicities recovered the synthetic controls. The looser model reduced human holdout Expert precision to 56.56%. The stricter model recovered most of that loss. The original control set is now regression material.

## Timing evidence

The exact notes, holds and lanes of the preceding review were reproduced. Decoded mono at 22,050 Hz cross-correlated at zero lag against both source mixes at excerpt seconds 0, 8 and 17. In the application, keyboard judgement and rendering both use songMs with latency compensation and configured offsets. A clip shift is unlikely to explain the complaint. The check cannot measure when a physical display or headphones deliver sound and picture.

The [protocol](PROTOCOL.md) kept the existing Galaxy network reference. A separate, chart-independent diagnostic used 32 ms Hann windows, 2 ms steps, 8 ms positive log spectral changes and local peak contrast. The two detectors can disagree. Neither is a transcription by a player. One-to-one matching counts each chord once. Both tolerances are scored separately. Median and p95 are conditional on matching within 25 ms. The early/late columns count paired errors beyond 10 ms in either direction. Unmatched heads include plausible secondary sounds. See [raw head times](timing.json) and [cue times](targets.json).

| Transient reference | Matched within 10 ms | Matched within 25 ms | Early / late | Median / p95 absolute ms | Unmatched heads |
| --- | ---: | ---: | ---: | ---: | ---: |
| Volatile 20–44 Hard, 78 cues | 32 → 48 | 50 → 57 | 13 / 5 → 7 / 2 | 7.65 / 23.76 → 4.25 / 21.58 | 49 → 50 |
| Galaxy 200–220 Hard, 170 cues | 115 → 155 | 143 → 158 | 10 / 18 → 1 / 2 | 4.66 / 17.12 → 3.07 / 7.34 | 21 → 17 |
| Galaxy 200–220 Expert, 170 cues | 120 → 158 | 151 → 161 | 10 / 21 → 0 / 3 | 4.66 / 16.39 → 3.02 / 7.16 | 28 → 25 |

The older 149-cue Galaxy network reference shows 133 → 141 Hard and 139 → 144 Expert at 25 ms. At 10 ms the counts are 109 → 125 and 114 → 127. Absolute p95 fell from 19 to 12 ms but the median increased from 5 to 6 ms on both. Signed median moved from −4 to −6 ms. Hard has 16 early and zero late matched errors over 10 ms by this reference. Expert has 17 early and zero late. This directional disagreement is a reason to avoid global timing changes. The [original scores](../v3-recovery/recording-scores.csv) and [current scores](recording-scores.csv) separate secondary cues and outside heads.

- Both new Galaxy charts catch the transient around 3:28.072. Both still miss the transient around 3:31.424. Hard and Expert peak at 13 and 15 keys per second as before. Hard now has 11 chords and zero rapid jacks, Expert 23 chords and one rapid jack. The [pattern counts](patterns.csv) show longer runs of successive taps. No hold appears in this passage.
- Volatile now catches a cue around 0:30.598 at 0:30.602. A remaining gap is near 0:27.954. The previous hold at 0:32.571–0:33.070 became a tap, with a later same-lane tap at 0:32.832. Its musical value is unresolved. The clip begins inside the music. Generating the whole song can yield a different opening.
- The two extra windows were first inspected after the initial implementation, then used as regression checks during safety fixes. At 25 ms, Volatile 80–104 improved from 55 to 67 and 61 to 69 of 88 cues. Galaxy 300–320 improved from 85 to 97 and 88 to 98 of 103. These windows are from known recordings.
- **FAIL** on human-labelled Expert precision and recall against the unchanged 90% thresholds. Recovery-1 matched 127/166 with 207 heads. Pulse-1 matched 128/166 with 211 heads. Recall rose from 76.51% to 77.11%, precision fell from 61.35% to 60.66%. No new human annotations or physical-device latency tests were obtained.

## Verification and reproduction

**PASS** on typecheck, 290 unit tests, 388 required synthetic accents, 18 control tracks, 30 level controls, voice tests, 432 sensitivity charts, and the paired regression limits over 23 labelled windows at four levels. The 29 recordings produced 232 nonempty V2 and V3 charts with no lane or release conflicts. The last replay reused this run's V2 charts after checking the file, PCM and complete chart digests against the previous controls. The script below regenerates V2 from scratch. Trace on/off equality was checked on the comparison passages. No audio from the private library is in Git or the downloadable game package.

**PASS after isolated reruns** for V3 generation, progress, cancellation, persistence, keyboard play and replay in Chromium, Firefox and WebKit across Web, Lite and Full. Six A/B starts with both marking methods passed in each browser. Concurrent WebKit tests timed out at Skip intro after a Full reload and at the fourth A/B start. Both passed individually with the same 20 s waits. The cause of those intermittent timeouts remains unresolved. Browser automation used a virtual audio sink, with no physical listener. The new optional synthetic comparison initially failed to initialize its revision names. Fixing the harness and rerunning both splits reproduced the original controls with unchanged hit counts. Logs retain the failures.

**PASS** for two local builds with identical archive hashes and SDK validation of First Signal. The [artifact record](build.json) identifies the local Web, Full, Lite and SDK build. The archive keeps the source version 0.5.0. **NOT RUN** for a new seasonal or full pack matrix, a fresh 100-generation soak, or physical MacBook and Redmi tests during this follow-up.

The downloaded file also passed all six starts in Chromium. On full Galaxy after warm-up, three alternating Node trials took 2891, 2766, 2734 ms for the previous revision and 3103, 2819, 2853 ms for pulse-1. The median increased by 87 ms (3.1%). This is a small host-specific sample with overlapping ranges. Process-wide peak RSS reached 213,044 KiB across both revisions. Run `node --expose-gc scripts/profile-v3-revisions.mjs "$galaxy" "$control" .` with the private MP3 and a checkout of a5d8ebd.

Use Node 22, Python 3.13, SciPy, NumPy, FFmpeg and Playwright 1.57 on Linux. The script arguments below assume that audio names the extracted private folder. Use the original review for control identity or reproduce it by running prepare-v3-recovery without the final --pulse flag. The private Galaxy WAV is selected locally. Keep both reviews and full replay output outside Git.

```bash
npm ci
npm run typecheck
npm test
npm run build
npm run release:local
base=$(python3 scripts/build-local-release.py --basename)
zip="artifacts/v0.5.0/$base.zip"
python3 scripts/verify-release-artifact.py "$zip" --web dist
out=$(mktemp -d)
unzip -q "$zip" -d "$out/rc"
lite="$out/rc/$base-Lite.html"
node scripts/prepare-v3-recovery.mjs "$audio" "$lite" "$out/Review.html"
node scripts/prepare-v3-recovery.mjs "$audio" "$lite" "$out/Pulse.html" --pulse
python3 scripts/reference-v3-pulse.py "$audio" "$out/Review.html" --reserve > "$out/targets.json"
node scripts/benchmark-v3-pulse.mjs "$audio" "$out/Review.html" "$out/targets.json" > "$out/timing.json"
node scripts/replay-v3-audio.mjs "$audio" "$out/replay"
# This command returns nonzero when the human thresholds fail. Keep its output.
node scripts/score-v3-audio.mjs "$audio" "$out/replay"
cp "$out/replay/scores.csv" "$out/recording-scores.csv"
node scripts/check-v3-pulse.mjs "$out"
node scripts/benchmark-v3-sensitivity.mjs "$audio" --pulse > "$out/sensitivity.json"
for split in development holdout; do
  node scripts/benchmark-v3-recovery.mjs "$split" --pulse > "$out/synth-$split.json"
done
```

For an offline audit of the committed timing results run `node scripts/check-v3-pulse.mjs`. The checker reports the human target separately from its regression assertions. See the [previous verification commands](../v3-recovery/REPORT.md) for the other controls and browser setup. Pass Pulse.html to browser-v3-recovery.cjs. The previous check-v3-recovery private replay expects recovery-1 results from the earlier checkpoint.

## Player follow-up

The local review alternates which revision plays first across the two Galaxy difficulties in the recommended order. Press M or use the marker button during playback. Return to the menu to read the approximate song time. Markers stay in the page until reload. They reflect the moment the player flagged a problem and include reaction time. They are unsuitable as exact training labels. The hosted and downloadable page SHA-256 is `bfbeec6c4b5c5150058a6eac2eaf77195edd707fe0d66f508cc4ca68b4b78bf4`. Rebuilding the wrapper reshuffles the sides.
