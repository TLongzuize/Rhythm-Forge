# Rhythm Forge · V3 engineering qualification

Historical checkpoint. See the [recovery-1 report](../v3-recovery/REPORT.md) for the later engine, validation and current decision.

**NO-GO for Stable. Ready for focused playtesting.** V3 `contour-1` remains Experimental under `rf-v3`. V2 remains the default, V1 remains available. The package still uses the repository's 0.5.0 version string. These local artifacts contain development code and must be distinguished from the published v0.5.0 release.

## Scope and decision

- GitHub main and branch base were `1896537a1a63a50dcc47a70aebeee40d07ebe2ae`. The original comparison was frozen at `d594062066178e53381e04838b993092d06067f3`. This investigation started with the unpublished candidate `51726fa58a5af2c4d231d04167061b0fd809a339` on `codex/v060-generator-v3`. It reproduced the previous two-audio comparison and 276 unit passes.
- The tested runtime and packaging are at `e3fb159068c7718ca255d75819c5ff2e4be7fb05`. Subsequent test and report files do not enter the archive. There is no new release, migration, deployment or write to the Lite distribution repo. The repository's roadmap pointer did not yield a versioned v0.6 specification. The owner's V3 brief and AGENTS.md guided this work.
- **Blocking musical evidence.** The additional soft piano test has 42 MIDI chord groups. Expert voices six jumps, none within 25 ms of a chord. It matches 40.43% of reference attacks with 93.44% precision. On soft validation, Expert matches 4 of 75 chord groups with 11 jumps. Preserving high precision at the expense of these omissions is inadequate evidence of polyphonic interpretation. Piano MIDI is a stress reference. The game need not chart every key.
- The existing human consensus gate requires 90% precision and recall. The [historical evaluation](../v3-event-validation/REPORT.md) reported 60.7% and 66.9% on its holdout. The original build lacked this corpus. The follow-up below reproduced both values with contour-1. The owner subsequently played three pairs on a MacBook. This single playtest does not measure the consensus gate. [Blind playtest guide](PLAYTEST.md).
- Galaxy Collapse was blocked at build time. The owner subsequently supplied the matching MP3 and independent audio controls for local testing. See the follow-up below.

## Owner playtest on MacBook

One player rated the six 24-second charts below on a 1–5 scale. N/A means there were no holds. The final replay-interest rating for 03 B was supplied after reveal. The exact model, browser, output device and global offset were unreported. No Redmi result was supplied.

| Pair and song | Side | Generator | Musical fit | Pattern feel | LN | Would play again |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| 01 Signal Shift Expert | A | V3 contour-1 | 5 | 4 | 5 | 4 |
| 01 | B | V2 | 2 | 2 | N/A | 1 |
| 02 Volatile Reaction Hard | A | V3 contour-1 | 2 | 4 | 2 | 3 |
| 02 | B | V2 | 3 | 4 | 4 | 5 |
| 03 Neon Circuit Hard | A | V3 spectral-1 | 4 | 5 | N/A | 5 |
| 03 | B | V3 contour-1 | 4 | 5 | N/A | 5 |

**02 A remains a blocker.** The player reported both off-beat notes and audible events with no corresponding note. They supplied no timestamps. Assess timing on matched accents separately from missing accents. Pattern feel tied at 4/5. The strong synthetic result on 01 did not carry over to 02, and 03 showed no perceived advantage over the earlier V3.

### Post-playtest diagnostic leads

The recorded Blind-AB.zip SHA-256 is `ccb578a207332b5414c84f17770bcbfde2e568b02a2a15bb097b3fd4ab33b299`. REVEAL.json identifies 02 A as `rf3-4013063-24000-hard`. Both Hard charts use the same WAV (source seconds 20–44) and chart offset 0 ms. Regeneration with the settings in `scripts/prepare-v3-comparison.mjs` plus `traceEvents:true` reproduced all 116 notes in 02 A exactly. Inspect `generateV3Set(...)[2].diagnostics.lineage` against the following excerpt-relative times.

- **Timing.** Consecutive V3 heads at 6745, 6859, 6936 and 7118 ms give gaps of 114, 77 and 182 ms. V2 places heads at 6753, 6900, 7046 and 7193 ms. Check which musical layer the short V3 interval follows. Equal file offsets cannot establish whether either chart follows the intended accents.
- **Coverage.** Between heads at 17321 and 17979 ms, V3 rejected five candidates as `uncorroborated-envelope` and two as `unconfirmed-spectral-attack`. No hold spans this gap. Review attack evidence and phrase context here before changing the filters. Multiple detections can describe a single sound or accompaniment.

