# Hard transition experiment after groove-1

At 200.57 and 216.77 s in Galaxy the audio evidence exists. The phrase optimizer skips an attack about 92 ms after the previous head. The Hard gap is normally 105 ms, with a 76 ms minimum for supported transitions. Test whether another repetition within four subdivisions corroborates both ends of the proposed edge. This test operates on actual candidate events, not on added grid locations.

Initial probes on the primary Galaxy and Volatile cuts allowed one to four echoes. Requiring one echo recovered three Galaxy Hard matches, but also added a head outside both clocks and changed Volatile Expert for the worse. Restrict to Hard, two attacks in the same band with at least one clear arrival and one locally rhythmic candidate. Freeze this specific rule before the following generalization check.

Use whole performances of Carol of the Bells, Frozen Star, The Ice Giants, The Machine Thinks and Village Consort, plus whole Galaxy and Volatile as known cases. Split matching into contiguous 24 s windows. Use identical settings and compare against groove-1, counting a change in the time of a head as removal and addition. Preserve every baseline guard. Added heads must have at least 70% pooled support at 25 ms from the original flux diagnostic on the five other tracks, and separately on the two known complete songs. This is a practical minimum for interventions intended to recover strong missing hits. Also require no net match loss or peak increase over one key per second on any song, no new adjacent same-lane repetition under 200 ms on Hard and positive evidence of benefit outside Galaxy. If too few changes occur to establish transfer, keep the change experimental. Do not refine the rule on these results or on the six earlier transfer songs.

## Decision

**FAIL, rejected.** On the five separate tracks the flux reference supports two of four additions. On whole Galaxy it supports five of fourteen, with one removal and a net gain of four matches. Volatile adds a short same-lane repeat and no match. Neither pooled comparison reaches 70%. This does not prove the other notes wrong. There is insufficient evidence to spend the additional effort on them.

In the primary Galaxy Hard window this same rule adds three matched times at 200569, 201575 and 216772 ms, taking the two 25 ms counts from 158/170 and 141/149 to 161/170 and 144/149. The peak stays at 13 keys per second. These attractive local scores explain why testing the whole recording matters. No production code imports this patch. The timestamps are observations, never inputs.

To repeat the experiment, run these commands from the repository root. The baseline contains the runtime only. Supply the local private audio folder for Galaxy, or omit the final argument to evaluate the six included recordings.

~~~sh
work=$(mktemp -d)
git archive 1eaa241 src package.json | tar -x -C "$work"
patch --directory="$work" -p1 < benchmarks/v3-groove/experiment/bridge.patch
OPENBLAS_NUM_THREADS=1 node scripts/experiment-v3-bridge.mjs "$work" "$audio" > "$work/bridge.json"
cmp "$work/bridge.json" benchmarks/v3-groove/experiment/result.json
~~~

The matched counts use 24 s windows starting at zero with a second of context on each available side. They can differ from the earlier isolated-window diagnostic. [Raw results](result.json) include the per-window scores and the added and removed times in milliseconds from each window start.
