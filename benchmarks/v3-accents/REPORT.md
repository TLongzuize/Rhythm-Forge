# Generator V3 • accent-1

See [strike-2](../v3-bound/REPORT.md) for the current candidate, the rejected full correction and the latest validation results.

**NO-GO for Stable.** Local candidate for v0.6.0, still Experimental under ID `rf-v3`. V2 remains the default. The owner heard missing, early and late notes on MacBook in earlier versions. No human has evaluated this new build here. The changes recover specific hits on both reported tracks. The overall gain on other recordings is small, ambiguous omissions remain and changing decoder padding still changes the selected pattern.

## Scope and decision

- Main reference `1896537a1a63a50dcc47a70aebeee40d07ebe2ae`. Continued from [groove-1](../v3-groove/REPORT.md) at `4fd4d0589f2828092debdf5137e54cc8e1efa4ae`. The original owner-audio checkpoint was 81ec015.
- [Protocol](PROTOCOL.md) started at dcd46123a96019f154533bf648b526ec1f05f31d. Runtime frozen at **c377692857cfbad58ba799429da3f42003796bca**. Whole-recording evidence cfc7313. Later phase probes, audit tools, review pages and reports have no runtime effect.
- The only runtime files changed since 4fd4d05 are `src/v3/engine.js` and `src/v3/groove.js`. Keep the old revision selectable explicitly. Existing note times, offsets, chart IDs, save and replay handling are unchanged. V1 and V2 do not participate in the new pass. The local build still uses the project's v0.5.0 filename convention. It is a development build, distinct from the public release.
- The predeclared accent checks passed. Certification also needs human confirmation of the musical line, LN releases and ergonomics, credible device evidence, and acceptable behavior on differing decodes. A few extra onsets cannot establish those.

## Decisions in the engine

The original layout search could leave a hole during a fast phrase or place two weak taps around one strong attack. Reopening the global search for one event can change unrelated fingerings. The [earlier transition experiment](../v3-groove/experiment/PLAN.md) failed to transfer to full songs. On the two development excerpts insertion alone helped Galaxy Hard while exchanges were needed for Expert and the first song. We combined the operations *after* arrangement and before density detail.

1. Start with the winning groove-1 layout. Allow recovery on balanced and technical Hard/Expert at standard confidence 0.1 and density at least 1.00. Keep Easy, Normal and the lighter modes unchanged. An extra FFT or an ML runtime is unnecessary.
2. Require a prominent short spectral transient supported by a measured pulse within 12 ms or a sufficiently strong envelope within 8 ms. Use the measured time. Skip quiet ranges, phrase gaps, endpoints and already covered events.
3. Insert a tap if there is room. A much stronger pulse may replace a weak tap within 60 ms. A particularly strong attack may consolidate two weak taps on opposite sides. Protect waveform edges, independently supported taps, chords and holds. Affected notes appear in the diagnostic lineage through `replacedTimes`.
4. Rank by support and break ties by time. Space interventions at least one second apart. Choose a free finger accounting for nearby releases and the adjacent finger, favoring the displaced lane where viable. Reject edits that would exceed 18 presses in a closed second. Retain the original fingerings elsewhere. Test the final chart again after optional density detail.

## What the numbers mean

Use 22,050 Hz mono PCM from FFmpeg 7.1.5, balanced, seed 1337, confidence 0.1 and density 1.00×. V2 runs its own analysis. One head per attack time, including chords. Independently match at 10 ms and 25 ms one-to-one, maximizing matched count then minimizing absolute error. The following median and p95 are absolute ms among 25 ms matches only. A machine reference can miss an intentional fill or mark an unimportant sound. "Other" counts unmatched heads. Both generators can be musically correct on a disputed event. Flux shares spectral assumptions with V3. The second diagnostic uses agreement between two offline onset networks, with no chart input. Neither is human ground truth.

### Original player cuts

Each arrow compares groove-1 with accent-1. Galaxy uses a whole-song chart cropped after generation. The original Volatile cut uses 24 seconds of audio and zero phase override. Do not treat it as equivalent to importing the entire MP3.

