# Generator V3 reprise-1

**Decision — NO-GO for Stable or a default switch.** The coverage change passes the [frozen protocol](PROTOCOL.md). Keep it for new Experimental V3 charts. V2 remains the app default. This report covers a local v0.6 development candidate with 0.5.0 package metadata.

- Baseline `8471b6641f96803bf3e57f8c8a64fe943b0b81cb`, protocol `3a5ba69`, engine freeze `26a68e6048e5e48df81a114ddeabb7a2a70e2754`, clean build `6d976bf51321cad0f6bc14eb481591c005cf64ad`. Later QA and evidence commits leave the packaged code unchanged.
- All 100 historical strike-2 note hashes reproduced. The engine still accepts explicit strike-2 and older revisions. The V1 and V2 engines, chart format, saves, replays, generator ID and audio offsets are unchanged.
- Owner observations about earlier builds motivated this experiment. There was no human playtest or physical device test of this revision during verification. Machine references cannot identify the intended lead instrument, prove enjoyment or rule out audible delay.

## Musical result

[Summary](summary.csv) pools Hard and Expert at 1× over whole imports. Each chord counts once for time. A reference attack can match at most one gesture in the same 24 s window. Match counts at 10 and 25 ms are optimized separately. Absolute errors below use the matched subset at 25 ms. The flux clock shares assumptions with the engine. The second clock uses agreement between two offline onset networks. Neither set is ground truth.

| Set and engine | Heads | Flux matches | Median / p95 ms | Network matches | Median / p95 ms |
|---|---:|---:|---:|---:|---:|
| 25 controls, V2 | 42,604 | 14,458 / 38,410 | 13.44 / 23.90 | 13,064 / 27,692 | 12 / 24 |
| strike-2 | 38,234 | 27,092 | 4.84 / 15.83 | 24,738 | 4 / 15 |
| reprise-1 | 38,441 | 27,282 | 4.81 / 15.77 | 24,867 | 4 / 15 |
| Five Lunar reserve songs, V2 | 13,167 | 2,048 / 9,274 | 13.30 / 23.83 | 2,411 / 7,580 | 16 / 25 |
| strike-2 | 13,097 | 7,831 | 3.76 / 12.52 | 6,999 | 5 / 15 |
| reprise-1 | 13,116 | 7,849 | 3.75 / 12.52 | 7,013 | 5 / 15 |

The large timing lead over V2 predates this change. On the 25 controls, flux F1 rose 0.7070 → 0.7100 and network F1 rose 0.7505 → 0.7520. Of 207 new taps, 190 and 129 respectively found new matches. That also means **17 and 78 more unmatched heads**. One flux and nine network song/level F1 scores fell. The largest decrease was 0.1314 percentage points on Krampus Workshop Hard, network. The reserve gained 18 and 14 matches for 19 taps, a small sample. Two network scores fell there, worst −0.0683 points on Mirror Current Hard. Lionheart Parade had no changes. These are correlated observations, with no statistical guarantee of generalization.

[Paired attacks](gaps.csv) require the same gesture to cover both clocks. Of 83 old interior pulse gaps present in both levels, [20 became joint hits on both levels](changes.csv). Nine of those were in The Machine Thinks. Another twelve stopped qualifying on both levels. Do not credit them as complete repairs. Overall wide gaps on the 25 fell 1,035 → 909, joint hits rose by 125 and the early category rose by one. On the reserve the wide gaps fell 221 → 208. Existing timestamps stay fixed. A change in nearest gesture can still change an error category.

### Reported passages

| Whole recording and difficulty | Paired hits V2 / strike-2 / reprise-1 | Flux hits / targets | Unmatched heads | Median / p95 ms |
|---|---:|---:|---:|---:|
| Galaxy 3:20–3:40 Hard | 47 / 136 / 137 of 137 | 162 / 170 | 17 | 2.98 / 6.80 |
| Galaxy Expert | 47 / 137 / 137 of 137 | 162 / 170 | 24 | 2.98 / 6.80 |
| Volatile Reaction 0:20–0:44 Hard | 21 / 48 / 49 of 55 | 61 / 78 | 47 | 3.85 / 15.90 |
| Volatile Expert | 20 / 49 / 51 of 55 | 62 / 78 | 64 | 3.59 / 15.59 |

