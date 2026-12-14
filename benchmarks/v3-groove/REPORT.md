# Generator V3 • groove-1

See [accent-1](../v3-accents/REPORT.md) for the next revision, additional whole-song checks, player diagnostics and the current certification decision.

**NO-GO for Stable.** This is a local v0.6 development candidate. Keep V3 Experimental, ID rf-v3, V2 default. No changes to V1/V2 to improve these comparisons. The public product manifest still says v0.5.0. Do not use this archive to identify the published v0.5.0 build.

## Checkpoints and scope

- Original main reference 1896537a1a63a50dcc47a70aebeee40d07ebe2ae, prior owner-audio checkpoint 81ec015. Earlier [pulse](../v3-pulse/REPORT.md) and [intonation](../v3-intonation/REPORT.md) reports cover the previous generators and the MP3 duration repair.
- Runtime baseline 36da37f9e6cede1bcb1998ad7e7bae6cd57aa0ac. [Protocol](PROTOCOL.md) frozen at d5f6a318b3c71e2e1292987d7d77bf3deb34bbcf. Implementation 239600fa06099120052c741998049a11d25e179b, chart freeze 1eaa2410c2831611fe09665b12a504a9692f1fce.
- Independent offline scoring 149e11c, local review ac00225, separate rejected Hard transition experiment 152ffc8 and 2e97fc1. MP3 seek correction f07fe252fb577717739e82102c91d9c027658099 and URL recovery 375b32f91dc8f5f75d1dfa59dbecf6922356ed63. The [final package](build.json) comes from the latter. Runtime changes after the chart freeze concern imported V3 MP3 playback and loader cleanup.

## Engine design and failed experiments

The owner reported missing attacks and both early and late notes in Volatile Reaction and Galaxy Collapse. These are aggregate observations on previous builds. There are no human timestamps establishing which instrument should lead or validating this build.

1. The 16 ms spectral comparison for stable sustains can locate the rise of an entire chord. In mixed music a second attack may occur inside it. In src/v3/sustain.js, reuse the rolling short FFTs to compute the positive change of log magnitude between successive 8 ms frames. src/v3/groove.js searches for prominent local maxima relative to the median of up to 65 frames, requiring an active background. A parabola refines each peak around the midpoint of the frame pair. No additional FFT bank or stored spectrogram.
2. In src/v3/composer.js, run after guidePulse and guideLines and before the phrase optimizer. Only the nearest existing candidate is eligible. Require a measured pulse cue within 240 ms. Keep 8 ms proximity untouched. Never move more than 44 ms. Reject rests, reliable waveform edges, sustain evidence and poorly supported fast or offbeat shifts. Attribute each shift in the diagnostic trace. This pass can change which path wins, so chart size can change even though no empty subdivision is filled directly.
3. The new policy applies to Hard and Expert in balanced and technical modes at the standard confidence setting. An explicit intonation-1 request bypasses it. Easy and Normal are controls. Audio analysis, chart generation and the playback clock are distinct stages. Preserve the explicit version chain when adding a new policy. Do not adjust the saved offset or reinterpret old note times in response to a decoder issue.

A periodic-only guide improved Volatile Hard by three strict matches, below the five required. Removing local pulse constraints reduced Galaxy Hard from 155 to 153 strict flux matches and from 141 to 136 standard network matches. The first guarded proposal kept 43/43 noisy plucks but moved three early by 8–9 ms. Its p95 increased from 1 to 8 ms. Protecting confident waveform edges restored the level checks. The later [Hard transition experiment](experiment/PLAN.md) recovered three additional Galaxy hits in the selected clip. It failed on whole recordings and is absent from the runtime. These results argue for independent attack evidence before allowing denser runs.

## How to read the scores

Balanced, seed 1337, density 1.00×, minimum confidence 0.1. V2 uses its own analyzer. All primary reference runs use 22,050 Hz mono FFmpeg PCM, identical between generators for a given task. Match unique attack times in chronological order, maximizing the one-to-one count then minimizing absolute error. Recompute separately at 10 ms (strict) and 25 ms (standard). Median and p95 are absolute ms among standard matches only. Unmatched heads can be intentional fills. Machine peaks can be ordinary changes of timbre. These are not labels of mandatory musical events.

