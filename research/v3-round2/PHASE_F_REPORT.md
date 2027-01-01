# Phase F — two independent miss diagnoses

## Decision

**Overall rescue: FAIL. Keep the detector and clarity-4 unchanged.** The frozen sustain/onset synthetic passed, but the offline cue did not produce an onset near 43,208 ms, and its extra activity around the four Volatile windows is too noisy to justify adding notes. The geometry probe reproduced the 43,208 ms rejection exactly; it does not provide independent musical evidence that the attack is a valid syncopation.

The decision criteria were recorded before opening the four real windows in [PHASE_F_HYPOTHESES.md](PHASE_F_HYPOTHESES.md). They require both 30,379 ms and 43,208 ms to match both reference clocks within 25 ms on Hard and Expert, retain the positive at 41,841 ms, add nothing near 42,439 ms, keep 80 ms spacing, and add no unsupported notes. No runtime or chart note was added, so the two misses remain misses and the overall criterion fails.

## Fixed sweep configurations by window

This table records the prior threshold sweep; it was not rerun or retuned in Phase F. Every cell is the number of inserted notes across Hard and Expert for that window.

| Configuration | 30,379 | 43,208 | 41,841 | 42,439 | Result |
|---|---:|---:|---:|---:|---|
| base | 0 | 0 | 0 | 0 | FAIL |
| transient-135 | 0 | 0 | 0 | 0 | FAIL |
| shoulder-130 | 0 | 0 | 0 | 0 | FAIL |
| rms-120 | 0 | 0 | 0 | 0 | FAIL |
| combined | 0 | 0 | 0 | 0 | FAIL |

The combined sweep's 30,379 ms transient was 30,378.24 ms, with an event at 30,371.79 ms, but the nearest contrast was 30,328.56 ms: a 49.67 ms separation, outside the required 8 ms. At 43,208 ms the combined sweep had a transient at 43,201.59 ms, contrast at 43,204.22 ms, and event at 43,211.79 ms with confidence 0.09950. Those cues passed that configuration's existing 0.09 event-confidence floor, leaving placement geometry as the isolated rejection.

## Hypothesis A — 30,379 ms contrast timing

**Status: BLOCKED as a causal explanation; the candidate cue is unsafe.** The code shows different temporal support: transient rise compares adjacent 8 ms spectra; contrast is computed against a spectrum 16 ms earlier, then `contrastPeaks` requires a local maximum against shoulders 16–40 ms before and after. It also applies a 1.5× shoulder check, a trailing-tail veto, and a local mean/RMS check across about 512 ms. Here the brief spectrum asks for a 20 ms window; the power-of-two frame is 512 samples at 22.05 kHz (about 23.2 ms), advanced every 8 ms. A sustained or busy spectral bed can therefore affect the slower aggregate cue differently from the fast rise. This is consistent with the 49.67 ms mismatch, but the saved measurements do not include the underlying contrast curve or per-band contributions, so they do not identify which veto fired at 30,379 ms.

The small synthetic gate passed with the fixed offline band-energy novelty detector: sustained 220 Hz tone alone produced zero events; adding a new two-partial attack at 1,200 ms produced one event at 1,203.256 ms, with no other post-100 ms event. This only demonstrates the behavior on the specified synthetic signal; it does not validate the cue on a dense musical mix.

On the authorized Volatile MP3, the fixed cue emitted seven events in the ±300 ms window around 30,379 ms, four without either saved reference within 40 ms. One event at 30,376.771 ms matched the flux and network labels, but another at 30,428.653 ms did not. The unchanged runtime analyzer had no transient or contrast within 100 ms in the base crop; its nearest event was 30,371.791 ms (confidence 0.17372). Under the prior combined sweep, the transient returned but still did not coincide with contrast. The cue also produced seven events around 41,841 ms (five unsupported) and eight around 42,439 ms (seven unsupported). These outputs rule out promoting this fixed cue directly to note insertion.

## Hypothesis B — 43,208 ms local geometry