- Galaxy Hard now plays lane 1 at 216,772 ms, 92 ms after lane 0. Both fingers on the other hand are too close to surrounding strikes. The earlier accent pass required 95 ms to the sibling key, leaving a measured attack unplayed. Expert already played it. The remaining eight flux misses and four network misses per level show why the paired score alone can mislead.
- Volatile gains 20,060 ms on both levels and 37,378 ms on Expert. The latter is only 73 ms from a preceding chord and fails Hard clearance. Both levels still skip paired attacks at approximately 30.379, 41.842 and 43.208 s. Hard also skips 42.439 s. A late gesture near 22.853 s remains on both. Listen to these before proposing broader insertion.
- Over all 30 whole recordings, Hard and Expert keep all 13,293 chords, 2,756 holds and 1,185 rests. Adjacent repeated fingers within 200 ms changed 1,553 → 1,550. Four-single stream windows changed 5,823 → 5,974 and hand changes 20,240 → 20,388. Only three handstream windows under the three-key definition. These counts cannot establish physical comfort. Galaxy Hard/Expert have 432/610 chords, 8/68 jacks, 841/893 streams, 71/72 holds and peak rates of 15/17 keys per half-open second.
- [All difficulties and clocks](overview.csv), [individual windows](windows.csv) and [raw heads, geometry and digests](outputs/) retain the less favorable results. Accuracy on nearby reference targets does not measure raw output latency.

## How to change this safely

The analysis in `sustain.js` already computes a positive log spectrum difference every 8 ms. `groove.js` keeps the old transient clock unchanged and emits a separate list of isolated attacks. Compare the peak with the local median and the strongest rise 16–40 ms earlier. The immediately adjacent frames overlap the strike. At least 1.65× local background and 1.6× preceding shoulder are required. A distinctly isolated tail can support a compact syncopation. An evenly spaced subdivision needs less trailing contrast. A second route accepts corroboration by an envelope or a strong pulse on the mixed-sound clock.

`timeline.js` carries the measurements without modifying the composition search. `engine.js` runs `recoverStrikes` in `strike.js` after timing lock and before optional high-density detail. It can add one tap per interval longer than a second on balanced or technical Hard/Expert, confidence 0.1 and density at least 1. No synthesis of missing beats from a grid. Veto silence, sustained spans and ≥600 ms rests. Search both sides of every finger including releases, with over 200 ms for the same finger, 80/65 ms between gestures and at most 18 keys in a closed second. Keep the chart ordered, preserve every previous note object and expose the new gesture in trace lineage. No extra FFT, model, network or runtime dependency.

[Counterfactual comparison](arms.csv) holds fingering and clipping constant on the 25 historical recordings. The broad arm treats every original transient ≥1.65× as isolated. Regular-only fills balanced slots with leading contrast. The isolated arm allows a clean tail in compact syncopation. The backed arm uses only corroborated mixed-sound attacks. Arms can compete for the same second.

| Arm | Added | Flux gain | Network gain |
|---|---:|---:|---:|
| Broad | 706 | 480 | 215 |
| Backed | 13 | 12 | 8 |
| Regular only | 122 | 110 | 84 |
| Isolated | 197 | 181 | 124 |
| Combined | 207 | 190 | 129 |

Broad selection failed majority support on the network clock. The combined approach preserves more backed attacks in irregular passages. It is deliberately conservative. These ablations are retrospective. The reserve was scored only after freezing the runtime. Future work needs a new holdout. Avoid making a song or a file hash an input to the runtime.

## Integration evidence

Linux Cloud, Node 22.24.0, Python 3.13.5, FFmpeg 7.1.5, Playwright Core 1.57.0, local byte-range HTTP server for Web, file URLs for Full/Lite. Browser audio output used a virtual PulseAudio sink. Times describe this host and include runs under concurrent load.

| Check | Result | Scope |
|---|---|---|
| Clean archive, npm ci, typecheck, unit, build | PASS | 316/316 tests. Two local release builds, identical [verification digests](build.json). 175 ZIP entries. Extracted SDK validated First Signal and Lunar. |
| [Original labeled benchmarks](controls.json) | PASS | V2 239/388 required hits, reprise-1 388/388 across all four levels. No new losses on 24 intonation fixtures. [Layer ablations](roles.json) show 52 added-stem hits and zero ghost hits at muted positions or in silence. [Bend controls](bends.json) have zero extra heads. |
| [Settings](density.csv) and [stress](stress.jsonl) | PASS | 192 chart configurations across two songs with paired tracing, seeds, 0.55/1/1.45 densities, compact/standard, balanced/technical. Peak 17 in those charts. Another 96 four-level sets generated twice, up to ten minutes. Long analysis 11.936 s. Peak process RSS 254,556 KiB including prior cases. No claim about retained heap or a speedup. |
| Web and Lite | PASS | Chromium, Firefox and WebKit. V2 default, reject corrupt and silent audio, V3 worker, all four levels, progress, cancellation with prior chart intact, quiet input, density, save/reopen, keyboard play and replay. |
| Full | PASS on isolated run | Chromium and Firefox passed directly. WebKit timed out at 20 s on initial navigation under load, then completed the same test when run alone. |
| Web dashboard, Lite account recovery | PASS | Chromium. Original dashboard keyboard assertion passed. One success cannot close the previous intermittent transport and Firefox replay findings. |
| First Signal and pack lifecycle | FAIL on WebKit Full | 8/9 combinations passed, including Firefox on all editions. WebKit Full exceeded the unmodified 9 s navigation limit both under load and alone, before reaching pack operations. |
| Chromium warm batch | PASS | One 24 s WAV. x1 1,088 ms, x10 6,780 ms, x100 54,887 ms. All repeated saved charts checked. Warm repeated generation on one source does not model 100 independent decodes. Cancel at 78% retained saved charts. |
| Blind comparison and two-second audio inspection | PASS | All three engines opened eight takes including MP3/WAV alignment and wrong-file checks. Click overlays on four review passages verified at sample resolution. Chromium used a touch viewport for the player. |
| New Galaxy Hard strike | PASS | A trusted automated F at excerpt 17,972 ms stored a +16.15 ms MARVELOUS. No Fail, autoplay off. The rest was deliberately left unplayed. Live and replay agreed on 150 points and 0.53%. This exercises one event, not player preference. |
| Physical MacBook/Redmi, Safari, subjective comparison, official macOS workflow | NOT RUN | No device access. The full seasonal, theme, layout and release matrices were outside this local engine run. |

