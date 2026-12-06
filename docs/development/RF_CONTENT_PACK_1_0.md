# RF Content Pack 1.0

RF Content Packs use the `.rfpack` extension and MIME type `application/vnd.rhythm-forge.pack`. The format is independent of the Rhythm Forge app version and the version of each individual pack.

## Binary container

| Offset | Size | Field |
| --- | ---: | --- |
| 0 | 8 | Magic bytes `52 46 43 50 0d 0a 1a 0a` |
| 8 | 4 | Unsigned big-endian manifest length |
| 12 | Declared length | Strict UTF-8 JSON manifest |
| After manifest | Sum of asset sizes | Raw asset bytes in manifest array order |

Each asset occupies one contiguous range. No gaps, compression, nesting or trailing bytes are allowed. Uncompressed containers avoid decompression amplification and allow browsers to keep one Blob per version and read ranges on demand. The format stores binary assets directly. Full standalone retains its existing HTML embedding for official media.

## Manifest schema

Every manifest requires the following fields. Unknown fields or unsupported capabilities fail validation.

| Field | Rule |
| --- | --- |
| `format` | Literal string `"1.0"` |
| `id` | Stable lowercase `publisher.pack` slug. `rhythm-forge.*` is reserved for the app. |
| `name`, `author`, `description` | Plain visible text, respectively up to 96, 96 and 600 characters |
| `version` | Three nonnegative decimal components with up to five digits per component |
| `type` | `music`, `theme` or `expansion` for importable packs |
| `capabilities` | Unique implemented values `music` and/or `theme`. An expansion can combine them. |
| `game` | Object with required inclusive `min` and optional exclusive `max` game version |
| `dependencies` | Up to 16 unique objects with `id` and `range`. Ranges use the same bounds as `game`. |
| `license` | Object with `name`, explanatory `notice`, and boolean `redistribute` |
| `assets` | Ordered array of objects with `path`, positive byte `size`, and lowercase hexadecimal `sha256` |
| `songs` | Up to 100 song definitions. Required even for a theme-only pack, which uses an empty array. |
| `artwork`, `preview` | Optional paths to pack artwork and short audio |
| `theme` | Required for the theme capability. Object with local `id`, display `name` and lowercase six-digit hex `accent`. |

Song definitions require `id`, `title`, `artist`, `audio` and `charts`, and accept optional `artwork`. Each chart reference requires a pack-unique `id`, `path` and `difficulty` of `easy`, `normal`, `hard` or `expert`. Each song supports one chart per difficulty. Local IDs use lowercase ASCII letters, digits and hyphens, up to 32 characters.

Assets use `audio/*.wav` or `*.mp3`, `artwork/*.png` or `*.jpg`, and `charts/*.json`, where filenames have a single lowercase slug and extension. Every asset must be referenced. Preview audio and artwork can reuse an indexed asset. WAV recordings use bounded mono or stereo PCM with complete RIFF chunks and consistent sample sizes and rates. MP3 recordings use contiguous MPEG Layer III frames with stable sample rate, constant or variable bitrate, and optionally ID3v2 and ID3v1 tags. The validator walks the complete MP3 stream and estimates duration from its frame samples. It checks chart duration against the recording with a 150 ms allowance for encoder padding. Free-format MP3, concatenated variable-sample-rate streams, and other trailing tag formats are outside the supported subset. The validator checks PNG chunk bounds and CRCs, and bounds JPEG frame dimensions and scan headers. Structural checks do not decode compressed media or verify every decoded sample or pixel. The game checks the current browser's media support and reports a recording decode failure at playback. Own all asset rights or include the required licenses and attribution. The app honors the pack's redistribution flag and bundles official Winter content through the game distribution.

### Chart JSON