These are analyst-selected review windows. Neither is a player-identified timestamp or a verified count of missing beats. Annotate required and optional accents independently of the charts before scoring. Do not award recall for indiscriminately filling rests or apply a global shift based on this report.

## Recording replay after the owner playtest

**NO-GO** at engine checkout 1e26fc7979304ecfab6c0d33a1a17386972ff60c, protocol locked in 84f2a3b. Local testing only. The five parts formed 132,493,016 bytes, SHA-256 `ef3917966319d3363e95c76c6f9cdf67d2ef51a6b1e9748f3a6434eee410b937`. All 150 outer ZIP entries passed CRC. Excluded duplicated playtest clips, archives and metadata. The test covers 12 complete MP3s, 12 annotated WAVs and five MAESTRO performances. No recording enters source control or builds.

**Galaxy Collapse 200–220 s.** The MP3 and full decoded PCM match both frozen hashes in v3-event-validation/reference.json. Both engines repeated identically on all four levels, including a V3 rerun with tracing. Use the 149 historical madmom consensus cues. This is an estimate on familiar material. It cannot identify the intended foreground of a mix. The per-window [raw table](recording-scores.csv) includes all four levels, independent human and MIDI references. Signed error is head minus cue. Quantiles describe matched pairs. Near and gap partition the missed cues after primary matching. Near pairs use otherwise unused heads within 50 ms. Detail and outside partition unused heads in a separate pass. There is no 50 ms credit.

| Level | Matched V2 → V3 | Median/p95 ms V2 → V3 | V3 near / gap | Outside both tiers V2 → V3 |
| --- | --- | --- | --- | --- |
| Easy | 16 → 20 | 12/25 → 6/19 | 7 / 122 | 26 → 14 |
| Normal | 26 → 31 | 12/25 → 8/24 | 9 / 109 | 43 → 16 |
| Hard | 57 → 124 | 12/24 → 5/19 | 0 / 25 | 94 → 10 |
| Expert | 57 → 129 | 12/24 → 6/19 | 2 / 18 | 94 → 16 |

On Expert, V3 alone matched 82 cues, V2 alone matched ten, and both missed ten. Of 18 V3 gaps, the nearest traced candidate within 25 ms failed envelope corroboration in nine, confidence in two, spectral confirmation in one and phrase selection in one. Five lacked a candidate that close. At 208.875–209.175 s, a 300 ms space interrupts a series of roughly 100 ms attacks. V2 plays 208.980 and 209.094 against 208.980 and 209.080. V3 omits both on Hard and Expert. The two V3 near misses on Expert are 48 and 28 ms early at 201.775 and 219.285 s. A fixed offset cannot fill a missing gesture. The signed median for matched V3 Expert heads is −5 ms on this passage and +6.38 ms on the human holdout. No global shift is justified.

**Controls.** Across the six machine windows Expert matches 532/610 vs V2 279/610. Mutilator is a warning. V3 gets 78 vs 56 but produces 68 outside both tiers vs 20. Its primary F1 is lower (0.542 vs 0.583). On the four Onset_Leveau holdouts the V3 Expert micro precision and recall are 111/183 and 111/166 (60.7%, 66.9%). V2 gets 70/346 and 70/166. V3 misses 55 cues, of which 14 have a near pair. Violin accounts for 35 misses. On five pianos V3 Expert matches 1,230/1,949 attacks and 195/708 chords, V2 matches 498 and 85. MIDI timestamps were checked against all five original MIDI files. A missing piano key is not necessarily a missing playable gesture.

**Rejected probe.** In a disposable checkout bypass only the early uncorroborated-envelope veto in prepareV3Composition, retaining all other checks. On Galaxy Expert 200–220 s this raises matches from 129 to 131 and outside heads from 16 to 34. Across the six windows it adds nine matches and 105 outside heads. Human holdout precision falls to 113/221 (51.1%). Keep the veto. A future test should seek repeated timbre and timing support for weak events while controlling false positives on strings and soft piano. Neither the probe nor a change to production code is part of this checkpoint.