The [browser logs](qa.log) include all attempts. An independent WebKit Full test installed the local Lunar pack, checked ten viewports and reached gameplay with audio and pause. A cross-content test on Chromium Lite generated two V3 projects, installed and played First Signal, then verified both saved projects and replay. On WebKit Full that same added test first timed out waiting for Skip intro. With passive navigation timing logs it then completed First Signal gameplay, retained both projects and passed replay. DOMContentLoaded took 13.46 s and 8.97 s on the two navigations of that diagnostic run. This confirms the post-start flow can work. Startup variability and the 9 s qualification failure remain unresolved.

[WebKit startup isolation](startup.jsonl) timed the shipped 97,182,534-byte Full HTML at 11,776 and 13,185 ms to DOMContentLoaded. Removing all 48 embedded media assets in a disposable diagnostic copy gave 5,071 ms. Replacing long attributes with 32 KiB comment chunks gave 13,099 and 11,486 ms. The transformation was reversible. The sample is small, and host steal varied from 5.9% to 13.6%. Large embedded media are a material contributor. The alternative showed no consistent advantage and was discarded. The profiling deadline does not change the pack gate. Treat Full startup as an outstanding product risk on slower machines.

### Native decoding

[Actual worker imports](media/) used the original MP3s and verified progress, persistence and the playback source. Numbers below show Hard/Expert matches at 25 ms against the flux clock, then the same comparison after subtracting the measured decoder displacement. No fitted shift was used to generate charts.

| Browser | Volatile time, raw → aligned | Galaxy time, raw → aligned |
|---|---|---|
| Chromium | 10.41 s, 62/61 → 62/61 | 14.15 s, 164/163 → 164/163 |
| Firefox | 6.53 s, 62/61 → 62/61 | 13.91 s, 161/163 → 161/163 |
| Linux WebKit | 18.56 s, 22/23 → 60/60 | 33.58 s, 15/15 → 161/161 |

WebKit measured 553 samples (25.08 ms) of additional lead at 22,050 Hz. The existing seek-safe WAV path plays in that decoded time base. Applying a global 25 ms correction would be unjustified. Chromium 3× CPU slowdown with four reported cores selected compact mode and took 16.51 s on Galaxy, 164/163. This is emulation. [Shifting input by known leading silence](phase.csv) still changes Volatile note selection significantly. Minimum agreement F1 against its own original chart at 25 ms is 0.7327 Hard and 0.6920 Expert versus Galaxy 0.9370 and 0.9358. The same PCM and settings reproduce exactly. Different decodes need separate review.

## Reproduction

Run from the repository root. The stored audit works without audio or network models. For fresh generation set the shell variable AUDIO to the authorized private directory. Omit that argument to process only project recordings. Match the pinned FFmpeg build for PCM equality. For the five reserve references, run the flux command with NumPy and the network command with the existing isolated madmom research environment. Never add these dependencies to the game.

