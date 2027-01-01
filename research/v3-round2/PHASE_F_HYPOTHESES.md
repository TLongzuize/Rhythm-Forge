# Phase F hypothesis test — locked plan

## Scope

Offline diagnosis only. Keep `src/`, `tests/`, defaults, and clarity-4 unchanged. Do not read or score the six reserved songs or five transfer songs. The only real recording allowed in this round is the repository Volatile Reaction MP3 after verifying it against the saved source SHA. Write numeric output only under the absolute directory in `RF_NUMERIC_OUTPUT`; do not save PCM or audio.

## Frozen decision criteria

The overall rescue criterion is unchanged from the failed gate sweep: add a note matching both independent labels within 25 ms at both 30,379 ms and 43,208 ms on both Hard and Expert; retain the positive 41,841 ms chart match; add nothing within 25 ms of 42,439 ms; preserve 80 ms minimum spacing; and add no unsupported note in any of the four Volatile windows. A partial result is FAIL for the rescue hypothesis.

The small synthetic gate is intentionally narrower. On one fixed three-second signal with a sustained 220 Hz tone, (a) sustained tone alone must produce no detector event within ±30 ms of 1,200 ms and no other event after 100 ms, and (b) adding a new two-partial onset at 1,200 ms must produce an event within ±30 ms with no other event after 100 ms. These exact conditions are evaluated before opening the real recording windows. The fixed offline detector and signal are in `detector.mjs` and `synthetic.mjs`; no parameters may be changed after seeing the result.

## Hypothesis A — 30,379 ms: temporal scale and shared background

The 8 ms transient rise and the 16 ms spectral contrast are different measurements. The contrast peak detector also requires a local maximum against 16–40 ms pre- and post-shoulders and evaluates its peak against a roughly 512 ms local mean/RMS. A sustained or already busy spectral bed can therefore raise the contrast shoulder or its broad background while a fresh onset remains visible to the fast rise detector. The independent candidate cue is short-window, band-wise energy novelty against the immediately preceding frames; it is accepted for diagnosis only if it rejects a continuous sustain and detects a new onset on top of that sustain in the frozen synthetic gate.

Real-window diagnosis must report the actual nearest transient, contrast, event, their offsets from the target, and whether a contrast is within 8 ms of the transient. The finding is not evidence that the candidate should add a game note unless the overall criteria above pass.

## Hypothesis B — 43,208 ms: the candidate is off the allowed local subdivision geometry

The audio candidate is already measured, so the remaining rejection is not a transient-floor hypothesis. With fixed neighboring chart heads at 42,793 and 43,374 ms, the candidate near 43,201.59 ms is about 408.59/172.41 ms from its neighbors. `recoverSubdivisions` accepts only a near-even, 1:2, or 2:1 split with at most 16 ms ratio error. This candidate is near 70.3% of the gap, about 21.3 ms from the closest permitted 2/3 position, so local geometry can reject it while both detector evidence and event confidence pass.

The independent musical hypothesis is that this is a possible syncopated/off-grid attack rather than a subdivision. It remains unsupported for automatic subdivision insertion unless a separate frozen rhythmic or human attack cue supports that interpretation. The diagnostic geometry control uses the same note gap and cue strengths, with an onset exactly at an allowed 2/3 position; the observed candidate should be rejected and the geometry control should be accepted. This isolates the geometric gate without changing it.

## Expansion rule

Only if the synthetic gate passes, inspect the four already authorized Volatile windows with the unchanged runtime analyzer and the frozen offline cue, then run the fixed geometry control. Do not sweep thresholds or broaden to other tracks. Regardless of synthetic success, the runtime/default remains unchanged. If the complete rescue criteria fail or the evidence is insufficient, report FAIL/BLOCKED and preserve the detector. If they pass, recommend freezing a new independent evaluation set and obtaining an exact-SHA Galaxy recording plus independent musical confirmation before considering any revision.