**Structure and limits.** 230/232 charts were nonempty. No same-lane overlap or press within 45 ms after a hold release was observed. On 14.7 s classic3 the engine emits zero notes on Easy and Normal. The worker explicitly refuses empty output. Hard and Expert produce one and three heads respectively, matching none of the four consensus cues. The failure was retained when the harness changed from stopping on first failure to reporting all failures. An independent repeat of four human holdouts and MAESTRO test reproduced all 40 note sequences. No physical Galaxy test or new gameplay, distribution or device certification is inferred.

From the checkout root use Node 22 and FFmpeg with a private extracted directory. Both replay and scoring currently exit 1 for the failures above. Inspect both outputs. Only score complete matching runs in a fresh directory. Each tracks.csv elapsedMs measures analysis plus all four levels once per file and engine, excluding decoding. It repeats on four rows. It is a single Cloud sample.

```bash
audio=/path/to/audio_file_to_test
work=$(mktemp -d)
node scripts/replay-v3-audio.mjs "$audio" "$work"
node scripts/score-v3-audio.mjs "$audio" "$work"
for split in development holdout; do
  node scripts/benchmark-v3-annotated.mjs "$audio/onset-leveau" "$split" >"$work/$split.json"
done
node scripts/benchmark-v3-piano.mjs "$audio/maestro-v3" train validation test unseen-test unseen-validation >"$work/piano.json"
```

## Algorithm and compatibility

1. The UI snapshots the active recording, owner and project revision. A single analysis cache uses the active File identity. IndexedDB creates new Blob wrappers on saves, so keying on that wrapper used to re-decode unchanged audio. Changing files invalidates reuse. Queue capacity remains eight jobs. Cancellation terminates the worker and the pre-commit destination check protects stored charts.
2. Web Audio decodes at 22,050 Hz. The worker owns transferred samples. Direct callers keep their PCM unchanged. In `src/v3/timeline.js`, a peak below 0.1 and at least 0.002 with crest factor at least four qualifies for gain. The minimum of 12×, 0.1/peak and 0.012/RMS limits amplification. A normal-level signal exits the scan as soon as possible. Playback audio is unchanged. The recorded `generator.analysisGain` appears only if gain was used. Silence and low-contrast noise receive no lift.
3. `timing.js` and `sustain.js` supply time-domain rises, frequency-specific arrivals and tails. Simultaneously emerging peaks can support a chord when their decay is similar. Check separation, comparable power and common harmonics. For amplified audio, a narrow peak must clear six times the minimum power, a sixfold comparison to background and local frequency contrast. The normal absolute threshold remains unchanged. A single dominant pitch with no independent voice or impact evidence cannot become a jump just because gain raised two filter bands.
4. `composer.js` reserves a readable Easy/Normal gap for an entrance more than 25% stronger than a weak pickup with entrance confidence ≥0.5. On technical difficulties, corroborated rapid intervals retain the ordinary gap across a section labelled thinning. Hard can play the third recurring same-register jump as a single when spacing repeats within 8% of the local period. This keeps the onset and allows hand recovery. Independent pitch and tonal evidence protect chord voicing. `quality.js` still ranks bounded layout candidates. No notes are invented on a grid to reach a target count.
5. Automatic policy, chart schema, IDs, playback clock and scoring rules stay unchanged. DOM score and accuracy now reflect current judgements. The canvas still animates those values. To regenerate pre-gain analysis, pass `{quietGain:false}` as argument five to `analyzeV3` and select `compositionRevision:'spectral-1'` for the preceding composer. Playback reads saved notes, without regeneration. All 28 original development V3 note hashes matched the explicit historical path. No V1 or V2 engine source was edited.

## What changed on the original comparison

[Original results](baseline.json) and [current results](acceptance.json) use the same PCM hashes, seed 1337 plus 7919 per difficulty, Balanced, automatic tempo, 1.00× density and confidence 0.1. Match required accents first then permissible detail, within ±25 ms, consuming each unique head once. Extra simultaneous keys cannot increase timing recall. The 388 opportunities are 97 anchors repeated at four difficulties. The two short recordings are familiar regression fixtures.

| Engine | Required matched | Outside both tiers | Neon Hard / Expert jumps |
| --- | ---: | ---: | ---: |
| V2 | 239/388 | 93 | 29 / 47 |
| V3 spectral | 384/388 | 0 | 48 / 48 |
| V3 contour | 388/388 | 0 | 35 / 48 |

