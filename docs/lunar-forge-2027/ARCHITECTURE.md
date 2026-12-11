# Lunar Forge 2027 implementation

Forge Universe v0.5.0 is the base application. Lunar Forge 2027 v1.0.0 is an optional `.rfpack` download. The base ZIP ships Web, Full, Lite and First Signal. The Lunar soundtrack, chartbook and song artwork ship in the separate pack. The built-in first-party provider keeps the campaign and boss implementation in trusted application code.

| Capability | Original Forge Universe v0.5.0 | Forge Universe v0.5.0 with the Lunar provider |
| --- | --- | --- |
| Fifteen recordings, song artwork, 60 charts and accent | Available after importing the separate pack | Same pack and lifecycle |
| Campaign, dialogue, attacks and rewards | The bundled Winter provider remains available | The Lunar navigation and launch action appear only when the verified Lunar pack is installed and enabled |
| Publisher identity | Community uploads validate as data | The bundled provider matches the installed first-party asset digest inventory before activation |
| Persistence | Local account storage and RF-USP v1 | Lunar passports remain in the seasonal module and survive disable or uninstall |
| Offline use | Locally installed packs | The campaign reads the same IndexedDB archive and needs no server for progression |

The publishable pack ID follows the existing format. The `rhythm-forge.*` namespace remains reserved for bundled records. Both RF Content Pack 1.0 and RF-USP 1 stay in use. Community data cannot grant campaign trust. Installation, repair and rollback reuse the existing registry transactions.

Lunar stage records use actual chart revisions and ScoreV2. Library plays follow the existing unranked community pack policy. The verified campaign path grants event-only progression and cosmetics. Passports merge stage and difficulty completion and union Lantern Seals. Disabling or uninstalling the installed archive hides the Lunar entry while retaining account data.

Bosses use deterministic audio-clock windows and keep the existing note bindings. Attacks cease at zero boss HP and the recording proceeds to its natural end. The result and epilogue use the existing audio and performance systems.

## Winter and Lunar coexistence

The Event Hub derives availability from the live content catalog and progress from the active Local Account. Campaign routes, stage loaders, gameplay and results use the event for the current screen or chart. The Winter interface theme still works as a user preference on general screens. A trusted Lunar campaign or song uses its own mark and artwork even when that preference is selected. An unavailable Lunar image uses the local card background.

Lunar has separate chapter navigation, stage artwork and dialogue, next-stage and next-chapter actions, and a replayable epilogue after the final clear. Post-stage scenes and the completion action follow the committed account update. Chapter completion is derived from the existing RF-USP v1 passport. The account keeps Winter and Lunar in separate seasonal records.

Winter is an immutable bundled provider on Web and Full. It can be enabled or disabled independently of Lunar. Lite can retain and restore the Winter passport and play Lunar. Removing the Lunar archive leaves both event passports in the Local Account. The original Lunar v1.0.0 archive still installs independently of the base ZIP.