[Comparison CSV](comparison.csv) has 688 rows with misses, other heads, signed median, p95, early/late counts and, for full-song windows, pattern counts. [Original times](timing.json), [whole Volatile](volatile.json), [transfer](transfer.json), [network estimates](networks.json), [recording scores](recording-scores.csv), [pattern summary](patterns.csv) and [generated controls](acceptance.json) preserve different views of the evidence.

### Original review

Old → new compares intonation-1 with groove-1. Volatile uses a standalone 24 s clip with phase override zero. Galaxy uses whole-song generation before cropping. An excerpt and a whole song can yield different charts.

| Sound and difficulty | Reference | Strict | Standard | Missed | Other heads | Median | p95 |
|---|---|---:|---:|---:|---:|---:|---:|
| Volatile 0:20–0:44 H | flux 78 | 48→54 | 57→61 | 21→17 | 50→47 | 4.25→3.61 | 21.58→13.81 |
| Volatile 0:20–0:44 E | flux 78 | 51→57 | 61→64 | 17→14 | 69→65 | 4.72→3.76 | 17.71→13.81 |
| Galaxy 3:20–3:40 H | flux 170 | 155→156 | 158→158 | 12→12 | 17→17 | 3.07→3.03 | 7.34→7.16 |
| Galaxy 3:20–3:40 E | flux 170 | 158→159 | 161→161 | 9→9 | 25→25 | 3.02→3.02 | 7.16→7.03 |
| Galaxy 3:20–3:40 H | network 149 | 125→125 | 141→141 | 8→8 | 34→34 | 6→6 | 12→12 |
| Galaxy 3:20–3:40 E | network 149 | 127→127 | 144→144 | 5→5 | 42→42 | 6→6 | 12→12 |
| Volatile 1:20–1:44 H | flux 88 | 58→62 | 67→69 | 21→19 | 52→51 | 5.21→4.20 | 19.29→20.69 |
| Volatile 1:20–1:44 E | flux 88 | 58→62 | 69→70 | 19→18 | 69→67 | 5.21→4.05 | 19.29→20.69 |
| Galaxy 5:00–5:20 H | flux 103 | 89→89 | 97→97 | 6→6 | 34→34 | 2→2 | 11.55→11.55 |
| Galaxy 5:00–5:20 E | flux 103 | 90→90 | 98→98 | 5→5 | 42→42 | 2→2 | 11.55→11.55 |

Against the primary Galaxy network reference, 16 Hard and 17 Expert matches are over 10 ms early. None are over 10 ms late. Against flux the signed medians are approximately +3 ms, versus −6 ms for the networks. A single offset cannot explain all observations. Hard skips candidates near 200.569 and 216.772 s during phrase selection. Near 217.498 s the minimum spacing policy intervenes. A missed reference need not mean the detector was silent.

Generating from the entire Volatile recording changes the scale of the gain. At 0:20–0:44, Hard strict counts for V2 / prior V3 / new V3 are 11 / 44 / 49 and standard counts 32 / 56 / 57. Expert strict counts are 10 / 46 / 50 and standard 30 / 58 / 58. Both new p95 values are 15.90 ms versus 20.23 previously. The independent network diagnostic improves Hard from 50 to 51 of 64. Some timing tails at 1:20–1:44 get worse. This is a local improvement with residual misses.

### Locked six-song transfer and adversarial cross-checks

The [initial protocol](PROTOCOL.md) fixed two 24 s windows per track at 32 and 64 s. The tracks were withheld from this refinement, although some were used in older project tests. No optimization used these results. All Easy/Normal heads are identical across the V3 revisions. Counts below are V2 / prior V3 / new V3.