Each cell below gives **median / p95 in ms · missed · outside**. The first three columns use Signal Shift. Errors describe matched required accents only.

| Engine / difficulty | Pulse 0–8 | Rush 8–16 | Quiet 16–24 | Neon 0–24 |
| --- | --- | --- | --- | --- |
| V2 Easy | 20 / 20 · 10 · 6 | 16 / 23 · 17 · 7 | — · 16 · 0 | 1 / 2 · 1 · 0 |
| V2 Normal | 20 / 20 · 10 · 8 | 16 / 23 · 17 · 15 | 20 / 20 · 15 · 0 | 1 / 2 · 1 · 0 |
| V2 Hard | 10 / 20 · 8 · 7 | 10 / 23 · 13 · 14 | 13 / 20 · 13 · 0 | 1 / 2 · 1 · 6 |
| V2 Expert | 10 / 20 · 6 · 8 | 10 / 23 · 8 · 16 | 13 / 20 · 12 · 0 | 1 / 2 · 1 · 6 |
| Spectral Easy | 0 / 1 · 0 · 0 | 0 / 0 · 1 · 0 | 0 / 1 · 0 · 0 | 0 / 0 · 0 · 0 |
| Spectral Normal | 0 / 1 · 0 · 0 | 0 / 0 · 1 · 0 | 0 / 1 · 0 · 0 | 0 / 0 · 0 · 0 |
| Spectral Hard | 0 / 1 · 0 · 0 | 0 / 0 · 2 · 0 | 0 / 1 · 0 · 0 | 0 / 0 · 0 · 0 |
| Spectral Expert | 0 / 1 · 0 · 0 | 0 / 0 · 0 · 0 | 0 / 1 · 0 · 0 | 0 / 0 · 0 · 0 |
| Contour Easy | 0 / 1 · 0 · 0 | 0 / 0 · 0 · 0 | 0 / 1 · 0 · 0 | 0 / 0 · 0 · 0 |
| Contour Normal | 0 / 1 · 0 · 0 | 0 / 0 · 0 · 0 | 0 / 1 · 0 · 0 | 0 / 0 · 0 · 0 |
| Contour Hard | 0 / 1 · 0 · 0 | 0 / 0 · 0 · 0 | 0 / 1 · 0 · 0 | 0 / 0 · 0 · 0 |
| Contour Expert | 0 / 1 · 0 · 0 | 0 / 0 · 0 · 0 | 0 / 1 · 0 · 0 | 0 / 0 · 0 · 0 |

The 14.920 s entrance now survives on Easy and Normal. Hard recovers 15.240 and 15.560 s. The timing advantage already existed before the work. On Rush, Hard changes from 82 to 87 heads while Expert stays at 88. Both are essentially alternating single streams. Hard's differentiation is weak there. On Neon both retain 96 heads. Hard reduces the repeated two-key load by 13 keys and introduces 11 single-to-single hand switches. Whether that feels better remains a player question. On Signal Shift, Hard and Expert both catch the four 820 ms sustained tones, with tails 5–7 ms early. Easy and Normal retain two each.

## Independent evaluation and its limits

[Protocol and extensions](PROTOCOL.md) · [Development](development.json) · [Holdout](holdout.json) · [Key releases](releases.json) · [Soft piano](soft-piano.json)

