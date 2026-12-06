# Lunar Forge 2027 interface theme

In Forge Universe v0.5.0, install the optional Lunar Forge 2027 pack and choose **Use Lunar Forge theme** in Content Packs. With the pack active, **Settings → Interface theme → Lunar Forge 2027** also enables it. The choice belongs to the active Local Account. Accounts that previously selected the Lunar accent use the full theme. Disabling Lunar restores the account's selected base theme.

Home keeps the osu!-style menu strip, the circular Rhythm Forge logo and the original Settings, Play, Edit, Generate and Import controls. Lunar adds vermilion and gold decoration to the original marks on Home, Welcome and Song Select. Welcome places The First Dawn below the original start button. The scenery comes from the verified pack. The Winter campaign and Winter-branded sessions retain their event presentation.

Events is the single seasonal tab in desktop and mobile navigation. The hub offers both campaigns and shows the relevant install, enable or passport options when content is unavailable.

## Local review artifacts

| Artifact | SHA-256 |
| --- | --- |
| Forge Universe v0.5.0 ZIP with Lunar theme support | `ee65aa1d29046eabb7b42fe1b06394fe882f03fc68395a3180493177d4c3abb2` |
| Optional Lunar Forge 2027 v1.0.0 pack | `dc46bf8ed0ba228dea54e34e953f8165e9ff7f13af8af89a07e433c364400ec2` |

The ZIP reproduced byte for byte and passed the release artifact verifier. The optional pack is the same binary used for the campaign addendum. [ZIP verification receipt](../../artifacts/v0.5.0-lunar-dawn/release-sha256.json)

## Automated coverage

- All 274 automated tests passed with zero skips. Syntax checks and Web, Full and Lite builds passed. [Automated test log](../../artifacts/lunar-forge-2027/qa/the-first-dawn-final/node-tests.log)
- Chromium 143, Firefox 144 and WebKit 26 passed all nine Web, Full and Lite combinations from the extracted ZIP. The suite compared Home's control markup and positions against Classic at desktop, portrait, landscape and tablet viewports. It verified that the original logo graphics, shape and size were preserved with new Lunar finishes on Home, Welcome and Song Select. It checked that The First Dawn stayed inside the portrait and landscape viewports, that desktop and mobile navigation each offered one Events tab, and that the hub opened the installed campaigns. It checked installation, explicit opt-in, art from the pack, the original Welcome and Home logo actions, Settings switching, live audio, the loader, playfield and Pause. The suite verified the Winter campaign's separate branding in Web and Full and checked the original Home after Lunar was disabled.
- Chromium Full ran Demo audio to the end and verified Lunar Results in the game. [Chromium Full log](../../artifacts/lunar-forge-2027/qa/the-first-dawn-final/chromium-Full.log) · [Results screenshot](../../artifacts/lunar-forge-2027/qa/the-first-dawn-final/chromium-Full-results.png)
- WebKit Full and Lite passed the existing regression for Pause and Resume in the middle of a hold, including the resize and audio recovery checks. [Full log](../../artifacts/lunar-forge-2027/qa/the-first-dawn-final/webkit-Full-mid-hold.log) · [Lite log](../../artifacts/lunar-forge-2027/qa/the-first-dawn-final/webkit-Lite-mid-hold.log)
- Chromium Full passed Lunar install, update, rollback, repair, byte-identical export and reinstall. Chromium Full and Lite also passed encrypted RF-USP transfer, account isolation, repeated Smart Merge and Time Machine with the pack missing. [Pack lifecycle log](../../artifacts/lunar-forge-2027/qa/the-first-dawn-final/chromium-Full-lunar-lifecycle.log) · [Save transfer log](../../artifacts/lunar-forge-2027/qa/the-first-dawn-final/chromium-Full-Lite-save.log)

## Screenshots

- [Home](../../artifacts/lunar-forge-2027/qa/the-first-dawn-final/chromium-Full-home.png) · [Welcome](../../artifacts/lunar-forge-2027/qa/the-first-dawn-final/chromium-Full-welcome.png) · [Portrait](../../artifacts/lunar-forge-2027/qa/the-first-dawn-final/chromium-Full-home-portrait.png) · [Landscape](../../artifacts/lunar-forge-2027/qa/the-first-dawn-final/chromium-Full-home-landscape.png) · [Tablet](../../artifacts/lunar-forge-2027/qa/the-first-dawn-final/chromium-Full-home-tablet.png)
- [Event Hub](../../artifacts/lunar-forge-2027/qa/the-first-dawn-final/chromium-Full-events.png) · [Welcome portrait](../../artifacts/lunar-forge-2027/qa/the-first-dawn-final/chromium-Full-welcome-portrait.png) · [Song Select](../../artifacts/lunar-forge-2027/qa/the-first-dawn-final/chromium-Full-song-select.png) · [Loader](../../artifacts/lunar-forge-2027/qa/the-first-dawn-final/chromium-Full-loader.png) · [Gameplay](../../artifacts/lunar-forge-2027/qa/the-first-dawn-final/chromium-Full-gameplay.png) · [Pause](../../artifacts/lunar-forge-2027/qa/the-first-dawn-final/chromium-Full-pause.png)

These are automated desktop-browser checks with viewport emulation. Physical iPhone and iPad testing and human playtesting are deferred. This report qualifies the artifacts for local review.