| Diagnostic | Hard strict | Hard standard | Expert strict | Expert standard |
|---|---:|---:|---:|---:|
| Original flux, 1626 | 85 / 855 / 886 | 685 / 990 / 994 | 93 / 869 / 905 | 701 / 1016 / 1024 |
| RNN and CNN, 978 | 301 / 824 / 828 | 608 / 909 / 911 | 307 / 838 / 844 | 618 / 929 / 931 |
| Both clocks, 810 | 69 / 721 / 730 | 543 / 775 / 777 | 74 / 725 / 736 | 550 / 782 / 785 |
| Other-five offset, 1626 | 572 / 867 / 885 | 705 / 990 / 996 | 578 / 883 / 907 | 718 / 1017 / 1026 |

- Mean standard flux F1 rises only 0.24 percentage points Hard and 0.36 Expert. No individual window loses F1 on this diagnostic. Mountain Emperor accounts for 26 of 31 and 31 of 36 additional strict hits. In its first window the network strict count actually falls from 86 to 84 on Hard. The original flux method shares log spectral differences with the implementation. The network result is stronger evidence against a large generalized gain.
- Reawakening accounts for 385 flux peaks but only 10 peaks agreed on by both models. Hard matches 16 of 385 and 8 of 10. Neither clock establishes which events a person would want. The intersection selects easier events by design.
- The last row is a diagnostic after seeing unexpectedly late V2 scores. Use the median signed standard error on the other five recordings to correct the tested song. This greatly reduces the apparent V2 deficit. It changes no in-game behavior or original scores.
- Across these windows Hard short same-lane repeats change from 2 to 1, chords 400 to 404, peak keys per second 14 to 15. Expert changes from 75 to 73, 456 to 459 and 16 to 16. Jacks here count adjacent groups sharing a lane within 200 ms. Stream counters use overlapping four-head windows. The measurements omit holds begun before a cut. See scripts/v3-geometry.mjs for definitions.
- Galaxy at 3:20 has 175/186 heads and 186/209 keys on H/E. Chords rise from 11 to 23, alternating single-key hand switches fall from 148 to 124, and the peak rises from 13 to 15. There are no holds or handstreams in this cut. More simultaneous presses can raise load even when the timings agree. This clip cannot validate LN quality.

### Regression evidence

The established generated acceptance fixture gives 388/388 required hits with zero outside for V3 and 239/388 with 93 outside for V2. NEON CIRCUIT has 96 heads at each level, 0/24/35/48 chords and 95/45/11/0 hand switches from Easy through Expert. It demonstrates distinct patterns, not a human difficulty rating. All 432 sensitivity rows, pitch motion, bends, recovery controls, two contour splits and level checks passed. The 96 stress settings span two resource classes and four levels each. Three shorter signals use five modes, and the 600 s loop uses balanced.

Private replay covered 29 recordings with 232 charts, 23 scored inputs and 184 rows. The V2 cache used verified source hashes. Tracing did not change the chart. The historical four human-annotated clips give Expert 153/169 detected and 153/166 annotated, or 90.53% precision and 92.17% recall. They were already known. The eight development clips give 249/354 and 249/302. Pop1 loses one hit on each upper level, the largest paired F1 drop being 2.94 points on Hard. Abnormal also loses one per upper level. Rock1 gains two per upper level and Techno2 trades a Hard loss for an Expert gain. Existing per-window and grouped regression bounds pass. The aggregate 90% gate is not evidence of equivalent precision on new songs.

## Playback defects and scope

An accurate decoded duration did not guarantee an accurate seek. On Playwright Linux WebKit, original Volatile MP3 playback after seeking to 20 s sometimes showed a −187 to −190 ms difference between the media clock and the waveform identified in a virtual PulseAudio sink. The same recording rendered as 22,050 Hz PCM showed +16 to +20 ms. At 80 s the corresponding comparison was about −60 ms versus +18 to +19 ms. Firefox on Linux also had variable offsets with both media types. Converting every platform would incur extra memory and loading cost without a demonstrated general benefit.