| Cut | Level | Clock | ≤10 ms | ≤25 ms | Misses | Other | Median | p95 |
|---|---|---|---:|---:|---:|---:|---:|---:|
| Galaxy 3:20–3:40 | Hard | flux 170 | 156→159 | 158→161 | 12→9 | 17→17 | 3.03→3.02 | 7.16→7.03 |
| Galaxy 3:20–3:40 | Expert | flux 170 | 159→160 | 161→162 | 9→8 | 25→24 | 3.02→2.98 | 7.03→7.03 |
| Galaxy 3:20–3:40 | Hard | network 149 | 125→128 | 141→144 | 8→5 | 34→34 | 6→6 | 12→12 |
| Galaxy 3:20–3:40 | Expert | network 149 | 127→128 | 144→145 | 5→4 | 42→41 | 6→6 | 12→12 |
| Volatile 0:20–0:44 | Hard | flux 78 | 54→55 | 61→62 | 17→16 | 47→46 | 3.61→3.59 | 13.81→13.81 |
| Volatile 0:20–0:44 | Expert | flux 78 | 57→58 | 64→65 | 14→13 | 65→64 | 3.76→3.76 | 13.81→13.81 |

- On these same review charts V2 matches 77/170 on Galaxy at each upper level and 24/78 on Volatile Hard. The large V2 to V3 gap predates this change. The two reserve cuts have unchanged primary counts.
- Galaxy Hard gains 3:20.572, 3:21.572 and 3:36.371. Expert moves 3:21.820 to 3:21.773. Hard still misses an event near 3:36.77 on both estimates. Several peaks near 3:37 are missing only on the spectral estimate. There is no basis to force every peak into the chart.
- The median signed difference in Galaxy is +2.89 ms against flux and −6 ms against the networks, for both upper levels. Applying a single offset based on one of those signs would bias the other. On Hard one matched flux head is early by over 10 ms and one is late. Those counts exclude unmatched heads and output latency.
- On full Volatile, two flanking taps near 30.546 and 30.651 s become one at 30.600 s. The same 20–44 s window from the full chart improves 57→58 and 58→59 of 78. Both p95 values are 15.90 ms on the candidate. Full-chart network matches are 52/64 and 54/64. This is still a weaker result than the standalone clip.

[Original heads and misses](timing.json) · [688 paired and control scores](comparison.csv) · [Full Volatile](volatile.json) · [Browser MP3 measurements](media/)

### Full recordings and transfer

Fourteen recordings, 107 consecutive windows including tails, four difficulties, three generators and two clocks give [2,568 measurements](windows.csv). [Inputs to scoring](outputs/) and [target times](references/) contain hashes and timing data. The 24 s windows have separate boundaries from the player excerpts. Pooling below sums Hard and Expert counts before computing F1. This gives longer and denser songs more weight.

| Recordings | Clock | V2 matches | groove-1 | accent-1 | Total targets | Paired V3 F1 |
|---|---|---:|---:|---:|---:|---:|
| Two development | flux | 1,929 | 4,732 | 4,759 | 5,400 | 73.83→74.16% |
| Two development | network | 2,032 | 4,895 | 4,915 | 5,340 | 76.73→76.95% |
| Twelve transfer | flux | 8,250 | 13,627 | 13,660 | 18,238 | 73.96→74.09% |
| Twelve transfer | network | 8,194 | 13,130 | 13,157 | 14,838 | 78.51→78.62% |

- Galaxy Hard/Expert gain 9/4 net flux and 8/3 network matches over the whole song. Volatile gains 8/6 and 5/4. Jointly, 27 of 28 new times match flux and 20 match the networks.
- The two transfer groups were reserved until this implementation froze. Six winter recordings have 26 new times, 12 removed, 24 new flux matches and +20 net network matches. Six owner inputs have 10 new, two removed, nine new flux matches and +7 net network. Four transfer tracks have no changes. On all twelve together the strict net gains are 33 and 24. These tracks are now regression data.
- [Per-event audit](changes.csv) distinguishes supported additions from lost reference events. One previous network match disappears on Holiday Weasel Hard at 23.068 s, another on Unity Hard at 29.877 s. Unity still gains five on balance. Holiday Weasel loses one. On the earlier six-song transfer test, Hard mean and worst F1 deltas are +0.02 and −0.59 percentage points. Expert is unchanged. See [summary by track](overview.csv).
- The wider private replay covers 29 recordings and 232 charts with 184 [scored rows](recording-scores.csv) on 23 recordings. V2 was cached with source, PCM and notes checks for this pass. The separate fourteen-recording study was repeated from scratch without a cache, reproducing all output files byte for byte. The existing Expert annotation check is unchanged at 153/169 detected and 153/166 annotated. These known clips do not provide new human validation.

### Ergonomics and determinism