A chart has `schemaVersion: 1`, `metadata` with `audioDurationMs`, `bpm`, `offsetMs` and `difficultyRating`, and sorted `notes`. Notes have unique `id`, integer `timeMs`, an integer `lane` from 0 to 3 and `type` of `tap` or `hold`. Holds include an integer `endTimeMs` at least 30 ms after their head. Timestamps stay within the recording and each lane disallows overlaps. The app provides the song title, creator, difficulty and final chart identity. Unified Difficulty uses validated chart geometry.

### Limits

| Resource | Cap |
| --- | ---: |
| Entire archive | 128 MiB |
| Manifest | 512 KiB |
| Entries | 512 |
| Individual recording / artwork / chart | 32 MiB / 8 MiB / 2 MiB |
| Artwork dimensions | 4,096 pixels per side and 12 million pixels |
| Notes per chart / archive | 24,000 / 240,000 |
| Supported chart duration | 1 second to 20 minutes |
| JSON structure | Depth 12 and 200,000 nodes per JSON document |
| Installed packs | 64 per browser origin |

## Architecture and lifecycle

- `src/packs/format.js` owns the parser and validation shared by the browser and SDK. `src/packs/registry.js` resolves dependencies, edition and activation state, and IndexedDB storage. `src/packs/official.js` exposes the bundled Winter and demo providers. `src/packs/manager-ui.js` renders state supplied by the app.
- Validate and Export compare the live selected catalog entry against a fresh archive scan, including ID, version, manifest, asset paths, byte ranges, checksums, and song and chart inventory. Repair of a damaged catalog entry takes identity from the selected pack ID and version from the validated replacement archive. Rollback verifies the retained archive before it replaces the current version. The separate pack database keeps lightweight metadata in `catalog` and the archive in `archives`. It stores a Blob when supported and uses 4 MiB byte chunks when the browser rejects Blob writes. Range reads fetch only the chunks the requested asset overlaps. Install, update, rollback, repair and uninstall use transactions spanning both stores. Updates retain one rollback copy. An explicit rollback consumes that previous copy and discards the failed or unwanted current version. Uninstall removes both copies. Cleanup removes only archive rows that the catalog does not reference.
- Required dependencies must be ready and active. Updates that break an active dependent are rejected. Cycles, missing dependencies and incompatible versions fail before a change can commit. Resolve dependencies by importing them explicitly.
- Full references assets already in its HTML. Web uses the existing served assets and the opt-in offline Web cache. Lite ships the demo and keeps historical Winter data readable. It can install music and theme packs where its file origin supports IndexedDB and Web Crypto.
- Winter keeps its legacy event, chapter, stage, chart and reward identifiers. Its chapters, dialogue, inventory and boss configuration are shipped under `packs/winter-data.js`. Its existing game rules remain in a compatibility adapter. Imported packs support music and accent themes. Imported campaign, boss, reward, training and challenge definitions need additional engine capabilities.
- The community chart identity is `rfpack:<pack-id>:<local-chart-id>@<revision>`, where the revision hashes the concatenated lowercase SHA-256 digests of chart and recording. Cosmetic updates preserve chart identity. A revision change retains old records and only shows matching local scores and replays with the live chart. Official and user-generated content retain the existing eligibility rules. Community plays can store scores and replays and earn no RP, XP, achievement or seasonal reward.
- Importable pack data never defines executable content, HTML, CSS rules or remote resources. Metadata is escaped before display. The theme capability only supplies a validated accent. Checksums detect damage and are not publisher credentials.
- Browser storage is shared by local accounts for installed content and activation. Theme choices and progression are account settings and records. RF-USP format and container stay at version 1. The save UI distinguishes missing, disabled, damaged, and dependency-blocked content. An installed version with the same chart revision and difficulty can resolve records from a different pack version. Records without revision evidence report an unverified version difference. Chart revisions absent from an active pack stay archived. The optional version-1 `contentPacks` module lists pack ID and version references. Pack binary assets stay in the pack database. Older readers can preserve the new module as future data. Time Machine and Smart Merge operate on account snapshots and do not write pack storage.