- For V3 local MP3 imports only, use the existing temporary WAV conversion on Linux WebKit even when duration agrees. Detect this backend through the reported Linux platform and Apple vendor. Its UA alone mimics Safari on macOS. Vendor and platform can be spoofed or reduced, so this is a limited workaround. Native Safari on Apple hardware was not measured. Other platforms keep the existing fallback for missing or inconsistent duration.
- src/v3/client.js serializes native decoding. src/v3/playback.js bounds decoded audio at 80 or 160 MiB by resource class and limits input to 32 MiB for repair. Longer songs may use 22,050 Hz. Memory also includes the source and temporary WAV. On this session's WebKit the two temporary files are 29,173,292 and 35,907,884 bytes. A failed conversion retains the original and shows a warning. Stored MP3s, IDs, chart times and saved replay data are unaffected.
- Separate defect during preload. On the first correction build, Volatile at 40 s and Galaxy at 330 s each failed once before reporting metadata. A longer Volatile repeat succeeded. Diagnostic trials on identical valid PCM showed network state 3 and MEDIA_ERR_SRC_NOT_SUPPORTED. Linux GStreamer logged a RIFF header mismatch. Both the block-based Blob and a flattened single Blob had 4 failures in 18 stress opens. That rules out flattening as a reliable fix. The reason that the backend sometimes reads a different header remains uncertain.
- The final loader reuses the same WAV bytes with a fresh object URL only after an explicit decode or unsupported-source error on this backend. The limit is four attempts in total. The caller releases the preceding temporary URL. A changed source or aborted loader stops retries. Failure returns to the original file with a warning. The paired wave probe uses the same decoded PCM for direct and guarded opens and checks metadata, not gameplay.
- Never subtract 553 samples in chart code. That is the measured 22,050 Hz WebKit decoder origin relative to FFmpeg on these two MP3s. Compare raw and decoded-clock diagnostics separately. The clock monitor checks a virtual Linux sink, not speaker, Bluetooth, display or input latency. Repeated musical patterns can produce false correlation matches. Low-correlation results stay unscored.

## Human review package

Open Play.html locally. Pairs 1 and 4 contain two licensed Kevin MacLeod excerpts with credits and licenses in the file. Pair 1 is Volatile Hard and pair 4 is Sugar Plum Expert. Pairs 2 and 3 are Galaxy Hard and Expert, using the owner's original MP3 or matching 22.2 s WAV. No private recording is embedded. The checksummed MP3 stays local. Three low-resolution energy envelopes locate the decoder origin. They must agree within 11 samples. The excerpt has 1.2 s lead-in before 3:20 and the playable window ends at 3:40. The WAV fallback works if the MP3 decoder does not align.

Play A then B on pairs 1 and 3, B then A on pairs 2 and 4. Keep 1× speed and the same device, offset and output route. Press M or the marker button for missed sounds or confusing timing. A marker records the time of the press, not the exact sound that caused it. Select A, B or a tie. Add device, browser and comments on timing, emphasis, fingers and holds. Collect the text before closing. Nothing is submitted. Reveal the key only after voting. The order is random per generated file. Earlier letter choices do not identify these takes. The diagnostic Timing.html contains no music and should be used after the blind review.

Do not require the owner to test each checkpoint. The remaining human question is whether the changes improve real perception, especially the first and last rapid groups of Galaxy and the competing percussion in Volatile. No human performance of this review, physical Redmi Note 14 or physical Intel MacBook Pro result was recorded here.

On the final build the [Volatile probe](media/media-webkit.jsonl) identified all 12 corrected windows within +15.71 to +21.14 ms. The [Galaxy probe](media/galaxy-webkit.jsonl) identified all 12 within +18.33 to +20.05 ms at seeks 0, 200, 216 and 330 s. Volatile at 0 and Galaxy at 330 required two source attempts. These are three related waveform comparisons per seek, not 24 independent starts. The [earlier WebKit](media/control-webkit.jsonl) and [Firefox](media/control-firefox.jsonl) controls include all observations with repair disabled and with an extra decoded WAV, including failures. The nominal 100 ms monitor bound detects gross seek failures. It is too loose to be a musical timing target.

A separate [paired startup test](media/wave-starts.jsonl) on 375b32f gave 21/24 direct starts and 24/24 guarded starts, three of which took a second URL. A failed direct attempt does not measure a player hit. The finite sample cannot establish zero failure risk.

