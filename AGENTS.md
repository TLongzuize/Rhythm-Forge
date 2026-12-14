# Rhythm Forge maintenance

- Runtime is dependency-free browser JavaScript under `src/`. `src/app.js` connects game, account and UI services. `src/packs/` owns content validation, storage, providers and Pack Manager presentation. `public/` contains distributable assets. Build scripts are in `scripts/`.
- Use `npm test`, `npm run typecheck`, `npm run build` and `npm run release:local`. The last command builds local Web, Full and Lite artifacts under `dist/` and `artifacts/`.
- Keep Generator V1 legacy, V2 default and V3 experimental for v0.5.x. Protect existing gameplay, touch controls, timing, RP, winter mechanics and old saves.
- Preserve RF-USP v1 compatibility and stable IDs. Content archive storage must remain independent of Local Account data. Never let pack metadata grant RP, XP, achievements or seasonal awards.
- Preserve data-only pack ingestion, bounded assets, safe text and atomic catalog/archive writes. Keep the browser and SDK on the same validation rules. Update the standalone bundler and RF-USP worker dependency lists with new runtime modules.
- Verify normal UI flows on Web, Full and Lite. Record viewport and real-device scope separately, test failed storage operations and exercise existing Winter, gameplay and RF-USP regression cases before release.
- Use the [format specification](docs/development/RF_CONTENT_PACK_1_0.md), [development checkpoint](docs/development/V050_PROGRESS.md) and [release qualification](docs/development/V050_QUALIFICATION.md). Publishing, pushing and deploying production require explicit project owner approval.

## V3 candidate

- Start with `benchmarks/v3-bound/REPORT.md` and `benchmarks/v3-lock/PROTOCOL.md` for strike-2. The groove and accent reports cover earlier composition changes. See `benchmarks/v3-intonation/REPORT.md` for sustained lines and playback recovery. Retain `rf-v3`, V2 default and the Experimental badge pending player and device review. Treat shipped research fixtures as regression tests once inspected.
- Run `node scripts/check-v3-groove.mjs --strike` and `node scripts/audit-v3-strike.mjs --verify` to verify stored timing and the regression evidence. Rescore missing pulses with `node scripts/audit-v3-gaps.mjs`. The interpolation experiments are offline diagnostics only. Regenerate the public recording windows with `node scripts/benchmark-v3-transfer.mjs --strike` and the Volatile windows with `--volatile`. Freeze new evaluation data before tuning. The external onset models are optional research tools and must never enter the runtime, SDK or release.
- Keep V3 composition changes versioned. Preserve the previous explicit revision and its exact charts when adding a new default V3 revision. Exercise traced and untraced generation, all four levels, density boundaries and the standalone worker.
- Run `node scripts/benchmark-v3-acceptance.mjs /tmp/rf-audio` before the V3 UI test. Serve the built Web directory and run `node scripts/browser-v3-acceptance.cjs chromium http://127.0.0.1:4173 /tmp/rf-audio/Signal-Shift.wav batch` with playwright-core 1.57.0 available. Keep research recordings out of distributions.