```sh
node scripts/audit-v3-reprise.mjs
tmp=$(mktemp -d)
python3 scripts/reference-v3-accents.py flux "$tmp/refs" --lunar-reserve
python3 scripts/reference-v3-accents.py network "$tmp/refs" --lunar-reserve
diff -r benchmarks/v3-reprise/references "$tmp/refs"
node scripts/benchmark-v3-accents.mjs --reprise "$tmp/outputs" "$AUDIO"
diff -r benchmarks/v3-reprise/outputs "$tmp/outputs"
node scripts/project-v3-reprise.mjs "$AUDIO" > "$tmp/arms.csv"
cmp "$tmp/arms.csv" benchmarks/v3-reprise/arms.csv
node scripts/benchmark-v3-acceptance.mjs "$tmp/controls"
node scripts/benchmark-v3-roles.mjs --reprise > "$tmp/roles.json"
node scripts/benchmark-v3-bends.mjs --reprise > "$tmp/bends.json"
for part in development reserve
do
  node scripts/benchmark-v3-intonation.mjs "$part" --reprise > "$tmp/$part.json"
done
node scripts/benchmark-v3-phase.mjs --reprise "$AUDIO" > "$tmp/phase.csv"
node scripts/check-v3-accent-density.mjs --reprise "$AUDIO" > "$tmp/density.csv"
node scripts/stress-v3.mjs "$tmp/controls/Signal-Shift.wav" > "$tmp/stress.jsonl"
```

The study used the archived V2 charts for the 25 and fresh V2 for the five after freeze. The initial 25 ablations used cached analysis. A fresh decode and generation reproduced all 250 arm rows byte for byte. Each combined result was checked against the fresh candidate note digest. Reference attack times are used only by offline scoring. Archive and verify with the repository workflow.

```sh
npm ci
npm run typecheck
npm test
npm run build
npm run release:local
export RF_QA_BASENAME=$(python3 scripts/build-local-release.py --basename)
zip="artifacts/v0.5.0/$RF_QA_BASENAME.zip"
python3 scripts/verify-release-artifact.py "$zip" --web dist
python3 -m zipfile -e "$zip" "$tmp/rc"
export RF_QA_ROOT="$tmp/rc" RF_QA_WEB_ROOT="$tmp/rc/Web" RF_QA_EVIDENCE="$tmp/evidence"
export RF_QA_PRACTICE=1 RF_QA_RECOVERY=1 RF_QA_SAVE=1 RF_QA_HARDENING=1
node scripts/browser-v050-packs.cjs chromium firefox webkit
node scripts/profile-v3-startup.cjs "$tmp/rc/$RF_QA_BASENAME-Full.html" "$tmp"
node -e "require('./scripts/browser-v050-packs.cjs').serving().then(s => console.log(s.base))"
```

Use the printed URL as URL in another shell with the same paths. Set NODE_PATH to the workflow's Playwright installation. Substitute each browser and both standalone file URLs in the acceptance test. The generator defaults to V2, so the tests select V3 explicitly.

```sh
RHYTHM_FORGE_URL="$URL" npm run browser:test
node scripts/browser-v3-acceptance.cjs chromium "$URL" "$tmp/controls/Signal-Shift.wav" batch
node scripts/browser-v3-acceptance.cjs webkit "file://$tmp/rc/$RF_QA_BASENAME-Full.html" "$tmp/controls/Signal-Shift.wav" with-pack
node scripts/browser-v3-decoding.cjs chromium "$URL" "$AUDIO" volatile
node scripts/browser-v3-decoding.cjs chromium "$URL" "$AUDIO" galaxy
node scripts/browser-v3-decoding.cjs chromium "$URL" "$AUDIO" throttled
node scripts/prepare-v3-recovery.mjs "$AUDIO" "$tmp/rc/$RF_QA_BASENAME-Lite.html" "$tmp/Play.html" --reprise
node scripts/render-v3-groove.mjs "$tmp/Play.html" "$tmp/Hear.html" --listen
node scripts/browser-v3-accents.cjs "$tmp/Play.html" "$AUDIO/rc-playtest/galaxy.wav" --reprise
node scripts/browser-v3-recovery.cjs chromium "file://$tmp/Play.html" "$AUDIO/rc-playtest/galaxy.wav" mobile "$AUDIO"/*Galaxy_Collapse.mp3
node scripts/browser-v3-listen.cjs chromium "$tmp/Hear.html" "$AUDIO"/*Galaxy_Collapse.mp3 "$AUDIO/rc-playtest/galaxy.wav"
```

### Human review

Open Play.html locally in a private window. Use the same device, wired output when available, 1× and unchanged offset. Play Volatile Hard A then B. Select the original Galaxy MP3 once, then play Galaxy Hard B then A and Expert A then B. The optional fourth pair checks sustained notes. Pairs 1–3 now use the actual whole-import chart hashes and include 1.2 s lead-in. Tap M for early, late or skipped sounds. Record natural hand changes and LN comfort, including ties. Use the built-in summary before closing. Only then open Hear.html for the two-second regions and synchronized click comparison. No private recording is embedded.

A productive next engine experiment is to stabilize event selection under small decoder changes. Preserve the frozen controls and compare per-gesture changes in the two owner passages before considering wider recovery. Keep the default and status decision separate from engine experiments.