### Live UI, full MP3s

These are single runs during concurrent Linux Cloud tests, with the saved chart opened in the game after canceling the loader once. The start column includes UI work and countdown, and measures the time to advancing media. Standard and compact are the game's resource classes. The compact Chromium run uses simulated 3× CPU throttling and four reported cores. Numbers alone cannot separate differences in native decoding, resource class and contention. See [all clocks and per-difficulty rows](media).

| Recording and browser | Class | Generation ms | Start ms | Raw flux H/E | In decoded clock H/E |
|---|---|---:|---:|---:|---:|
| Volatile Chromium | standard | 4793 | 4958 | 57/57 | 57/57 |
| Volatile Firefox | standard | 4642 | 4715 | 57/57 | 57/57 |
| Volatile WebKit | compact | 11116 | 8248 | 23/23 | 57/58 |
| Galaxy Chromium | standard | 7285 | 4369 | 163/163 | 163/163 |
| Galaxy Firefox | standard | 10710 | 4807 | 157/162 | 157/162 |
| Galaxy WebKit | compact | 26730 | 12646 | 15/15 | 160/161 |
| Galaxy Chromium throttled | compact | 11026 | 4839 | 163/163 | 163/163 |

Flux denominators are 78 and 170 for each difficulty respectively. Decoded clock subtracts the separately measured delay of the browser PCM relative to FFmpeg. There is no fitted offset or timing change to chart files. The large WebKit gap in the raw columns illustrates why testing the waveform actually played matters.

### Runtime, loading and retention

Chromium Web generated the four difficulties in 1642 ms on Signal Shift. The warm ×10 and ×100 batches took 3965 and 38145 ms respectively during concurrent QA. Cancellation at 78% preserved saved content. The standard UI suite checks intermediate progress, corrupt and silent inputs, density and restoration, quiet source change, load after reload, keyboard gameplay and replay in the first rest. These runs are limited in duration. They do not guarantee identical full-song results at every hold release.

The chart-freeze build, before the Linux MP3 loader changes, ran a separate 101-generation Chromium session with one decode and 100 cache hits. All 101 workers terminated. Warm median was 338 ms, p95 746 ms. Forced-GC renderer JS heap went from 14,713,896 to 14,952,556 bytes, documents stayed at one and listeners at 60. The measured renderer heap excludes peak worker and decoder memory. On a 390×844 emulation at 4× CPU throttling, the first generation took 2399 ms for Signal Shift and 7383 ms for full Volatile. Maximum observed event-loop delays reached 446 and 495 ms respectively. This is a responsiveness concern under shared load. It cannot predict the Redmi or Intel MacBook.

Three warmed, rotating [Node trials](profile.txt) on whole Galaxy with the same PCM and no concurrent browser suite give median analysis plus generation of all four levels of 3622 ms for pulse-1, 4021 ms for intonation-1 and 4305 ms for groove-1. The new median is 284 ms higher than intonation-1, about 7%. All three note hashes within each revision agree. The process peak was 216,912 KiB across all variants, not an isolated allocation per engine. The 96 stress settings are 384 charts. The 600 s loop reached a process peak of about 248 MiB. These are engineering costs, not acceptance evidence for either physical device.

On this host [isolated Full startup](startup.txt) to DOMContentLoaded in WebKit took a median 6708 ms. In disposable diagnostic copies, disabling execution took 6401 ms, and additionally stripping the embedded winter data took 2753 ms. These are three trials per condition. The large offline media payload has a measurable startup cost even without running the game. This does not explain all interaction timeouts. Diagnostics never replace the actual playable file in browser tests.

## Local qualification

The first and repeat outcomes are separate in [browser-status.txt](browser-status.txt). Zero is a successful command. The evidence archive includes the logs and failures. RC4 is the package at 375b32f. Earlier RC2 and RC3 logs describe earlier playback code. Tests ran locally on Linux with Playwright, including touch and compact viewport simulations. No remote workflow was dispatched.

