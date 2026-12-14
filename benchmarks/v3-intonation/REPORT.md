# Sustained passages and playback clocks

The starting chart is pulse-1 at 49c48c04c9ec8a4d003f8aa27cc9bf29a4e956d3. The new intonation-1 composer is 99cdb802c8dced798ee60e9019af2187ec88f509. The playback follow-up and [verified local build](build.json) are 36da37f9e6cede1bcb1998ad7e7bae6cd57aa0ac. See the [protocol](PROTOCOL.md) and [subsequent groove work](../v3-groove/PROTOCOL.md). V2 stays default. Experimental status remains warranted.

## Changes

- In src/v3/intonation.js the short and drift-tolerant log spectral differences use the existing 8 ms frames. A continuous midrange, occasional strong peaks and limited broadband activity enable the line detector. Local note rate sets the threshold. It favors distinct beginnings over energy returning during a decay. The result is a set of measured attacks and time ranges. Existing measured waveform edges and hold constraints take priority. The attack guide runs before path and lane selection in Balanced or Technical Hard and Expert at the usual 0.1 confidence setting.
- A stable dominant partial gives a rough pitch register. When feasible the layout follows rising and falling movement, with lookahead to leave space for the next key. This signal is sensitive to harmonics. It can disagree with a melody buried in a mix. Fingering and release validation still operate on the actual notes.
- The first version removed too much in quiet and fast bowed lines. A separate noisy vibrato and tremolo challenge produced up to 99 phantom keys in one prototype. A continuous, moving harmonic series with a consistent envelope for at least 960 ms suppresses false reattacks on all difficulties. A looser filter hid separate notes over a pedal tone. The current filter checks for interruptions. There are zero extra keys after the initial 250 ms across 36 continuous bends on all four difficulties. See [the raw sweep](bends.json).
- The existing pulse pass stays in place in dense music. In particular the original three player segments and two additional windows have identical head times to pulse-1. This iteration does not explain the reported timing errors on those passages.

## Musical checks

Each entry is matched heads / unique head times / labelled onsets. The matcher uses a one-to-one assignment within 25 ms. Chords count once. The four former holdout clips were available for development, so the Expert gate now measures regression against known examples. The raw [scores](recording-scores.csv), [timing](timing.json) and [geometry](patterns.csv) retain unfavorable results.

| Reference | Hard before → after | Expert before → after |
| --- | --- | --- |
| Four known Leveau clips | 125/198/166 → 148/164/166 | 128/211/166 → 153/169/166 |
| Eight other Leveau clips | 220/305/302 → 237/322/302 | 228/332/302 → 247/353/302 |
| Five piano MIDI cuts | 1138/1347/1949 → 1186/1261/1949 | 1239/1538/1949 → 1263/1361/1949 |
| Six machine-reference windows | 529/734/610 → 529/734/610 | 550/825/610 → 550/825/610 |

Expert reaches 90.53% precision and 92.17% recall on the four known clips. Violin2 matches 67/73, guitar2 35/36, piano1 19/19 and classic2 32/38. Expert precision on the other eight is only 69.97%. The same four clips under low gain yield 145/161/166, simulated room 150/169/166 and MP3 153/168/166. The [432 sensitivity rows](sensitivity.json) pass the relative loss limits. Several variants miss 90%. Dense MIDI labels include secondary voices that a four-key game can legitimately omit.

The new [reserve](motion-reserve.json) uses three seeds of the [development](motion-development.json) renderer, first evaluated after freezing the implementation. On the bowed melody, the count of directionally correct consecutive matched single-key pairs changes from 70/150 to 116/162 Hard and 69/135 to 130/161 Expert. Expert catches 302/310 entrances versus 286/310, and paired errors later than 10 ms drop from 167 to 23. Short finger recovery warnings rise from 4 to 12. In three quiet-over-pedal Expert cases, hits rise from 114 to 143 of 150, but early errors beyond 10 ms rise from 11 to 28. The controlled melody is encouraging but cannot establish feel. In classic2 Hard and Expert both have 43 heads with 4 holds. Hard has 52 keys with 9 chords and 22 switches. Expert has 56 keys with 13 chords and 18 switches.

