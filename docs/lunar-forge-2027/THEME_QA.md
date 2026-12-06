# Lunar Forge 2027 interface theme

In Forge Universe v0.5.0, install the optional Lunar Forge 2027 pack and choose **Use Lunar Forge theme** in Content Packs. With the pack active, **Settings → Interface theme → Lunar Forge 2027** also enables it. The choice belongs to the active Local Account. Accounts that previously selected the Lunar accent use the full theme. Disabling Lunar restores the account's selected base theme.

Home uses the pack's event artwork, lanterns and expedition progress. Welcome uses The First Dawn artwork and has an Enter the festival button and Skip intro. Shared navigation, panels, library, settings, loader, gameplay, Pause and Results use the Lunar palette. The Winter campaign and Winter-branded sessions retain their event presentation. The Lunar artwork is loaded from the verified installed archive.

## Local review artifacts

| Artifact | SHA-256 |
| --- | --- |
| Forge Universe v0.5.0 ZIP with Lunar theme support | `68c1632a9f9afe749f408c155e627665468745f2377535106518a3c323a0bc70` |
| Optional Lunar Forge 2027 v1.0.0 pack | `dc46bf8ed0ba228dea54e34e953f8165e9ff7f13af8af89a07e433c364400ec2` |

The ZIP reproduced byte for byte and passed the release artifact verifier. The optional pack is the same binary used for the campaign addendum. [ZIP verification receipt](../../artifacts/v0.5.0-lunar-theme/release-sha256.json)

## Automated coverage

- All 274 automated tests passed with zero skips. Syntax checks and Web, Full and Lite builds passed. [Automated test log](../../artifacts/lunar-forge-2027/qa/full-theme/node-tests.log)
- Chromium 143, Firefox 144 and WebKit 26 passed all nine Web, Full and Lite combinations from the extracted ZIP. The suite checked installation and explicit theme opt-in, Home on desktop and portrait, landscape and tablet viewports, art loaded from the pack, persisted Welcome, Settings switching, live audio and the gameplay loader, playfield and Pause. The suite verified the Winter campaign's separate branding in Web and Full and checked the original Home after Lunar was disabled.
- Chromium Full ran Demo audio to the end and verified Lunar Results in the game. [Chromium Full log](../../artifacts/lunar-forge-2027/qa/full-theme/chromium-Full.log) · [Results screenshot](../../artifacts/lunar-forge-2027/qa/full-theme/chromium-Full-results.png)
- WebKit Full and Lite passed the existing regression for Pause and Resume in the middle of a hold, including the resize and audio recovery checks. [Full log](../../artifacts/lunar-forge-2027/qa/full-theme/webkit-Full-mid-hold.log) · [Lite log](../../artifacts/lunar-forge-2027/qa/full-theme/webkit-Lite-mid-hold.log)

## Screenshots

- [Home](../../artifacts/lunar-forge-2027/qa/full-theme/chromium-Full-home.png) · [Welcome](../../artifacts/lunar-forge-2027/qa/full-theme/chromium-Full-welcome.png) · [Portrait](../../artifacts/lunar-forge-2027/qa/full-theme/chromium-Full-home-portrait.png) · [Landscape](../../artifacts/lunar-forge-2027/qa/full-theme/chromium-Full-home-landscape.png) · [Tablet](../../artifacts/lunar-forge-2027/qa/full-theme/chromium-Full-home-tablet.png)
- [Song Select](../../artifacts/lunar-forge-2027/qa/full-theme/chromium-Full-song-select.png) · [Loader](../../artifacts/lunar-forge-2027/qa/full-theme/chromium-Full-loader.png) · [Gameplay](../../artifacts/lunar-forge-2027/qa/full-theme/chromium-Full-gameplay.png) · [Pause](../../artifacts/lunar-forge-2027/qa/full-theme/chromium-Full-pause.png)

These are automated desktop-browser checks with viewport emulation. Physical iPhone and iPad testing and human playtesting are deferred. This report qualifies the artifacts for local review.
