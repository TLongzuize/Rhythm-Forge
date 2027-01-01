# Failure-mode census protocol

## Frozen scope

This offline census reads only these exact-SHA recordings:

- Volatile Reaction at `public/winter/volatile-reaction.mp3`, SHA-256 `8d372ccf129bc82c8b9a67a0e65f63af28a781e9bf98cd2c9a87326017b95b50`.
- Galaxy Collapse at `/Users/thanhlong/Desktop/Projects/rhythm-forge/validation/audio_file_to_test/OnlyMP3_to_-__-_Galaxy_Collapse.mp3`, SHA-256 `3f9ff06b882be0d6e556e4e66ce68122bb81e85a0ab020c0ad2024c12a6cd30a`.

The only scored excerpts are Volatile 20,000–44,000 ms and Galaxy 200,000–220,000 ms. The chart input is stored clarity-4 at Hard and Expert. The two reference clocks remain independent, each using the existing one-to-one ±25 ms comparator. Shared reference events use the existing `matchAttacks(flux, network, 16)` pairing rule. A shared event counts as a joint miss only when both paired labels are unmatched by the chart.

## Measurements

The script verifies both source hashes before decoding. PCM remains in memory. It records numeric output only under the absolute `RF_NUMERIC_OUTPUT` directory, which must be outside the repository. It runs the current clarity-4 generator with tracing and checks its chart notes against the stored clarity-4 snapshot. It also replays `recoverSubdivisions` over the stored clarity-3 notes and verifies the resulting heads against clarity-4, to distinguish prior pipeline misses from subdivision insertion gates.

For each unmatched reference label, the trace records nearby broad, spectral, envelope, recovery, pulse, transient, contrast, isolated-attack, and generator-lineage evidence. A mechanism is assigned at the first observed stage with a concrete rejection or displacement reason. If no trace identifies a specific reason, the report retains an unresolved category instead of inferring one. Subdivision gate values are measured against the current placement predicates, including the 80 ms clearance, 420 ms side bound, 600 ms bracket, 16 ms ratio tolerance, hold release, finger recovery, and one-second key ceiling.

Unsupported baseline heads follow the current evaluator rule. A head is unsupported when neither reference clock has a label within ±40 ms. Those counts describe the existing chart and do not by themselves prove a reference miss is false or true.

## Frozen small counterfactual

The census shows repeated rejections at `uncorroborated-envelope`, including the shared Volatile 30,379 ms event. A single mechanism-level hypothesis is eligible for a temporary offline test: a broad event already carrying `technicalRhythm` corroboration of at least `0.35` may pass this one envelope-corroboration suppressor. All existing confidence, rank, spacing, recovery, and subdivision gates remain unchanged. The tested change is an added exception tied to the existing repeated-interval evidence, not a threshold reduction or a song/time rule.

The test is PASS only if the synthetic repeated-interval case is admitted while the low-support synthetic control remains suppressed, and the authorized-window candidate charts satisfy every condition below:

1. The shared Volatile reference at 30,379 ms gains a matching note on both Hard and Expert against both Flux and Network.
2. Unsupported baseline heads do not increase for either song or either difficulty, and no new head is unsupported by both reference clocks.
3. Galaxy retains exactly 137 shared reference matches in both Hard and Expert.
4. The existing positive at 41,841 ms remains matched against both reference clocks.
5. No new head lands within ±25 ms of 42,439 ms or 43,208 ms. Every added head remains at least 80 ms from its neighboring heads.

Any failed condition means FAIL and the temporary variant is discarded. This test does not alter repository runtime or tests.

## Decision boundary

This census does not tune or patch detector behavior. Any later offline proposal must state its mechanism-level hypothesis and frozen pass criteria before testing. The minimum checks remain reducing reference misses without increasing unsupported heads, retaining the 137 shared Galaxy Hard/Expert matches, keeping the 41,841 ms positive, preserving the 80 ms barrier at 42,439 ms, and keeping the 43,208 ms subdivision geometry unchanged absent an independent rhythmic cue. Runtime, tests, defaults, and clarity-4 are out of scope.
