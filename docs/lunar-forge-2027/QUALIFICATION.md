# Forge Universe v0.5.0 and the optional Lunar Forge 2027 pack

**Conditional GO for Local Review. NO-GO for Stable/Production.**

The two independent downloads are the [Forge Universe v0.5.0 base ZIP](../../artifacts/v0.5.0/Rhythm-Forge-v0.5.0-FORGE-UNIVERSE.zip) and [Lunar Forge 2027 v1.0.0](../../artifacts/lunar-forge-2027/LUNAR-FORGE-2027.rfpack). Both were verified separately. [Candidate receipt](../../artifacts/lunar-forge-2027/qualification-sha256.json)

## Installation and scope

Run Web, Full or Lite from the base ZIP. Core songs, Winter where supported, and Content Packs are available without the add-on. To install Lunar Forge, choose Content Packs from Song Select, select the optional `.rfpack`, and choose **Open Lunar Forge** after installation. The Workspace entry appears when the authorized pack is enabled. Disable or uninstall hides the entry and keeps your account progression.

The original Forge Universe release on the Desktop still recognizes the optional pack as music, charts, artwork and an accent. The base ZIP linked here includes the provider required for the campaign and boss logic. The pack has 15 recordings, 60 charts, individual song artwork and event accent data. [Architecture](ARCHITECTURE.md) · [License and artist credits](../../artifacts/lunar-forge-2027/LICENSES.md)

## Qualification evidence

- Two builds reproduced the base ZIP. It contains the First Signal sample and leaves the Lunar archive as a separate download. A separate pack build also reproduced the optional download. The pack's binary asset payload matches the previous Lunar candidate.
- The automated suite passed 273 tests. Chromium, Firefox and WebKit passed nine fresh Web/Full/Lite journeys. Full also plays Neon Circuit offline with no packs installed. Each browser journey verifies a fresh edition without Lunar, an explicit file import, the event launch button, ten viewport sizes, audio and Pause/Resume. The harness checks for unexpected network requests for a pack file. An initial Firefox run timed out waiting for the hero image when opening from Pack Manager. The corrected entry opens at the top and loads the hero immediately.
- Chromium Web passed Validate, disable/enable, independent export with matching SHA-256, a metadata-only update that cannot activate the official event, rollback, repair and uninstall/reinstall. Disabling, uninstalling and installing an unapproved version leave the event entry hidden.
- Chromium Full/Lite passed encrypted RF-USP transfer, switching Local Accounts with the same installed pack, merge and Time Machine with missing content. The original Forge Universe Lite played Lunar audio after explicitly importing the current optional pack.
- Audio and chart geometry evidence and scripted 1× boss clears are retained with their earlier candidate SHA-256. The downloaded audio, charts and art bytes are identical to those tested. The browser smoke and pack lifecycle logs cover the split release before a documentation-only rebuild. Member-by-member comparison confirmed that the final ZIP changed only `V050_QUALIFICATION.md`. Web, Full, Lite, the SDK and the sample pack are byte-identical to the tested extraction. [ZIP member comparison](../../artifacts/lunar-forge-2027/qa/documentation-rebuild.json)

## Remaining acceptance

Human music and chart review, campaign playtest and physical-device coverage remain open. No GitHub runner or deployment was invoked. [Manual acceptance checklist](MANUAL_ACCEPTANCE.md)
