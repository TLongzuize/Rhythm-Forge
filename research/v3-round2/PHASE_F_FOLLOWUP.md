# Phase F follow-up — local contrast and exact-SHA Galaxy

Date: 2027-01-01. **Decision: keep the detector, runtime, tests, and clarity-4 unchanged.** The small independent novelty cue passes its frozen synthetic gate but fails the complete Volatile rescue gate. The exact-SHA Galaxy source is now available locally, so the current baseline analyzer and saved Hard/Expert chart were checked over 200–220 s; no candidate variant was eligible to run there.

## Sources and scope

- Volatile Reaction: `public/winter/volatile-reaction.mp3`, SHA-256 `8d372ccf129bc82c8b9a67a0e65f63af28a781e9bf98cd2c9a87326017b95b50`.
- Galaxy Collapse: `/Users/thanhlong/Desktop/Projects/rhythm-forge/validation/audio_file_to_test/OnlyMP3_to_-__-_Galaxy_Collapse.mp3`, SHA-256 `3f9ff06b882be0d6e556e4e66ce68122bb81e85a0ab020c0ad2024c12a6cd30a`, matching the saved Galaxy reference.
- The analyzer diagnostic uses 22,050 Hz mono PCM in memory. It writes only numeric data to `/tmp/rf-v3-round2-contrast/v3-round2-contrast-diagnostic.json`; no audio or PCM was saved or copied. No reserve or transfer recording was opened.
- Contrast and rise curves cover ±300 ms around the four authorized Volatile centers, with the three runtime contrast contributions grouped at <350 Hz, 350–1,700 Hz, and 1,700–7,600 Hz. The analyzer implementation was copied to a temporary directory for instrumentation; its Galaxy events, transients, contrasts, isolated peaks, and pulse cues exactly matched the uninstrumented runtime analyzer.

## Exact contrast rejection at 30,379 ms

The closest raw local contrast maximum is timestamped **30,375.179 ms** (−3.821 ms from the target). The curve frame is at 30,384 ms because `contrastPeaks` interpolates the peak time between adjacent frames. At that peak, the default gates evaluate as follows:

| Gate | Measured | Default condition | Result |
|---|---:|---:|---|
| Minimum level | 22.018690 | ≥10 | Pass |
| Pre-shoulder, 16–40 ms | shoulder 12.431160; ratio **1.771250** | ≥1.5× | Pass |
| Post-tail, 16–40 ms | tail 13.777991 | peak > tail | Pass |
| 512 ms local mean | 14.835965 | mean ≥2 | Pass |
| Strong-peak exception | 22.018690 vs. 2.6×mean = 38.573509 | peak ≥2.6×mean | No; the RMS check remains active |
| Local RMS | 18.533366; ratio **1.188057** | ≥1.6×RMS | **Fail** |

The actual suppressor at the peak aligned with 30,379 ms is the **mean/RMS clause, specifically its RMS ratio**. The peak still fails even the previously tested 1.20× override, so lowering the 1.5× shoulder check or the RMS factor to 1.20 cannot admit this peak. Its three contrast-band contributions are `[0.168859, 2.641797, 19.208035]`; the rise sample at that frame is 48.216129.

There is a separate peak at **30,328.563 ms**, 50.437 ms before the target. It passes the combined sweep but is not coincident with the returned transient at 30,378.24 ms (49.67 ms apart). Its shoulder ratio is 1.464801 and RMS ratio is 1.342194: the base settings reject it at **both** the 1.5× shoulder and 1.6× RMS checks; shoulder-130 alone still fails RMS, and RMS-120 alone still fails the shoulder check. The tail is clear and its mean is above 2. Its band contributions are `[0.896834, 4.174588, 14.803971]`, with rise 42.594021. This peak does not solve the required 8 ms agreement.

The neighboring windows separate the gates further:

| Center | Nearest raw contrast maximum | Pre-shoulder ratio | Tail clear? | RMS ratio | Gate result |
|---:|---:|---:|---|---:|---|
| 43,208 | 43,204.220 ms (−3.780) | 1.336936 | Yes | 1.238454 | Base fails both shoulder and RMS; combined passes |
| 41,841 | 41,838.784 ms (−2.216) | 1.459692 | Yes | 1.565331 | Base fails both; combined passes. Existing Hard/Expert positive remains charted |
| 42,439 | 42,439.278 ms (+0.278) | **1.004592** | Yes | 1.753606 | **Pre-shoulder alone fails every tested shoulder factor**, including 1.30 |