The fourteen-recording study asserts byte-identical Easy/Normal notes and exact retention of all holds against groove-1. No added adjacent same-lane jack at ≤200 ms in the aggregate check for any chart. Validate collisions and release conflicts separately. Geometry uses distinct head times, chord widths, hand switches between singles, rests of at least 600 ms and overlapping four-head runs at ≤180 ms spacing. A handstream window here needs a chord at least three keys wide.

| Whole track | Level | Heads | Holds | Chords | Jacks | Hand switches | Stream windows | Rests | Peak keys/s |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Galaxy | Easy | 982 | 68 | 0 | 0 | 947 | 0 | 125 | 5 |
| Galaxy | Normal | 1,288 | 70 | 189 | 0 | 847 | 2 | 73 | 7 |
| Galaxy | Hard | 2,745 | 71 | 432 | 8 | 1,656 | 837 | 13 | 15 |
| Galaxy | Expert | 3,059 | 72 | 610 | 68 | 1,456 | 885 | 12 | 17 |
| Volatile | Hard | 754 | 18 | 151 | 11 | 325 | 36 | 4 | 11 |
| Volatile | Expert | 876 | 20 | 191 | 27 | 350 | 59 | 4 | 13 |

No qualifying handstream windows in these examples. Hard and Expert differ in transitions and repeated fingers as well as counts. The extra jacks on Expert are a concern for fatigue. A peak bound alone says little about that experience. The new pass affects single attacks only. It offers no new evidence for LN enjoyment.

- [Density](density.csv) covers both full recordings, two seeds, compact and standard resources, balanced and technical modes, three densities and four levels. 192 valid charts. Traced and untraced results match. Recovery is inactive at 0.55. All Hard and Expert key/time pairs from 1.00 survive 1.45. A lighter density may still be awkward. For example Galaxy Expert has 81–93 adjacent jacks at 0.55 across these settings versus 58–68 at 1.00.
- The separate stress script produced 96 sets / 384 charts including a 600 s repeated fixture. The 432 sensitivity rows, synthetic development and holdout tests, pitch bends, sustained motion and paired recording limits passed. Effects, source types, revision, seed, resource class and generation context all matter when reproducing a discrepancy.

### Why we kept the existing audio origin

[Phase challenge](phase.csv) adds 0, 44, 88, 132 or 553 samples then removes the known padding from measured times. Minimum F1 against the unshifted chart at 25 ms is 0.9396 Hard and 0.9305 Expert on Galaxy. Volatile falls to 0.7200 and 0.6752. Identical input is deterministic. Very similar input can select a different sequence because frame boundaries affect peaks and the whole phrase search. The worst paired decline from groove-1 against an external clock was 0.26 percentage points. That small change does not resolve the larger sensitivity shared by both versions.

We kept both proposed fixes out of the game. The offline experiments used both development recordings and all six winter tracks. Each one failed the vetoes in the protocol.

- [Fixed RMS](origin.json) gave a consistent landmark under digital padding alone, but a 0.7× gain change moved Mary Christmas by 3,279 samples. Strict network matches fell from 8,562 to 8,499.
- [Relative peak](relative.json) preserves every source sample and normalizes to local level. A boundary crossing moved the effective analysis origin by 882 samples on four recordings. Strict flux matches increased from 8,956 to 9,009 while strict network matches fell to 8,513. The largest F1 loss was 4.45 points on Up on a Housetop.
- Future work should isolate feature stability from path selection. Use a new blind group before choosing a remedy. Never compensate for a decoding discrepancy by moving saved chart or replay events globally.

## Product checks

UI import of the original MP3s exercised each browser's own decoding and the actual worker. Times below are single Cloud measurements under concurrent load, including UI work. The two counts are matches on Hard and Expert against flux in the decoded clock. WebKit's measured 553 sample difference is about 25.1 ms on the analysis clock. Results below use the measured alignment. This is not a measurement of headphone, display or touch delay.

| Browser | Galaxy elapsed | Galaxy matches / 170 | Volatile elapsed | Volatile matches / 78 |
|---|---:|---:|---:|---:|
| Chromium | 12.11 s | 164 / 163 | 4.79 s | 58 / 58 |
| Firefox | 10.72 s | 160 / 162 | 5.23 s | 58 / 58 |
| WebKit | 23.09 s | 161 / 161 | 14.49 s | 57 / 58 |
| Chromium 3× CPU throttle, 4 logical cores | 12.02 s | 164 / 163 | NOT RUN | — |

