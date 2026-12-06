# Lunar Forge 2027 interface theme

In Forge Universe v0.5.0, install the optional Lunar Forge 2027 pack and choose **Use Lunar Forge theme** in Content Packs. With the pack active, **Settings → Interface theme → Lunar Forge 2027** also enables it. The choice belongs to the active Local Account. Accounts that previously selected the Lunar accent use the full theme. Disabling Lunar restores the account's selected base theme.

Home keeps the original circular Rhythm Forge logo and osu!-style menu strip with Settings, Play, Edit, Generate and Import. Verified pack art, lanterns and color treatments sit behind or on the shared controls. Welcome keeps the original circular start button, wordmark and Skip intro with The First Dawn scenery. Song Select keeps the original play disc and song-list logos. Shared navigation, panels, library, settings, loader, gameplay, Pause and Results use the Lunar palette. The Winter campaign and Winter-branded sessions retain their event presentation. The Lunar artwork is loaded from the verified installed archive.

## Local review artifacts

| Artifact | SHA-256 |
| --- | --- |
| Forge Universe v0.5.0 ZIP with Lunar theme support | `4984e17f5dae6fdebbe26d89aa561290612e8981fdd2b49561e4692c74b5fcaf` |
| Optional Lunar Forge 2027 v1.0.0 pack | `dc46bf8ed0ba228dea54e34e953f8165e9ff7f13af8af89a07e433c364400ec2` |

The ZIP reproduced byte for byte and passed the release artifact verifier. The optional pack is the same binary used for the campaign addendum. [ZIP verification receipt](../../artifacts/v0.5.0-lunar-layout/release-sha256.json)

## Automated coverage

- All 274 automated tests passed with zero skips. Syntax checks and Web, Full and Lite builds passed. [Automated test log](../../artifacts/lunar-forge-2027/qa/preserved-layout/node-tests.log)
- Chromium 143, Firefox 144 and WebKit 26 passed all nine Web, Full and Lite combinations from the extracted ZIP. The suite compared Home's control markup and positions against Classic at desktop, portrait, landscape and tablet viewports. It also compared the graphics, colors and size of the Welcome and Song Select logos. It checked installation, explicit opt-in, art from the pack, the original Welcome and Home logo actions, Settings switching, live audio, the loader, playfield and Pause. The suite verified the Winter campaign's separate branding in Web and Full and checked the original Home after Lunar was disabled.
- Chromium Full ran Demo audio to the end and verified Lunar Results in the game. [Chromium Full log](../../artifacts/lunar-forge-2027/qa/preserved-layout/chromium-Full.log) · [Results screenshot](../../artifacts/lunar-forge-2027/qa/preserved-layout/chromium-Full-results.png)
- WebKit Full and Lite passed the existing regression for Pause and Resume in the middle of a hold, including the resize and audio recovery checks. [Full log](../../artifacts/lunar-forge-2027/qa/preserved-layout/webkit-Full-mid-hold.log) · [Lite log](../../artifacts/lunar-forge-2027/qa/preserved-layout/webkit-Lite-mid-hold.log)

## Screenshots

- [Home](../../artifacts/lunar-forge-2027/qa/preserved-layout/chromium-Full-home.png) · [Welcome](../../artifacts/lunar-forge-2027/qa/preserved-layout/chromium-Full-welcome.png) · [Portrait](../../artifacts/lunar-forge-2027/qa/preserved-layout/chromium-Full-home-portrait.png) · [Landscape](../../artifacts/lunar-forge-2027/qa/preserved-layout/chromium-Full-home-landscape.png) · [Tablet](../../artifacts/lunar-forge-2027/qa/preserved-layout/chromium-Full-home-tablet.png)
- [Song Select](../../artifacts/lunar-forge-2027/qa/preserved-layout/chromium-Full-song-select.png) · [Loader](../../artifacts/lunar-forge-2027/qa/preserved-layout/chromium-Full-loader.png) · [Gameplay](../../artifacts/lunar-forge-2027/qa/preserved-layout/chromium-Full-gameplay.png) · [Pause](../../artifacts/lunar-forge-2027/qa/preserved-layout/chromium-Full-pause.png)

These are automated desktop-browser checks with viewport emulation. Physical iPhone and iPad testing and human playtesting are deferred. This report qualifies the artifacts for local review.
