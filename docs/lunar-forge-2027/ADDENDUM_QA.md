# Lunar Forge 2027 addendum qualification

Local review of the Forge Universe v0.5.0 addendum. The base application and Lunar Forge v1.0.0 are separate downloads. No production review, merge, deployment or publication is part of this qualification.

| File | SHA-256 |
| --- | --- |
| Forge Universe v0.5.0 base ZIP | `cfc97ee7f2b0b408078f1b59dfc9600bd25bb7b364a2e3563f2f8bc8e1d26fdf` |
| Optional Lunar Forge 2027 v1.0.0 pack | `dc46bf8ed0ba228dea54e34e953f8165e9ff7f13af8af89a07e433c364400ec2` |

The base ZIP reproduced byte for byte and the pack built from source matched the existing v1.0.0 download. [Artifact receipt](../../artifacts/lunar-forge-2027/qualification-addendum.json)

## Campaign and event identity

The Event Hub uses the installed catalog for availability and the active Local Account for progress. Changing the selected screen leaves pack activation and the other campaign's progress alone. Winter and Lunar use their own covers, wordmarks and recordings. Lunar has four chapter views, 15 stages, boss and chapter results, next-stage actions, and a replayable completion scene. Chapter completion is derived from the saved RF-USP v1 passport.

On the original Full build, selecting the Winter interface theme applied the Winter atmosphere to the Lunar page and put the Winter wreath on the Lunar loader. Event presentation now follows the current campaign or chart. The Winter preference still applies to general screens, and the Lunar loader, dialogue and results use the Lunar mark. A missing Lunar image leaves a neutral card background. [Full Winter screenshot](../../artifacts/lunar-forge-2027/qa/addendum/chromium-Full-winter-desktop.png) · [Full Lunar screenshot](../../artifacts/lunar-forge-2027/qa/addendum/chromium-Full-lunar-desktop.png)

## Automated qualification

- All 274 Node tests and the syntax check passed.
- The extracted Web, Full and Lite editions passed nine browser combinations in Chromium 143, Firefox 144 and WebKit 26. The suite verified separate artwork and wordmarks, real audio playback, independent enable states, a persisted reload, locked stages, and portrait, landscape and tablet layouts. [Desktop Event Hub](../../artifacts/lunar-forge-2027/qa/addendum/chromium-Full-hub-desktop.png) · [Portrait Event Hub](../../artifacts/lunar-forge-2027/qa/addendum/webkit-Full-hub-portrait.png)
- Encrypted RF-USP export, import, Smart Merge, Time Machine restore and Local Account switching preserved both seasonal namespaces. Claiming a Lunar seal and equipping a reward left the Winter passport, wardrobe and ledger intact. The suite also checked Lunar Setlist availability after disabling the pack and verified that removing and reinstalling Lunar restored access to existing progress.
- A separate Chromium Web run toggled each event from a second tab while the other campaign was open. It installed a metadata-only Lunar 1.0.1 update, checked the official campaign gate, and rolled back to 1.0.0. Both passports matched before and after update and rollback. [Live toggle and rollback log](../../artifacts/lunar-forge-2027/qa/addendum/extended-live-update.log)
- The first Winter touch regression run failed a timing-sensitive Expert tap while browser tests ran concurrently. Rerunning the original and addendum Full builds separately passed all three Frost Warden checks. [First run](../../artifacts/lunar-forge-2027/qa/addendum/winter-touch.log) · [Addendum rerun](../../artifacts/lunar-forge-2027/qa/winter-touch-control/current.log)

- Scripted 1× playback on Chromium Full cleared Hollow Lân, Mirror Current and The First Dawn using timing inputs against the running audio. The first finale run cleared the boss but the test attempted navigation while the automatic ending dialogue covered the button. The rerun waited for the saved result and closed the scene before verifying the completion screen and replaying the epilogue. [Finale log](../../artifacts/lunar-forge-2027/qa/addendum/natural-the-first-dawn.log) · [Completion screenshot](../../artifacts/lunar-forge-2027/qa/addendum/chromium-Full-the-first-dawn-completion.png)
- Encrypted Full-to-Lite transfer, repeat merges and checkpoint restore passed. WebKit Full and Lite also passed the existing mid-hold Pause and Resume regression. [Save transfer log](../../artifacts/lunar-forge-2027/qa/addendum/full-lite-save.log) · [WebKit Full](../../artifacts/lunar-forge-2027/qa/addendum/webkit-hold-Full.log) · [WebKit Lite](../../artifacts/lunar-forge-2027/qa/addendum/webkit-hold-Lite.log)

## Support limits

Winter is a bundled provider in Web and Full. It supports independent enable and disable, and its bundled media cannot be uninstalled or installed as an archive. Activation order was tested in both directions. Lite preserves the Winter passport and plays Lunar. Native iPhone and iPad testing is deferred. Desktop automation and viewport emulation leave human chart, campaign and physical-device acceptance open.