CPU throttling affects the browser target and may not limit all worker activity. The throttled and WebKit runs used the compact path. The short synthetic Chromium Web run took 1.056 s at ×1, 4.133 s warm at ×10 and 40.493 s warm at ×100. Cancellation at 78% preserved earlier saved charts. This is not an estimate for 100 full-length songs.

### Resource and playback checks

- [Alternating full Galaxy profile](profile.txt), three warmed trials per revision on this four-vCPU Linux host. Median analysis plus four levels went from 3,828 to 3,785 ms. The paired ranges overlap substantially (3,542–4,120 and 3,467–4,179 ms). There is no convincing evidence of a speedup or a material slowdown. Peak RSS reached 209,484 KiB across both revisions in one process. Each revision produced a stable hash throughout.
- A separate Chromium session generated 101 times with the Signal Shift fixture. One decode, 100 cached analyses, 101 worker terminations. First run 984 ms, median warm 171 ms. Post-GC JS heap 14,713,824→14,948,676 bytes, one document and 60 listeners at both ends. This measures retained renderer state. Native decoders and worker peaks are outside the heap samples. The separate 600 s stress process peaked at 260,464 KiB.
- On 390×844 touch emulation with 4× CPU slowdown, the first Signal Shift and Volatile generations took 1,155 and 3,749 ms. Maximum drift of a 50 ms timer reached 429 and 161 ms respectively. A mobile hitch remains possible. This is a responsiveness warning. It does not measure touchscreen delay on a Redmi.

### Validation ledger

All runs used temporary profiles and local artifacts. [Exit codes](browser-status.txt) retain failed attempts as well as repeats. The external evidence archive includes underlying logs. Zero means success. No click timeout was extended and no failing assertion was removed.

| Check | Status | Scope |
|---|---|---|
| Install, syntax and unit | PASS | npm ci, typecheck, 306/306 tests |
| Release and SDK | PASS | Web, Full, Lite, SDK and First Signal. Two local builds and a clean archive rebuild from c377692 produced identical [SHA-256 and manifests](build.json). Lunar rebuilt and validated separately |
| V3 Web, Lite, Full | PASS 9/9 | Chromium, Firefox and WebKit. V2 default, import, generation, progress, cancellation, density restoration, save and reload, keyboard play and replay. Malformed audio and silence retain existing charts. Batch ×10/×100 only on Chromium Web |
| Dashboard | PASS | Chromium Web, including the live demo input, HUD, workers and IndexedDB |
| Native MP3 runs | PASS 7/7 | Both titles on three browser engines plus throttled Galaxy |
| Review player | PASS | Eight starts in each browser. Mobile emulation in Chromium, desktop elsewhere |
| Listening tool | FAIL in initial harness, PASS after correcting the harness | The first test assumed menu order equaled generator index. Explicit values fixed this. All five contexts, four overlays plus dry audio were verified at sample resolution in all three browsers. Invalid local file rejected, no HTTP requests |
| Pack lifecycle | FAIL then PASS | WebKit Lite timed out on Skip intro and Full at DOMContentLoaded (9 s). Unchanged isolated repeat passed Web, Lite and Full. Chromium and Firefox passed first time |
| Offline mid-hold | FAIL then PASS | WebKit Lite timed out waiting for demo playback (15 s). Isolated repeat passed. All six combinations exercised pause, resize, rejected play, resume, blur and related checks |
| Seasonal isolation and theme | PASS 18/18 | Three engines, three editions and two suites |
| Human preference and physical devices | NOT RUN | No current MacBook or Redmi verdict, physical latency, speaker or long-session comfort measurement |

### Failure analysis

**Recovered-key test.** Chromium No Fail played only the three restored Galaxy Hard taps with scripted keyboard input. The first listener was bound before the final iframe document loaded and logged no keys. Binding after launch fixed capture. In a loaded run the browser received the first press 29.35 ms late. The saved error of +35.20 ms exceeded the 25 ms test bound even though the game awarded MARVELOUS. On an isolated repeat the same bound passed. Saved errors were +8.93, +4.85 and +12.33 ms, correct lanes J/K/D, normal input with autoplay off. IndexedDB stored 189 events. All other notes were deliberately ignored. Watching replay reproduced the live score of 575 and 1.59% accuracy. These input errors include automation scheduling and are separate from audio-to-chart error.

**Linux WebKit.** Full Lunar is unreliable here. The initial run saw Start now detach during the click. A solo run reached Skip intro but never reached actionability in 25 s. An observed run reached DOMContentLoaded at 7.18 s and one frame at 7.29 s. Both frame and 1.5 s timer observations then stopped while the page was visible. Another ordinary solo run lost Start now. The loader auto-starts at 10 s, which can remove the button. This explains a detached locator but does not identify what held up rendering. In a paired observation, both previous and current binaries passed with real clicks and pause/resume. Full navigation cost alone does not explain a timer stall after the document became interactive.