At 43,208 ms the combined detector has transient/contrast/event evidence, but the measured candidate remains 21.257 ms from the nearest permitted two-thirds subdivision. Its ratio error is 63.77 ms against a 16 ms limit. The saved pulse-target data has no separate rhythmic cue within ±300 ms of 43,208 ms. The two saved attack labels are at 43,204.13 and 43,210 ms; they support an onset but do not independently support a syncopated rhythmic interpretation. Keep the geometry rule unchanged.

## Frozen small-candidate gate

The test order and thresholds remain those in `PHASE_F_HYPOTHESES.md` and `PROTOCOL.md`.

| Check | Result | Evidence |
|---|---|---|
| Fixed synthetic sustain/onset gate | **PASS** | Sustain only: 0 events. Added two-partial attack: 1 event at 1,203.256 ms; no other events after 100 ms |
| Independent novelty cue on four Volatile windows | **FAIL** | At 30,379 ms, 7 cue events and 4 unsupported; at 43,208 ms, none within 80 ms. The full frozen rescue condition still fails |
| 30,379 and 43,208 rescued on both Hard/Expert | **FAIL** | No new chart heads |
| 41,841 positive preserved | **PASS** | Existing chart head remains in Hard and Expert and agrees with both saved labels |
| No insertion near 42,439; 80 ms rule | **PASS** | No added heads; saved geometry/spacing protection remains |
| No unsupported new Volatile notes | **PASS** | No chart notes were added |
| Overall Volatile rescue hypothesis | **FAIL** | Partial results do not pass the frozen gate |

Because the candidate fails Volatile, it was not run as a Galaxy variant.

## Galaxy baseline

The exact-SHA Galaxy MP3 was decoded directly from its existing path. The current runtime analyzer processed 198.600–221.400 s, providing 1.4 s of context around the 200–220 s excerpt. It returned 270 events, 191 transients, 171 contrasts, and 186 pulse cues in the excerpt. Instrumentation output matched the unmodified analyzer on all checked signal arrays.

| Clarity-4 level | Chart heads | Flux matches / refs | Network matches / refs | Joint matches / common refs | Unsupported baseline heads |
|---|---:|---:|---:|---:|---:|
| Hard | 178 | 164 / 170 | 144 / 149 | **137 / 149** | 9 |
| Expert | 187 | 163 / 170 | 145 / 149 | **137 / 149** | 17 |

The **137 shared matches** remain present in both Hard and Expert at baseline. Since no Volatile candidate passed, there is no Galaxy candidate comparison and no claim about candidate-side unsupported notes or broader gameplay regressions.

## Results and limits

| Item | Status |
|---|---|
| Identify the actual 30,379 ms contrast gate | **PASS** — local RMS ratio is 1.188057; pre-shoulder and tail pass |
| Independent cue on the frozen synthetic | **PASS** |
| Complete Volatile candidate gate | **FAIL** |
| 43,208 ms independent rhythmic justification | **BLOCKED** — no saved standalone pulse cue or independent syncopation label |
| 41,841 positive and 42,439 guard | **PASS** at unchanged baseline |
| Exact-SHA Galaxy runtime/chart baseline | **PASS** — 137 shared matches in Hard and Expert |
| Galaxy candidate safety test | **BLOCKED / not run** — no candidate passed Volatile |

This is an offline analyzer and saved-label check on the specified excerpts. It does not include player review, device review, or a candidate behavior check on Galaxy. No runtime, tests, defaults, or charts changed.

Reproduce the local curves and Galaxy baseline with:

```sh
RF_NUMERIC_OUTPUT=/tmp/rf-v3-round2-contrast \
RF_GALAXY_AUDIO_PATH='/Users/thanhlong/Desktop/Projects/rhythm-forge/validation/audio_file_to_test/OnlyMP3_to_-__-_Galaxy_Collapse.mp3' \
node research/v3-round2/contrast-diagnostic.mjs
```

The run requires the exact-SHA Galaxy MP3 at that local path. The only suitable next evidence for 43,208 ms is a separately frozen rhythmic cue or independent attack/rhythm annotation; until then, keep subdivision geometry and the detector unchanged.
