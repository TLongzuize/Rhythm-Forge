# Forge Universe v0.5.0 GitHub Actions qualification

GitHub Actions verified source commit `81c3a19ff7ceeb36244fb28b974c56cc46653003` and `Rhythm-Forge-v0.5.0-FORGE-UNIVERSE.zip` with SHA-256 `16a009afd741d7b185e4bf51aa6bb7423b79e3142aabf69ad350fd1036de372a`. The runner reproduced that archive and passed 273 automated tests, nine Content Packs browser and edition combinations, and nine optional Lunar Forge combinations. [Candidate verification run](https://github.com/TLongzuize/Rhythm-Forge/actions/runs/47635858973)

The dedicated mid-hold regression rebuilt that same source commit and checked the ZIP SHA-256 before extracting Full and Lite. Both extracted HTML files matched the verified archive members. All six regression cases passed on the macOS hosted runner. [Mid-hold regression log](https://github.com/TLongzuize/Rhythm-Forge/actions/runs/47640901611/job/146054820902)

| Engine | Full | Lite |
| --- | --- | --- |
| Chromium | PASS | PASS |
| Firefox | PASS | PASS |
| WebKit | PASS | PASS |

The test let audio advance into an active hold at 0.5× before pressing Pause. It verified that audio and score stayed frozen, the canvas survived a viewport change, and interrupting the countdown stayed paused. It also exercised recovery from an injected audio rejection, resumed from the frozen time, re-grabbed the hold, and verified that losing focus paused the game.

iPhone and iPad testing remains deferred. The current qualification is **Conditional GO for Local Review and NO-GO for Stable/Production**. This report lives outside the release ZIP. The ZIP retains the qualification snapshot from the tested source commit.

See the [qualification snapshot and manual acceptance checklist](V050_QUALIFICATION.md).