The extension covers 18 tracks, four levels and three paths, giving 216 layouts. Seven are unlabelled 24 s Winter/Lunar mixes from 20 s, four are labelled synthetic recordings and seven are full MAESTRO performances. Separate controls use two more performances. Research audio stays outside the repository and packages. [MAESTRO v3.0.0, Hawthorne et al.](https://magenta.tensorflow.org/datasets/maestro) is available under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). The fetcher selects by sorted duration and filename. Source metadata and checksums accompany the measurements.

Pair attacks one to one, maximizing matches within 25 ms and then minimizing total absolute error. Group MIDI onsets up to 25 ms from the first key. Score multi-key groups separately. Velocity ≥90 on any key is an emphasis proxy. Offsets are measured from the decoded audio start. The same audio is provided to every generator. MIDI key-up can precede audible decay under pedal. Release error uses the closest key-up within a matched chord and can be optimistic. MP3 mixes without labels have only pattern and workload scores. No generated grid is treated as ground truth.

The table reports unweighted per-performance means in percent across five piano controls, including two fresh performances at the first lock. Earlier sets became regression controls after inspection. The last column scores chord timing as a binary gesture, without testing whether every piano key is represented.

| Level | V2 attack F1 | Spectral attack F1 | Contour attack F1 | Contour P / R | Strong recall | Chord F1, spectral → contour |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Easy | 22.17 | 41.38 | 41.52 | 86.26 / 27.82 | 65.40 | 0 → 0 |
| Normal | 30.91 | 52.56 | 52.52 | 85.75 / 38.28 | 82.82 | 17.54 → 17.45 |
| Hard | 33.60 | 69.29 | 69.29 | 86.23 / 58.96 | 93.34 | 36.56 → 39.53 |
| Expert | 34.39 | 71.92 | 71.92 | 84.13 / 63.69 | 95.17 | 38.13 → 41.05 |

The Expert F1 gain for chords on the two new performances was 4.62 and 5.30 points. The attack results stayed flat. Expert p95 on matched attacks was 19.21–22.58 ms, close to the matching cutoff. Its lowest precision was 63.82% on the Liszt excerpt. Strong recall can be unstable because one performance had only one strong group. Of 152 Expert holds, 144 had a paired head, 27 releases were within 100 ms of the nearest key-up and the median / p95 release error was 273.49 / 648.96 ms. This did not improve over spectral. V2 had 28 paired holds out of 90 and median / p95 of 340.62 / 550.42 ms. Sample selection differs. Listen for stretched tails rather than using key-up alone to shorten holds.

### Experiments, in order

- Broad Hard chord suppression cost 9.58 and 7.52 points of chord F1 on development piano. A recurring jump rule with tonal protection retained those voices. An additional reattack detector added five unlabelled heads on Volatile Reaction for a mixed piano result. Both broad changes were rejected.
- [Level development](levels-development.json) and [fresh controls](levels-holdout.json) used three quiet gains, three noise levels, normal-level controls, DC, tone and hiss. Unconditional peak normalization caught all 396 fresh quiet reference attacks but introduced 24 unmatched heads and 30 heads on pure hiss. Bounded gain caught 372/396 with zero unmatched heads, up from 122/396. Mean F1 rose from 39.70% to 96.66%. Normal-level controls stayed identical. The lowest gain still misses 10 of 44 hits in the worst fresh case. A DC edge and sometimes the start of noise can still produce one attack, so treat nearly empty charts with caution.
- The first gain change at 8ad6601 recovered quiet heads but lowered Hard chord F1 from 70.97% to 65.00% on noisy plucks. The universal solo veto then lost 9.72 points on compressed Expert. Applying it only to lifted recordings restored Hard to 83.87% and Expert to 100% on that inspected fixture. Hard still misses 5 of 18 chords. Quiet Expert attack recall improved from 65.05% to 81.55% with 98.82% precision.
- [Before](voices-before.json) and [after](voices.json) compare alternating one- and two-voice plucks. A ringing fifth initially had zero matched chords even after the solo fix. Retaining the local noise test and adjusting the absolute threshold restored 11/11 at both technical levels on this now-known case. Mean quiet chord F1 rose by 36.06 points across six comparisons from the pre-veto checkpoint. The two fresh attenuated piano clips improved only 2.24 and 0 points for Expert chord F1. The poor absolute result on both is a stronger warning than the synthetic gain is evidence of readiness.

## Ergonomics and resources

[Stress rows](stress.jsonl) cover 96 sets × 4 levels, each generated twice. Signal Shift, Sugar Plum and Spring Rush span five modes, two resource classes and three densities. A 600 s repeated Signal Shift covers Balanced in both resource classes and all densities. The audit checks unique note IDs, duration, per-finger spacing, held-lane occupancy, release clearance, collisions and identical repeated charts. There were no failures or within-set difficulty rating inversions. The peak was 18 presses in a rolling second. The long PCM took 3,036 ms for analysis, then 57–278 ms for a four-chart set. Node process high-water RSS was 241,676 KiB including prior cases, decoding and buffers. This is a single loaded Linux run.

At density 1.45× Sugar Plum Normal Balanced increases from 103 to 104 head times while total keys drop from 118 to 117. Melodic similarly goes from 104 to 105 heads and 121 to 120 keys. Both behaviors reproduce in spectral. Higher density allows closer head spacing and can remove chords. It does not promise strictly increasing key counts. Silent Night Hard and Expert have different layouts but the same estimated 1.87 rating, 38 heads, two chords and six holds. Spring Rush Expert reaches 18 presses per second and nine short same-finger recoveries. The Rachmaninoff control has 144 adjacent gestures sharing a hand within 110 ms. These are review flags. The tests cannot establish comfort or fun.

## Product qualification

Cloud was Linux with four CPU equivalents and a 16 GiB memory limit. Node 22.24.0, Python 3.13.5, FFmpeg 7.1.5, playwright-core 1.57.0, Chromium 143, Firefox 144 and WebKit 26.0 were used. The workflow runner is macOS. WPE WebKit on Linux is only engine coverage, not Safari on the target Mac.

- **PASS** npm ci, typecheck, **282/282** tests, build, two release:local runs, both archive verifications, repeated hash comparison and verification against the extracted Web tree. Final package SHA-256 is `88b98f4bd00634f15466c910202f13b22278fba54284a62f0ad20646572493c8`. The delivery copy is renamed Contour-local-build.zip. The workflow filename and member hashes are in build-sha256.json.
- **PASS** packaged SDK First Signal validation, 68 notes, RF-USP compatibility. All nine packaged Web/Full/Lite × browser pack lifecycles passed including install, reload, sample play and offline request checks. Chromium also covered recovery, quota failure, interrupted commit, account separation, encrypted save and replay restoration, catalog corruption, rollback, practice, setlist and Winter migration. The separate Lunar add-on reproduced its workflow digest and validated with the SDK.
- **PASS** dashboard through results. The old headline and pre-loader selectors were obsolete. The updated test waits for actual playback and a judgement before seeking, checks MARVELOUS, pause, resume, exit, editor, import/export, V2 worker cache and portrait/landscape. A first attempt that jumped to the very end before a judged input timed out on Watch replay under load. The updated test retained the result and replay assertions. The compact Chromium emulation also passed V3 cancel, generation, save, direct import, export, load and play. Legacy v14.5 chart checks passed in Firefox and Playwright Chromium during integration. The system Chromium policy blocked a local file navigation, so the packaged browser was used for that check.
- **PASS** six imported charts opened with audio in the final Lite HTML. The comparison viewer played, switched songs and sought offline at widths 390 and 1120 in Chromium. These checks use automated input. They supply no listener ratings.
- **NOT RUN** physical Redmi, instrumented device testing, Bluetooth, display latency, real touch ergonomics, long-term battery/thermal behavior, GitHub-hosted macOS CI. No attempt to release, deploy or write to the distribution repository.

### Diagnosis and failure history

The Firefox First Signal failure produced `NS_ERROR_DOM_MEDIA_MEDIASINK_ERR` and an audio sink initialization failure without an output device. Running the unchanged test with a virtual PulseAudio null sink restored playback. The successful test verifies browser behavior with that sink only.

The 97 MB Full file used to compile the entire 10 MB Winter chart book as JavaScript. WPE took about 20–22 s to reach DOM readiness. Removing media alone left a large parse cost. One giant inert JSON text node still took about 9–10 s. The selected representation splits inert JSON per track, escapes HTML delimiters and loads media from hidden data attributes. A controlled build reached readiness in about 5.6 s. Bundle tests verify chart equality and media. Full still needs memory for the data and remains sensitive to parallel browser load.

Earlier replay automation compared at exactly one second. Press events and delayed miss judgements were still being processed and the DOM previously sampled interpolated canvas state. It now compares actual score **and accuracy** in the first rest, after the relevant LN releases. An initial Firefox Lite mismatch is retained in the evidence. The check concerns one point of playback. It does not establish frame-by-frame equivalence. Separate runs cover saved legacy charts and encrypted replay restoration.

During simultaneous QA, standalone WebKit sometimes reached the splash markup but failed to stabilize the Skip intro button within 20 s. A legacy Full navigation also exceeded 30 s. The same package was retested sequentially with unmodified timeouts. Both V3 flows passed on the serial reruns. WPE software rendering used WEBKIT_DISABLE_DMABUF_RENDERER=1, WEBKIT_DISABLE_COMPOSITING_MODE=1 and LP_NUM_THREADS=2. Treat parallel-load startup as a residual risk. No timeouts were extended for qualification.

### Latency and memory

The Playwright driver timed generation and reading saved charts, including correctness checks. The 24 s WAV was regenerated **sequentially** in the same project. These measurements cover repeated use of a single source. Simultaneously queuing 100 jobs is outside the eight-job limit. Cold timing varies substantially in Cloud.

| Chromium Web, Linux | First run | Warm ×10 | Warm ×100 |
| --- | ---: | ---: | ---: |
| Previous session log, same WAV | 382 ms | 3,773 ms | 40,994 ms |
| Final, isolated | 412 ms | 1,756 ms | 17,594 ms |

That is about 57% less elapsed time on the repeated 100-run workload. Under concurrent browser load an intermediate run took 41,449 ms. The cache instrumentation provides stronger causal evidence than the difference across sessions. Four successive UI jobs on a 165 s MP3 originally sent PCM four times. The last three took 2,398 / 1,839 / 2,367 ms. In the final build the first took 2,462 ms, then 361 / 256 / 361 ms with cached analysis. Switching WAV to MP3 decoded a new recording. All eight profiled workers terminated. Cancellation at 78% left the original four charts intact. The isolated batch's peak proportional set size sampled every half second was 703.9 MiB for Node plus the Chromium process tree. This is neither JS heap alone nor a leak guarantee.

The 390×844 touch simulation with four reported cores and a 4× Chromium CPU throttle selected compact mode. First MP3 generation took 2,611 ms. Warm attempts took 395–450 ms. Maximum excess delay of a 50 ms timer was 132 ms versus 23 ms in the ordinary desktop sample. Throttling the browser main thread does not reproduce native decoder or worker throughput of a Redmi. The delay remains a responsiveness risk. Long-session soak beyond the repeated run, concurrent imports of distinct large files and physical device memory measurements remain untested.

| Final build, Playwright | Chromium | Firefox | WebKit |
| --- | --- | --- | --- |
| Web generate, save, play and replay | PASS | PASS | PASS |
| Full local HTML, same path | PASS | PASS | PASS on serial retry |
| Lite local HTML, same path | PASS | PASS | PASS on serial retry |
| First Signal and pack lifecycle, all three editions | PASS | PASS | PASS |
| Legacy mid-hold playback, Full / Lite | PASS / PASS | PASS / PASS | PASS on renderer retry / PASS |

The V3 UI test verifies V2 on clean profiles, corrupt and silent file errors, creation of four charts, progress, cancellation with identical saved charts, density 0.55× / 1.45× / 1.00×, switching to a second file scaled to 5%, persisted notes after reload, keyboard play and a replay checkpoint. In the isolated WPE reruns the second file took a gain of 2.3883. No UI run was credited as a physical playtest.

The additional seasonal matrix was run against the intermediate package containing contour-1 and the cache, HUD and Full bundler changes, before the final quiet-voice refinements. Chromium and Firefox passed all 18 combinations of three suites × three editions × two browsers. WPE passed 8/9. The Full Lunar theme check timed out on a themed splash after reload. A separate rerun against the final package passed. The other 26 seasonal combinations were not repeated against the final ZIP. Seasonal code and pack bytes did not change. Keep that distinction when evaluating distribution readiness.

The legacy WebKit Full test timed out once on navigation during concurrent work and once waiting for the animated logo splash to disappear during an isolated run. Removing the two forced WebKit renderer overrides and keeping the original test, archive, audio sink and timeout produced a pass. This demonstrates that the package can complete the flow. A second instrumented run recorded animation frames and a playing session but timed out waiting for unpaused media. A following probe observed actual media playback before a scratch-script import path error. That harness error is separate from the application. After fixing the scratch path, the instrumented check also passed with the original renderer overrides, pausing at 3.058618 s and resuming at 3.058833 s. The available runs do not isolate the cause of every stall or establish reliable startup on slower devices.

### Handoff

The companion evidence ZIP includes the raw scores, chart exports for the two distributable fixtures, profile samples, package checksums, rejected development measurements, screenshots, failure logs and reruns. Read rc.status chronologically. An exit code of 1 records an actual failure even if a subsequent attempt passed. Earlier matrix.status covers intermediate builds. In the chart viewer, select Hard and jump to the tempo transition or the Neon loop. Use the viewer after blind scoring. The accompanying Git bundle is incremental from main and includes the candidate history.
## Reproduction

Use the checkout root, Node 22, Python 3.13 and FFmpeg. The optional piano fetch also needs curl and Python mido. Keep those downloads in a research-only scratch directory under the MAESTRO license. No external audio is needed for regular tests or the shipped offline game. The following shell commands reproduce the scored inputs and compare against the recorded controls. Read the report above before treating any score as a gate.

```bash
set -e
work=$(mktemp -d)
out="$work/results"
npm ci
npm run typecheck
npm test
npm run build
npm run release:local
base=$(python3 scripts/build-local-release.py --basename)
zip="artifacts/v0.5.0/$base.zip"
python3 scripts/verify-release-artifact.py "$zip" --web dist >"$work/one.json"
npm run release:local
python3 scripts/verify-release-artifact.py "$zip" --web dist >"$work/two.json"
cmp "$work/one.json" "$work/two.json"
unzip -q "$zip" -d "$work/rc"
node "$work/rc/SDK/scripts/rfpack.mjs" validate "$work/rc/First-Signal.rfpack"

node scripts/benchmark-v3-acceptance.mjs "$out"
cp "$out/scores.json" "$out/acceptance.json"
node scripts/stress-v3.mjs "$out/Signal-Shift.wav" >"$out/stress.jsonl"
node scripts/inspect-v3-comparison.mjs "$out" "$work/Inspect.html"
node scripts/prepare-v3-comparison.mjs "$work/AB" "$out/Signal-Shift.wav" "$work/rc/$base-Lite.html"

python3 scripts/fetch-v3-piano-reference.py "$work/maestro"
for split in development holdout; do
  node scripts/benchmark-v3-contour.mjs "$split" "$work/maestro" >"$out/$split.json"
  node scripts/benchmark-v3-levels.mjs "$split" >"$out/levels-$split.json"
done
node scripts/benchmark-v3-voices.mjs >"$out/voices.json"
node scripts/benchmark-v3-piano.mjs "$work/maestro" train validation test unseen-test unseen-validation reserve-test reserve-validation >"$out/releases.json"
mkdir "$work/prior"
git archive 4961709 src package.json | tar -x -C "$work/prior"
node scripts/benchmark-v3-soft-piano.mjs "$work/maestro" "$work/prior" >"$out/soft-piano.json"
node scripts/check-v3-contour.mjs "$out"
```

With no arguments the checker verifies the committed reports, useful for auditing the calculation but insufficient for testing a changed engine. Keep reference files fixed when comparing candidates. When FFmpeg or Node differs, check the PCM and layout digests before interpreting a numerical change. To reproduce the voice baseline, copy the voice script into a temporary source tree from e876067. Run that script from its scripts directory structure.

For browser checks use playwright-core 1.57.0 and the matching browsers from the workflow. The Python tests use Playwright 1.57.0. A headless host needs audio output, for example a user PulseAudio server with a null sink. Serve dist on 127.0.0.1:4173. In a second shell with the same variables, run these checks sequentially.

```bash
npm run browser:test
url=http://127.0.0.1:4173
wav="$out/Signal-Shift.wav"
RF_V3_COMPACT=1 python3 scripts/browser-v3.py "$url"
node scripts/profile-v3.cjs "$url" "$wav" public/winter/volatile-reaction.mp3
RF_V3_COMPACT=1 node scripts/profile-v3.cjs "$url" "$wav" public/winter/volatile-reaction.mp3
node scripts/browser-v3-acceptance.cjs chromium "$url" "$wav" batch
export RF_QA_ROOT="$work/rc" RF_QA_WEB_ROOT="$work/rc/Web" RF_QA_BASENAME="$base"
export RF_QA_EVIDENCE="$work/evidence" RF_QA_PRACTICE=1 RF_QA_RECOVERY=1 RF_QA_SAVE=1 RF_QA_HARDENING=1
for engine in chromium firefox webkit; do
  node scripts/browser-v050-packs.cjs "$engine"
  node scripts/browser-v3-acceptance.cjs "$engine" "$url" "$wav"
  for edition in Full Lite; do
    file="$work/rc/$base-$edition.html"
    node scripts/browser-v3-acceptance.cjs "$engine" "file://$file" "$wav"
    node scripts/browser-v040-playback.cjs "$file" regression "$engine"
  done
done
```

For the add-on use the corresponding section in .github/workflows/verify-release.yml. Rebuild it in a disposable checkout to avoid rewriting generated local assets. For future V3 work, collect permissioned examples with annotated bass, piano pedal and cymbal overlaps. Keep the current controls fixed, reserve new examples before tuning, check for involuntary repeated jumps and require physical play observations before any promotion.