**Independent media stress.** An extra WebKit media test hung during the direct comparison arm at index 1 while switching from MP3 to WAV. An inspection of that test process found the main thread waiting in a mutex under GStreamer pad activation/state changes and the MPEG parser waiting during a synchronous bus message. The test renderer was stopped after it stopped making progress. The direct arm does not call the corrective installer. The unchanged isolated rerun passed 24/24 corrected starts, with 23/24 for direct assignment. A Node-side 20 s limit per evaluation now identifies a stalled arm and index even when browser timers stop. All assertions and the original polling windows remain. This stall is evidence for a native media problem on Linux WPE. We cannot establish that it caused every product timeout or that Safari behaves the same way.

**Final controls.** The paired Full Lunar run without instrumentation also passed both binaries. Across all six current Full WebKit Lunar attempts there were four failures and two passes, including one pass with the observer. The other eight Lunar combinations passed. Intermittent WebKit failures remain open for certification. The bounded WAV run completed all 48 starts successfully. No physical hardware or hosted GitHub Actions run was performed. The check against an officially approved release SHA was inapplicable to this local candidate.

## Listening and playing

All three pages open directly offline. Play uses the built Lite player with randomized sides. For a blind comparison, use Play before opening Hear. Cues in the diagnostics can reveal the answer. Use the same device, controls, speed, volume and offset for each pair.

1. In Play, pair 1 is Volatile Reaction Hard. Pairs 2 and 3 use a local Galaxy Collapse MP3 matching the test original or the previously prepared matching WAV. No upload or internet request is required. Pair 2 is Hard and pair 3 Expert, with the same 3:20–3:40 excerpt. Pair 4 is Dance of the Sugar Plum Fairy Expert. Use the order A/B, B/A, A/B, B/A. Start with the two Galaxy pairs if time is short. Mark any early, late or missing attack using the timestamp control. The earlier votes are not transferable to these randomized sides.
2. Judge rhythm, pattern flow, LN release and preference independently. Use N/A when there is no relevant hold. A tie is valid. Note whether an empty beat is a deliberate rest or a sound you wanted to play. A physical MacBook and Redmi run remain open. No repeat tests have been requested per engineering checkpoint.
3. In Hear choose the same excerpt, select a changed time and switch between dry music, V2, groove-1, accent-1 or the reference. The two-second mix schedules audio and clicks in the same PCM buffer. Each chord clicks once. Slower playback lowers pitch. Use Timing for a silent view. Volatile can be examined with full-song or excerpt generation. The audio snippets include credits. Neither the owner MP3 nor Galaxy PCM is embedded.

## Reproduction

Use Node 22 (tested 22.24.0), Python 3.13.5, FFmpeg 7.1.5, Playwright Core 1.57 and its browsers. Linux needs a working audio backend for real media clocks. These are the local commands, with private file locations supplied by the tester. Never put owner recordings or research model files into Git, the SDK or a product archive. Review pages are written once to new paths. Browser tests use temporary profiles.

~~~sh
npm ci
npm run typecheck
npm test
npm run build
npm run release:local
name=$(python3 scripts/build-local-release.py --basename)
tmp=$(mktemp -d)
zip="artifacts/v0.5.0/$name.zip"
python3 scripts/verify-release-artifact.py "$zip" --web dist > "$tmp/build.json"
cmp "$tmp/build.json" benchmarks/v3-accents/build.json
unzip -q "$zip" -d "$tmp/rc"
node "$tmp/rc/SDK/scripts/rfpack.mjs" validate "$tmp/rc/First-Signal.rfpack"
node scripts/check-v3-groove.mjs
node scripts/check-v3-groove.mjs --accent
node scripts/report-v3-accents.mjs
node scripts/benchmark-v3-acceptance.mjs "$tmp/controls"
node scripts/stress-v3.mjs "$tmp/controls/Signal-Shift.wav"
node scripts/benchmark-v3-transfer.mjs --accent
node scripts/benchmark-v3-transfer.mjs --volatile --accent
node scripts/benchmark-v3-bends.mjs --accent
for split in development reserve; do
  node scripts/benchmark-v3-intonation.mjs "$split" --accent
done
for split in development holdout; do
  node scripts/benchmark-v3-recovery.mjs "$split" --accent
