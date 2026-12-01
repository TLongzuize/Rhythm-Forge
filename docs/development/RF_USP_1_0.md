# RF Universal Save Protocol 1.0

Implementation specification for the v0.4.0 development line. RF-USP and the game version are independent. Save files use the `.rfsave` extension. Import identifies the format by bytes and accepts renamed files.

## Binary container

The prefix is 24 bytes followed by the declared UTF-8 metadata and the declared stored payload. Multibyte values are unsigned, big-endian integers. The prefix and metadata are contiguous.

| Offset | Length | Meaning |
|---|---:|---|
| 0 | 8 | Magic bytes `52 46 53 50 0d 0a 1a 0a` |
| 8 | 1 | Container version `1` |
| 9 | 1 | Flags. Bit 0 indicates AES-GCM. Other bits are reserved. |
| 10 | 2 | Reserved. Must be zero. |
| 12 | 4 | Metadata byte length |
| 16 | 4 | Stored payload byte length, including the authentication tag if encrypted |
| 20 | 4 | Decoded payload byte length |
| 24 | Variable | Canonical metadata JSON |
| 24 + metadata length | Variable | GZIP bytes, or AES-GCM over GZIP bytes |

No trailing bytes are allowed. The current reader limits metadata to 16 KiB, stored data to 64 MiB, decoded data to 96 MiB, and decoded expansion to 512× the GZIP byte count. It enforces decoded limits while reading the decompressor stream. The complete module index supports at most 64 entries and nesting at most 48 levels. The identity, manifest, record, asset and transaction validators impose additional constraints.

The clear metadata declares `format` (`RF-USP`), `protocolVersion`, `minimumReader`, `compression` (`gzip`) and `encryption` (null or the parameters below). Unencrypted containers also include `payloadDigest`, the lowercase SHA-256 digest of the complete GZIP stream. Container and read compatibility are validated before reading the stored payload.

## Payload and checksum

The GZIP stream encodes UTF-8 JSON containing `manifest` and `modules`. Object keys are sorted by their UTF-16 code units. Arrays preserve order. Strings and finite numbers use ECMAScript JSON serialization. No spaces, newlines or BOM are introduced. The canonical SHA-256 input is the UTF-8 bytes of the same two-member object with `manifest.checksum` omitted. The checksum is 64 lowercase hexadecimal characters.

The manifest stores format and container identifiers, protocol and minimum reader versions, game version, account/save/device UUIDs, parent save UUIDs, revision, creation and update times in Unix milliseconds, save type, module versions and compression and encryption metadata. Each module uses `{ "version": n, "data": value }`. Export carries compatible unknown modules and supported future fields. Major version changes and files requiring a newer reader are rejected before application.

An account save carries profile, settings, records and progression data supported by the writer. Full backup additionally includes charts and replay details and can include media within the 42 MiB decoded-media budget. Media has a declared MIME type and byte length and is validated against a supported binary signature.

## Encryption

Encrypted exports use AES-256-GCM with a 128-bit authentication tag. PBKDF2-HMAC-SHA-256 derives the key from the UTF-8 password and a fresh 16-byte random salt. Each export uses a fresh 12-byte random nonce. The binary prefix and exact metadata bytes are authenticated as additional data. The clear metadata lacks an account identity. The encrypted manifest carries the encryption parameters so the payload checksum also covers them.

The writer uses 600,000 PBKDF2 iterations. The reader permits 250,000 to 1,000,000 iterations and validates parameter lengths and algorithm identifiers before deriving a key. The format never stores a plaintext password or key. Missing cryptography or compression capability fails the operation. Authentication completes before decompression and the import preview. The local account PIN is a separate device feature.

## Integrity and compatibility

An unkeyed digest detects corrupted data. A writer with access to the format can rebuild both digests. Authenticated encryption protects the file when its key is secret. Gameplay record validation checks declared bounds and consistency, and progression aggregates are recomputed from their records. Locally stored results cannot prove how a player played.

The v0.4.0 application uses an isolated IndexedDB namespace. The legacy database is read as a migration source. The new destination commits the migration marker, account records and checkpoint in one transaction. Import builds a preview before committing any account changes and checks the destination revision when applying it.