## Browser playback

V3 analyzes an OfflineAudioContext at 22,050 Hz. Gameplay uses a media element. Two browsers can decode the same MP3 to different PCM origins. On the owner's full Galaxy recording, [WebKit](media/decode-webkit.json) on Linux decoded 553 samples later than FFmpeg in all four probes. Chromium and Firefox measured zero. A 25.08 ms shift can spoil a comparison against FFmpeg even if the chart and playback use the same timeline. Both raw and decoder-relative scores are retained. A separate issue was the occasional media duration of 417.192 s for a 407.118 s decode. Playback sometimes jumped to a different part of the song. Removing the ID3 picture in a test did not reliably restore accurate seeks.

For an imported V3 MP3 with missing metadata or a duration difference over 150 ms, the loader tries Web Audio decoding again under the serialized decode queue. It checks decoded duration against chart duration within 50 ms, then uses a temporary 16-bit WAV object URL. The app keeps the original Blob, identity, replay data, timing and settings. Abort, account switch, source replacement and stale callbacks are guarded. Limits are 32 MiB compressed and 80/160 MiB decoded audio on compact/standard configurations, with stereo-based preflight. An exceptional conversion can use significant **additional** memory for the WAV, source and native decoder. It uses 22.05 kHz when 44.1 kHz would exceed the decoded budget. Conversion failure leaves the native source and warns. Accurate duration cannot guarantee an accurate seek.

The [WebKit comparison](media/media-webkit.jsonl) uses the real helper and a dedicated virtual output. It correlates three overlapping 650 ms windows per seek against the FFmpeg waveform. The original sometimes plays correctly at zero, but at 216 s the best matches were roughly 134 seconds away. With correction active, all 12 windows at 0/200/216/330 s matched within 16–21 ms of the reported media time including decoder priming and monitor latency. Temporary audio was 35,907,884 bytes. Preparation took 3.33–4.92 s. A 100 ms gross seek check is independent of the musical 10/25 ms tests. [Firefox](media/media-firefox.jsonl) had up to 69 ms discrepancy and [Chromium](media/media-chromium.jsonl) 18 ms with this virtual monitor. Neither needed conversion. The WebKit UI run used the native path when the MP3 duration was correct. No physical speaker, display, touch or device measurements were made. The previous A/B used aligned WAV excerpts. These MP3 findings cannot be assigned as the cause of that feedback.

## Recheck

Use Node 22, Python 3.13, FFmpeg, numpy, scipy and Playwright 1.57.0. For the exact historical release build check out 36da37f in a separate working directory. The decoder and monitor scripts were committed in dfd3a66. The [complete check log](browser-status.txt) covers 297 unit tests, dashboard, all 9 V3 browser/edition combinations, 3 pack runners covering all editions, 27 seasonal cases, 3 review runs and 4 full MP3 runs. An earlier dashboard invocation omitted the web server. A WebKit Full reload timed out in the splash fade and a Full Lunar check waited for its welcome artwork. Both passed unchanged on retry and again on the playback build. The intermittent timing cause remains unresolved.

~~~sh
node scripts/check-v3-pulse.mjs --intonation
node scripts/benchmark-v3-intonation.mjs reserve
node scripts/benchmark-v3-bends.mjs
node scripts/benchmark-v3-sensitivity.mjs "$audio" --intonation
node scripts/benchmark-v3-pulse.mjs "$audio" "$pulse_review" benchmarks/v3-pulse/targets.json --intonation
node scripts/browser-v3-decoding.cjs webkit "$served_web" "$audio" standard
python3 scripts/measure-v3-media.py webkit "$galaxy_mp3"
node --expose-gc scripts/profile-v3-revisions.mjs "$galaxy_mp3" "$pulse_checkout" "$intonation_checkout"
~~~

The virtual monitor needs Linux pulseaudio and parec. Set RF_PULSE_MODULES only if modules are outside the system search path. The [profile](profile.txt) rotates three warmed Galaxy runs and measures a process-wide peak RSS. Median analysis plus four charts rose from 3165 to 3391 ms on this host. Timing depends on concurrent workloads.
