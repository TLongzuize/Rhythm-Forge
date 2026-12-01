# Rhythm Forge v0.4.0 player guide

## Choose a distribution

Choose Web Edition or Standalone Full Edition for The Lost Aurora and Frost Warden. Choose Standalone Lite Edition for a smaller offline game with the same core gameplay, generators, editor and local music features. Your RF-USP save retains seasonal history, shards, Winter XP and earned rewards in Lite. Export the save from Lite and import it in Web or Full to resume the campaign.

## Accounts and migration

Open Profile to create or switch accounts. A guest profile can become a named account and keeps the same account ID. Two profiles with the same username are separate. A local PIN gates the account switch dialog on that device. Save-file encryption uses its own password.

On first launch, v0.4.0 copies available v0.3.0 records from the same origin. The older game’s database stays available to that version. A different website, browser profile or standalone file origin may need an explicit transfer. Version 0.3.0 previously capped detailed play history at 100 plays. Only retained records can migrate.

## Back up and transfer

1. Open Profile, then Save Manager.
2. Choose Account save for progress or Full backup for charts and replay data.
3. Include media when you want to carry imported audio. If audio is missing, use Relink audio on the song’s detail page.
4. Enter and confirm a password if you want AES-GCM protection. Keep that password with your backup records.
5. In the destination build, open the backup, authenticate if prompted, and review the report before applying it. Matches use the universal account ID.

Quick Save uses a file picker where available, with a browser download fallback. Save Manager reports whether it wrote a quick-save file or handed a download to the browser. A corrupted file or wrong password leaves the account available. Time Machine lists local checkpoints. Restore creates a checkpoint of the current state before applying the selected backup.

Compatible future modules can travel through v0.4.0 without being interpreted. A file requiring a newer container, protocol or cryptographic reader needs a supported game version.

## Merge branches

Validate the incoming file, review the changes, then choose which branch supplies conflicting profile or chart fields. Identical play IDs and reward claims are deduplicated. If a transaction conflict would overspend Aurora Shards, Save Manager keeps the incoming branch as a separate checkpoint for review.

## Points and practice

RP uses a unified difficulty calculation. The score uses the existing seven Rhythm Forge judgements. RP requires an eligible complete manual play at 1×, and No Fail runs depend on whether the safety net was used. Mirror, Hidden and Sudden carry no automatic multiplier. Total RP weighs the 50 best song groups by 0.95 per position.

Forge XP rewards eligible participation. Practice and drills can grant XP without producing ranked RP. Open Practice & setlists in the top navigation for pattern drills, adaptive speed, personal goals and setlists. After a performance, open the measured weakest section in Post-play insights. Share performance saves the score, grade, judgements and eligible Play RP for the displayed run. The Profile card has separate privacy settings and a separate PNG.

## Song Select and Profile

Open **Song Select → Options** for playback rate, practice bounds, Mirror, Hidden, Sudden and No Fail. It shows whether the selected chart and current configuration qualify for ranked play. Use **Settings → Appearance → Interface theme** to switch between Classic and Winter Forge. The expedition keeps its seasonal presentation in either theme.

The Profile rank shelf keeps one best ranked grade per recording for the active account and counts SS, S and A. Better grades replace the previous grade count. Achievement cards show their conditions and progress. Eligible titles and badge frames can be equipped in Profile settings.

## Winter Forge

Use the Expedition map to read chapter dialogue, unlock the four chapters and choose a route through Crystal Cavern. Restore the Clockwork Workshop to craft with Aurora Shards. Winter XP unlocks 30 journey milestones and the Seasonal Passport records completion.

Frost Warden has three songs. His armor is shown in the large bar at the top center. Your HP uses the standard gameplay meter. In the main expedition, start each song with full HP. Misses and Bad hits reduce HP, and telegraphed attacks increase the damage. You can recover after missing at every difficulty. Land marked chords and hold releases to expose the armor. Break the armor and survive to unlock the next round.

Frost Lock moves and squeezes the receptor shells. Use the fixed cross at each target. Whiteout changes how notes travel and hides part of their approach in a fog band. Aurora Overdrive sends dashed echoes on Normal and above. Play the solid notes. Whiteout and Overdrive also announce control changes on Normal, Hard and Expert. Follow the new lane positions shown on the playfield. Active holds keep their original input. Easy has fixed control mapping and the lowest HP loss. When the armor reaches zero, control mapping returns to normal and damage stops while the song finishes.

Once all three rounds are clear, Gauntlet carries surviving HP into the next song with a 12 percentage-point recovery. Retry begins a new three-song run. The Journal records best Gauntlet totals and per-round milestones. It also offers independent controls for the warnings, storm edges, warning sound and transition. Use a shrine rehearsal or select Practice from the result's HP timeline to replay part of a song at 0.7×.

The Music panel offers vocals and instrumental arrangements. Enable lyrics to see available lines below the HUD, outside the note lanes. After Aurora Symphony, play Encore and use the survey week selector to revisit earlier challenges. The event remains available in historical v0.4.x builds.

All 23 active Winter Forge recordings are included under Settings → Menu music. Close the Home event banner with its × button, or restore it in the same Settings section. The Journal’s Frost Interference switch and intensity slider control the Warden's note and receptor effects. Reduced Motion replaces the moving visual interference with readable static cues. Control changes and attack damage still follow chart difficulty.

The Winter Forge build dresses the original Home controls and the rest of the menus for Christmas. Ornaments sway, lights glimmer and snow falls behind the interface. Reduced Motion in Settings and your device's motion preference both stop the animations. The festive menu decorations stop when the playfield opens.