| Check | Outcome | Scope |
|---|---|---|
| Clean install, typecheck, unit and Web build | PASS | Node 22, Python 3.13, 302/302 tests |
| Local release and verification | PASS | Identical ZIP on two builds and a rebuild after npm ci from a clean git archive. Verified Web, Full, Lite, SDK and First Signal. Rebuilt and validated the Lunar pack separately |
| Musical controls and geometry | PASS within the stated bounds | See the regression evidence above. A pass does not imply player approval |
| Generator UI | PASS 9/9 | Chromium, Firefox and WebKit on Web, Full and Lite, including cancel, storage and replay. ×10 and ×100 on Chromium Web only |
| Full MP3 import, generate and start | PASS 7/7 | Both tracks on all three engines and a throttled Chromium Galaxy run. Linux and virtual audio only |
| Dashboard | FAIL once, PASS on repeat and revised test | A real browser key event arrived about 163 ms past the adjusted first note during concurrent work. The unchanged case passed twice in isolation. Commit 61560b2 schedules the key before layout reads, retains trusted input, MARVELOUS, HUD and timing checks, and logs a 12 ms residual |
| First Signal and pack lifecycle | FAIL once, PASS on repeat | Firefox passed. WebKit Lite could not click Skip intro in 9 seconds once. An unchanged isolated WebKit rerun passed all three editions |
| Lunar, theme and isolation | FAIL once, PASS 27/27 including repeat | WebKit Full timed out waiting 30 seconds for welcome artwork after reload. Unchanged isolated repeat passed. Startup cost and load are plausible factors. These observations do not prove the root cause |
| Mid-hold offline gameplay | PASS 6/6 | Also ran the manual-distribution playback tests locally on Full and Lite across all engines. These exercise pause, interruption, resize, rejected play, resume and blur in a 390×844 viewport. WebKit does not enter native fullscreen in this test |
| Offline blind review | FAIL on previous harness, PASS after 6c4de34 | [Eight starts per engine](media/review.json), plus a second WebKit cycle. MP3 and WAV clips agree at zero sample lag on all three probes in each run. Chromium touch emulation completed the first 24 s take and played the next selection. Timings include test actions and the first Chromium result includes the entire song excerpt |
| Physical devices, blind listening and human play of this candidate | NOT RUN | Owner feedback applies to earlier candidates only |
| Release publication, remote workflows, tags, merge, push and changes to the Lite distribution repo | NOT RUN | Deliberately outside this local qualification |

The Chromium [isolated virtual monitor](media/media-chromium.jsonl) identified all twelve windows in the enabled arm, between −8.15 and +16.36 ms. An earlier concurrent recording did not always yield an identifiable signal. Missing correlations are not zero errors. These observations do not diagnose a player's hardware.

### Review player investigation

Play.html is a separate offline harness around the byte-identical Lite build. The original harness created and removed a frame with each selection. WebKit stalled on startup after four takes during concurrent tests and after two in isolation. Explicitly pausing and unloading media before removing the frame also stalled after two takes. A failed diagnostic request for error text masked the original startup timeout. The runner now preserves the first exception.

Keep one initialized game for normal switches. Use its ordinary exit and navigation controls, stop hidden media, remove the old marker handler, reuse the audio only for the same source and import the new chart. If startup is cancelled before preview, discard the instance so a pending import cannot race the next take. An early prototype inspected the file input before the game's MutationObserver had added it. Check for the generator button on exit and wait for the input on entry. Verify chart title and note count before preview. The browser regression checks the displayed count, marker, waveform, duration, return to a hidden player without a live canvas or playing media, feedback collection and the absence of network requests. No startup timeout increased. This avoids the observed lifecycle problem without establishing a specific WebKit backend deadlock.

### Certification

**NO-GO.** The technical criteria for keeping the timing improvement are met. The Galaxy reference misses remain essentially unchanged at the standard tolerance. Agreement with the independent models improves only slightly on the transfer recordings. Support for adding further fast transitions does not transfer. The annotated development data show substantial excess heads. Dense sections and hand comfort still need direct human judgement. Chart generation also costs about 7% more on the measured long song. Neither device has been validated and some browser interactions remain intermittent. Keep V3 selectable and Experimental and keep V2 as the default.

