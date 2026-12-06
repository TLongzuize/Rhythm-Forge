# Lunar Forge 2027 implementation

The Forge Universe v0.5.0 archive on the Desktop is the release baseline. This separate Lunar Forge build also uses application version v0.5.0. It contains the trusted Lunar event provider. The existing RF Content Pack 1.0 and RF-USP 1 formats are retained.

| Capability | Forge Universe v0.5.0 with the pack installed | Lunar Forge v0.5.0 build |
| --- | --- | --- |
| Fifteen recordings, artwork, 60 charts and accent | Supported by the existing format | Same data pack and lifecycle |
| Campaign, dialogue, attack logic and rewards | Available in the game for bundled providers such as Winter | Lunar provider shipped in Web, Full and Lite, reading from installed Lunar data |
| Publisher identity | Community uploads validate as data | The bundled provider matches the installed first-party asset digest inventory before activation |
| Persistence | Local account records and RF-USP with pack references | Lunar passport remains in the existing seasonal module, with version-aware validation and merge |
| Offline use | Assets in local pack storage | Uses the same IndexedDB archive and requires no server for progression |

The publishable pack ID follows the existing format. The `rhythm-forge.*` namespace remains reserved for bundled records. The distributed pack contains audio, chart JSON, art and metadata. The application owns trusted game logic. Install, repair and rollback continue to use the current registry transactions. Asset reads use the registry integrity checks.

Lunar stage records use actual chart revisions and the existing ScoreV2 pipeline. Library plays remain unranked under the pack policy. The provider grants event-only progress and cosmetics from the trusted campaign path in the account/play transaction. Community packages cannot add ledger entries, official campaign logic, UI text for the official event, or executable code. Passports merge completion by stage and difficulty and union the Lantern Seals. Pack removal and disabled storage leave the passport in place.

Bosses have deterministic audio-clock windows. Each difficulty fixes the warning and active durations. Notes and bindings stay unchanged. The active region is shown with text and lane numbers. During recovery, accurate notes restore a small amount of life. Attacks cease at zero boss HP and the recording proceeds to its natural end. The three-phase finale, stage play and portable score use the existing audio engine.

Web, Full and Lite use the same application code. The event requires local Pack Manager storage. Mobile viewport results and physical device acceptance are tracked separately.