done
~~~

The stored audit commands require no private audio. For public recordings alone, omit the private folder when regenerating charts and compare the resulting seven files with the same names in `outputs/`. For the full test set supply `audio` as the local folder described in the [previous report](../v3-groove/REPORT.md), including the prepared WAV. Set `galaxy` to the exact source MP3 path. Set `previousTree` to an extracted source tree of 4fd4d05. The optional second reference uses 44,100 Hz signed 16-bit audio, independent CNN and RNN peak estimates within 20 ms, and the separate Python 3.12 madmom environment documented there. Research weights are restricted and never needed for production.

~~~sh
node scripts/benchmark-v3-accents.mjs "$tmp/charts" "$audio"
diff -qr "$tmp/charts" benchmarks/v3-accents/outputs
node scripts/report-v3-accents.mjs "$tmp/charts" "$tmp"
node scripts/check-v3-accent-density.mjs "$audio" > "$tmp/density.csv"
node scripts/benchmark-v3-phase.mjs "$audio" > "$tmp/phase.csv"
node scripts/experiment-v3-origin.mjs "$audio" > "$tmp/origin.json"
node scripts/experiment-v3-origin.mjs "$audio" --relative > "$tmp/relative.json"
node scripts/replay-v3-audio.mjs "$audio" "$tmp/replay"
node scripts/score-v3-audio.mjs "$audio" "$tmp/replay"
node scripts/benchmark-v3-sensitivity.mjs "$audio" --accent
node --expose-gc scripts/profile-v3-revisions.mjs "$galaxy" "$previousTree" .
node scripts/prepare-v3-recovery.mjs "$audio" "$tmp/rc/$name-Lite.html" "$tmp/Before.html" --groove
node scripts/benchmark-v3-pulse.mjs "$audio" "$tmp/Before.html" benchmarks/v3-pulse/targets.json --accent
node scripts/prepare-v3-recovery.mjs "$audio" "$tmp/rc/$name-Lite.html" "$tmp/Play.html" --accent
node scripts/render-v3-groove.mjs "$tmp/Play.html" "$tmp/Timing.html"
node scripts/render-v3-groove.mjs "$tmp/Play.html" "$tmp/Hear.html" --listen
node scripts/browser-v3-accents.cjs "$tmp/Play.html" "$audio/rc-playtest/galaxy.wav"
~~~

To regenerate the independent references, run `python3 scripts/reference-v3-accents.py flux "$tmp/refs" --audio "$audio"` and repeat with `network` in the isolated research environment. Match source SHA before comparing. To exercise the product, serve the extracted Web directory on loopback and assign the local base URL to `url`. Use the environment setup for the SDK, packs and seasonal matrices in `.github/workflows/verify-release.yml`. Follow its sequential test order on CPU-constrained runners.

~~~sh
RHYTHM_FORGE_URL="$url" npm run browser:test
wav="$tmp/controls/Signal-Shift.wav"
for browser in chromium firefox webkit; do
  batch=
  layout=desktop
  if [ "$browser" = chromium ]; then batch=batch; layout=mobile; fi
  node scripts/browser-v3-acceptance.cjs "$browser" "$url" "$wav" $batch
  for edition in Full Lite; do
    node scripts/browser-v3-acceptance.cjs "$browser" "file://$tmp/rc/$name-$edition.html" "$wav"
  done
  node scripts/browser-v3-decoding.cjs "$browser" "$url" "$audio" volatile
  node scripts/browser-v3-decoding.cjs "$browser" "$url" "$audio" standard
  node scripts/browser-v3-recovery.cjs "$browser" "file://$tmp/Play.html" "$audio/rc-playtest/galaxy.wav" "$layout" "$galaxy"
  node scripts/browser-v3-listen.cjs "$browser" "$tmp/Hear.html" "$galaxy" "$audio/rc-playtest/galaxy.wav"
done
node scripts/browser-v3-decoding.cjs chromium "$url" "$audio" throttled
RF_V3_SESSION=1 node scripts/profile-v3.cjs "$url" "$wav"
RF_V3_COMPACT=1 node scripts/profile-v3.cjs "$url" "$wav" public/winter/volatile-reaction.mp3
node scripts/browser-v3-wave.cjs
node scripts/browser-v050-packs.cjs chromium firefox webkit
for edition in Full Lite; do
  node scripts/browser-v040-playback.cjs "$tmp/rc/$name-$edition.html" regression chromium firefox webkit
done
~~~