For a subsequent algorithm change, distinguish skipped high-confidence accents from intentional rests and optional fills in the phrase optimizer. Preserve all already inspected examples as regressions. Freeze new recordings and allowable hand load before tuning, then score entire performances as well as selected excerpts. The rejected transition rule shows how to gain locally and lose on the rest of a song. Do not promote from an excerpt score or tune a global offset to the virtual monitor.

## Reproduction and handoff

Use Node 22, Python 3.13, FFmpeg 7.1, NumPy and SciPy for research. Playwright Core 1.57 plus the three browser binaries, Linux PulseAudio utilities and Python Playwright are needed for system tests. The runtime has no new dependencies. The SHA in build.json identifies the local ZIP, separate from official release approval. For the exact build use commit 375b32f. For the complete report and checks use this branch tip.

~~~sh
npm ci
npm run typecheck
npm test
npm run build
name=$(python3 scripts/build-local-release.py --basename)
zip="artifacts/v0.5.0/$name.zip"
temp=$(mktemp -d)
for run in 1 2; do
  npm run release:local
  python3 scripts/verify-release-artifact.py "$zip" --web dist > "$temp/build-$run.json"
done
cmp "$temp/build-1.json" "$temp/build-2.json"
cmp "$temp/build-2.json" benchmarks/v3-groove/build.json
unzip -q "$zip" -d "$temp/rc"
node "$temp/rc/SDK/scripts/rfpack.mjs" validate "$temp/rc/First-Signal.rfpack"
node scripts/check-v3-groove.mjs
node scripts/check-v3-pulse.mjs --intonation
node scripts/benchmark-v3-transfer.mjs > "$temp/transfer.json"
node scripts/benchmark-v3-transfer.mjs --volatile > "$temp/volatile.json"
node scripts/report-v3-groove.mjs > "$temp/comparison.csv"
cmp "$temp/comparison.csv" benchmarks/v3-groove/comparison.csv
node scripts/benchmark-v3-acceptance.mjs "$temp/controls"
cp "$temp/controls/scores.json" "$temp/controls/acceptance.json"
node scripts/stress-v3.mjs "$temp/controls/Signal-Shift.wav"
node scripts/benchmark-v3-intonation.mjs development --groove
node scripts/benchmark-v3-intonation.mjs reserve --groove
node scripts/benchmark-v3-bends.mjs --groove
node scripts/benchmark-v3-voices.mjs > "$temp/controls/voices.json"
for split in development holdout; do
  node scripts/benchmark-v3-levels.mjs "$split" > "$temp/controls/levels-$split.json"
  node scripts/benchmark-v3-recovery.mjs "$split" --groove > "$temp/synth-$split.json"
  node scripts/benchmark-v3-recovery.mjs "$split" > "$temp/controls/synth-$split.json"
  node scripts/benchmark-v3-contour.mjs "$split" "$maestro" > "$temp/controls/$split.json"
done
node scripts/check-v3-contour.mjs "$temp/controls"
~~~

Use the permitted local research files for the following commands. The audio variable denotes the folder containing the original MP3 files, onset-leveau, maestro-v3 and rc-playtest. The separate maestro variable above points to the contour MIDI and WAV controls. Never add private audio, decoded samples or editor exports to source or to the public package.

~~~sh
node scripts/replay-v3-audio.mjs "$audio" "$temp/replay"
node scripts/score-v3-audio.mjs "$audio" "$temp/replay"
node scripts/benchmark-v3-sensitivity.mjs "$audio" --groove
node scripts/prepare-v3-recovery.mjs "$audio" "$temp/rc/$name-Lite.html" "$temp/Play.html" --groove
node scripts/prepare-v3-recovery.mjs "$audio" "$temp/rc/$name-Lite.html" "$temp/Prior.html" --intonation
node scripts/benchmark-v3-pulse.mjs "$audio" "$temp/Prior.html" benchmarks/v3-pulse/targets.json --groove
node scripts/render-v3-groove.mjs "$temp/Play.html" "$temp/Timing.html"
node scripts/report-v3-patterns.mjs "$contour" "$recovery" "$pulse" "$intonation" "$temp/replay"
node --expose-gc scripts/profile-v3-revisions.mjs "$galaxy" "$pulseTree" "$previousTree" .
~~~