**Geometry isolation: PASS. Musical interpretation: BLOCKED.** Hard and Expert both have fixed neighboring heads at 42,793 and 43,374 ms. The combined-sweep candidate at 43,201.59 ms is 408.59 ms after the left head and 172.41 ms before the right head, or 70.325% through the 581 ms gap.

The candidate clears the other placement checks: nearest-head clearance is 172.41 ms (at least 80 ms), its larger side is 408.59 ms (at most 420 ms), and the total gap is 581 ms (under 600 ms). It fails only the allowed subdivision ratio check:

- `min(|a−b|, |2a−b|, |a−2b|) = 63.77 ms`, above the 16 ms tolerance.
- The nearest allowed position is exactly two-thirds through the gap at 43,180.333 ms, 21.257 ms before the measured candidate.

Using the measured transient, contrast and event offsets (contrast +2.63 ms, event +10.20 ms, confidence 0.09950) with the already-tested combined configuration's 0.09 confidence floor, the actual `recoverSubdivisions` function rejected the candidate on both Hard and Expert. An exact two-thirds synthetic control with the same anchors and cue strength was accepted on both levels. This confirms the local ratio gate is the blocker after detector gates pass. The evidence does not establish whether the attack is a real syncopation; a separate frozen rhythmic cue or independent human attack label is still missing.

The same fixed offline novelty cue produced five events in the 43,208 ms window, one unsupported by both saved references, but none within 80 ms of the target. Its nearest supported cue was 43,370.422 ms, aligned with the next chart head at 43,374 ms. It did not rescue the miss.

## Controls and per-window readout

The unchanged charts retain the 41,841 ms positive in Hard and Expert. The four Phase F window readouts from the base runtime analyzer and fixed offline cue are:

| Center | Runtime transient / contrast near target | Runtime event near target | Offline cue count / unsupported | Outcome |
|---:|---|---|---:|---|
| 30,379 | none / none within 100 ms | 30,371.791 ms, confidence 0.17372 | 7 / 4 | target cue at −2.229 ms, but noisy and not charted |
| 43,208 | none / none within 100 ms | 43,211.791 ms, confidence 0.09950 | 5 / 1 | no offline cue within 80 ms; geometry rejects measured candidate |
| 41,841 | 41,840.906 ms / none within 100 ms | 41,826.848 ms, confidence 0.11268 | 7 / 5 | existing chart head retained on both levels |
| 42,439 | 42,437.251 ms / none within 100 ms | 42,451.701 ms, confidence 0.43011 | 8 / 7 | no insertion; 80 ms spacing guard remains intact |

The fixed cue's extra detections are reported against the two saved reference sets, not treated as ground-truth audio labels. No chart additions were made, so no note was added without support and the saved 80 ms protection remains unchanged.

## Limits and next step

The MP3 used was `public/winter/volatile-reaction.mp3`, SHA-256 `8d372ccf129bc82c8b9a67a0e65f63af28a781e9bf98cd2c9a87326017b95b50`, matching the saved reference. No reserve or transfer recording was opened. There is no Galaxy MP3 with the exact saved SHA in this checkout, so this work makes no Galaxy runtime claim. The offline cue is a diagnostic implementation, not a runtime variant, and there was no player or device review.

If revisiting 30,379 ms, first export only the local raw contrast/rise curves and per-band contributions outside Git, then test whether the pre-shoulder, tail, or broad mean/RMS specifically suppresses the candidate. Do not expand the cue to note insertion unless a frozen independent Volatile window set shows the overall criteria pass. For 43,208 ms, keep the geometry rule; seek a separate rhythmic or human-labeled justification before considering a syncopation path. Any later PASS still requires a newly frozen independent evaluation set, an exact-SHA Galaxy source, and player/device confirmation before proposing a revision.

Numeric output: `/tmp/rf-v3-round2-phase-f/v3-round2-phase-f.json` (outside Git). Reproduce with `RF_NUMERIC_OUTPUT=/tmp/rf-v3-round2-phase-f node research/v3-round2/phase-f.mjs`.