The pattern inputs are replay directories for successive compositions. The performance inputs are source trees at 49c48c0 and 36da37f and this candidate. The pulse benchmark requires the previous intonation-1 review to confirm baseline note geometry. The timeline renderer separately compares groove-1 heads to the new review. It asserts identical traced and untraced output. The review randomizes the key so its file hash is specific to each generation.

For the optional secondary network reference only, use a separate Python 3.12 environment. This run used CPJKU/madmom 27f032e with CPJKU/madmom_models 7e3dc1b in madmom/models, NumPy 1.26.4, SciPy 1.14.1, mido 1.3.3, Cython 3.0.12, setuptools 75.8, pytest-runner 6.0.1 and wheel. Build with GCC and python setup.py build_ext --inplace egg_info. Put that source checkout on PYTHONPATH for the research command only. The models are CC BY-NC-SA 4.0. No weights or code are embedded in the client. Use the stored numeric estimates to recompute the report without downloading anything.

~~~sh
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python scripts/reference-v3-networks.py --repository "$temp/networks.json"
~~~

Follow the package, Lunar, SDK and seasonal loops in .github/workflows/verify-release.yml. Point RF_QA_ROOT and RF_QA_WEB_ROOT at the unpacked candidate and its Web directory. With the unpacked Web tree served on a loopback URL, run the following. Repeat the V3 acceptance command using local file URLs for Full and Lite. Use the batch argument on Chromium Web only.

~~~sh
RHYTHM_FORGE_URL="$url" npm run browser:test
node scripts/browser-v3-acceptance.cjs chromium "$url" "$temp/controls/Signal-Shift.wav" batch
node scripts/browser-v3-wave.cjs
RF_V3_COMPACT=1 node scripts/profile-v3.cjs "$url" "$temp/controls/Signal-Shift.wav" public/winter/volatile-reaction.mp3
RF_V3_SESSION=1 node scripts/profile-v3.cjs "$url" "$temp/controls/Signal-Shift.wav"
for browser in chromium firefox webkit; do
  node scripts/browser-v3-decoding.cjs "$browser" "$url" "$audio" volatile
  node scripts/browser-v3-decoding.cjs "$browser" "$url" "$audio" standard
  node scripts/browser-v3-recovery.cjs "$browser" "file://$temp/Play.html" "$audio/rc-playtest/galaxy.wav" desktop "$galaxy"
  python3 scripts/measure-v3-media.py "$browser" public/winter/volatile-reaction.mp3 0 20 40 80
done
node scripts/browser-v3-decoding.cjs chromium "$url" "$audio" throttled
python3 scripts/measure-v3-media.py webkit "$galaxy" 0 200 216 330
node scripts/profile-standalone-startup.cjs "$temp/rc/$name-Full.html"
~~~

For compact review use mobile in place of desktop. The monitor creates a dedicated virtual sink. An optional --pcm-control adds a diagnostic using a 22,050 Hz WAV. Keep original failures and rerun the identical command in isolation before assigning causes. Do not use the virtual sink to pick a default player offset. Device emulation and scripted keypresses cannot establish comfort, listening preference or real input latency.

For the extra offline hold check and the review through the first results screen, run the following. The latter keeps playing after a miss to test end-of-song UI and the next selection. It is not a human play or timing measurement.

~~~sh
for edition in Full Lite; do
  node scripts/browser-v040-playback.cjs "$temp/rc/$name-$edition.html" regression chromium firefox webkit
done
RF_REVIEW_COMPLETE=1 node scripts/browser-v3-recovery.cjs chromium "file://$temp/Play.html" "$audio/rc-playtest/galaxy.wav" mobile "$galaxy"
~~~
