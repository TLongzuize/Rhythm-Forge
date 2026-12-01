export const WINTER_EVENT = Object.freeze({
  id: 'winter-forge-2026',
  name: 'Winter Forge 2026',
  story: 'The Lost Aurora',
  availability: { major: 0, minor: 4 },
  chapters: [
    {
      id: 'village', name: 'Frozen Village', position: [17, 73], tint: 'gold',
      story: 'The clock strikes twelve. The square goes dark, and every lantern answers with the same four beats.',
      restored: 'The square is glowing. The workshop sends a distress signal through the restored bells.',
      finish: 'lantern-chorus', legacy: ['lantern-trail', 'village-choir'],
      dialogue: [
        ['Mira', 'Try the lantern by the baker’s. The other three went out after it, in order.'],
        ['Tavi', 'Four beats apart. I counted from the roof.'],
        ['Mira', 'You were on the roof at midnight?'],
        ['Tavi', 'Fixing the relay. I used the rehearsal cylinder to test the feed. It was lying beside the village clock.'],
        ['Mira', 'That cylinder still carries the old bell keeper’s voice. How much power did you send through it?'],
        ['Tavi', 'Enough to get an answer. Then the answer started coming before I called.'],
        ['Mira', 'Fetch the choir. I’ll carry the spare lamp. We can talk about the roof when we can see it.'],
      ],
      stages: [
        { id: 'lantern-trail', title: 'A light in the snow', track: 'jingle-bells', requirement: { accuracy: 60 }, description: 'Relight the path to the square.' },
        { id: 'village-choir', title: 'Voices in the dark', track: 'silent-night', after: 'lantern-trail', requirement: { accuracy: 68, combo: 8 }, description: 'Keep an eight-note combo while the choir gathers.' },
        { id: 'lantern-chorus', title: 'The square answers', track: 'holiday-weasel', after: 'village-choir', requirement: { accuracy: 70 }, description: 'Leave room in the offbeat replies to recover the first fragment.',
          dialogue: [
        ['Mira', 'The lanterns outside the square are answering. The big one is still out.'],
        ['Tavi', 'There’s a gap in the bell sequence. Could be the broken clock.'],
        ['Mira', 'That gap was always there. The bell keeper left one bar for whoever was running late.'],
        ['Tavi', 'Then I kept filling it in at rehearsal. Let’s leave it open this time.'],
        ['Mira', 'Wait. Hear the knock? Somebody at the workshop has picked up their end.'],
      ] },
        { id: 'village-wassail', title: 'A door-to-door detour', track: 'up-on-a-housetop', after: 'lantern-trail', optional: true, requirement: { accuracy: 75 }, description: 'A quick side route through the houses at the edge of town.' },
      ],
    },
    {
      id: 'workshop', name: 'Clockwork Workshop', position: [46, 34], tint: 'gold',
      story: 'The machines are counting backward. A player piano keeps cycling through the same warning.',
      restored: 'The workshop releases a radio key and the second fragment. The signal leads into the cavern.',
      finish: 'workshop-signal', legacy: ['clock-restoration', 'bellows'],
      dialogue: [
        ['Tavi', 'Leave the red lever up. I tried it twice. It runs the clock backward.'],
        ['Mira', 'Then how do we open the relay?'],
        ['Tavi', 'Hand crank. Let the drum turn a whole circle before you pull the latch.'],
        ['Mira', 'You’ve opened this before.'],
        ['Tavi', 'I borrowed the cylinder before rehearsal. I meant to put it back before anyone needed it.'],
        ['Mira', 'We need it now. Where is it?'],
        ['Tavi', 'The relay ate it. If the return cable is intact, we might still hear what was on it.'],
      ],
      stages: [
        { id: 'clock-restoration', title: 'Repair the main clock', track: 'deck-the-halls', requirement: { accuracy: 65, combo: 9 }, description: 'Coordinate four lanes and keep a nine-note combo.' },
        { id: 'workshop-wassail', title: 'The relay jam', track: 'krampus-workshop', after: 'clock-restoration', requirement: { accuracy: 72, combo: 8 }, description: 'Answer the glockenspiel and low brass to engage the relay.' },
        { id: 'workshop-signal', title: 'Send the signal', track: 'mary-christmas', after: 'workshop-wassail', requirement: { accuracy: 73, combo: 8 }, description: 'Follow the percussion and vocal hook to open the cavern gate.',
          dialogue: [
        ['Tavi', 'Bridge the two copper plates. Hold it there through the bass pulse.'],
        ['Mira', 'There. The meter’s moving.'],
        ['Tavi', 'The cable goes into the cavern. Why would it carry my voice back?'],
        ['Unknown voice', 'Because I have your rehearsal. I was listening for the entry cue.'],
        ['Mira', 'Where are you?'],
        ['Unknown voice', 'At the last fragment. It starts me moving whenever someone plays past the rest. Please wait when you get here.'],
      ] },
        { id: 'bellows', title: 'Pump the bellows', track: 'the-machine-thinks', after: 'clock-restoration', optional: true, minimumDifficulty: 'normal', requirement: { accuracy: 72, holds: 1, chords: 1 }, description: 'Complete a hold and land at least two notes of one chord.' },
      ],
    },
    {
      id: 'cavern', name: 'Crystal Cavern', position: [63, 62], tint: 'ice',
      story: 'The cavern repeats the last thing anyone sang here. One echo is still asking for help.',
      restored: 'The ice was shielding the Warden’s distress call. The recovered voice reveals a route to the summit.',
      finish: 'voice-in-the-ice', legacy: ['echo-route', 'crystal-route'],
      dialogue: [
        ['Mira', 'Tavi, put your hand on the wall. The sound is coming through the ice.'],
        ['Tavi', 'The return cable splits here. One branch follows the echo. The bright branch goes straight through the ribs.'],
        ['Mira', 'How long before the lamp goes?'],
        ['Tavi', 'Long enough for either. The echo route gives us time to listen. The crystal route is quicker underfoot.'],
        ['Mira', 'Then mark the split with your wrench. Anyone coming behind us deserves a choice too.'],
        ['Tavi', 'If we find the cylinder, I’m taking it home. Somebody needs to hear the whole thing.'],
      ],
      stages: [
        { id: 'door-of-echoes', title: 'The door remembers', track: 'the-snow-queen', requirement: { accuracy: 67, combo: 7 }, description: 'Trace the celesta through the first opening in the ice.' },
        { id: 'echo-route', title: 'Follow the echoes', track: 'hall-of-the-mountain-king', after: 'door-of-echoes', branch: true, requirement: { accuracy: 63, combo: 8 }, description: 'Follow the low strings as the echo picks up speed.' },
        { id: 'crystal-route', title: 'Read the crystal pulses', track: 'sugar-plum', after: 'door-of-echoes', branch: true, minimumDifficulty: 'normal', requirement: { accuracy: 72, combo: 14 }, description: 'Take the faster technical route with trills and alternating taps.' },
        { id: 'voice-in-the-ice', title: 'A voice beneath the ice', track: 'little-town', afterAny: ['echo-route', 'crystal-route'], requirement: { accuracy: 72, combo: 10 }, description: 'Follow the singer and unlock the old summit recording.',
          dialogue: [
        ['Unknown voice', 'I can hear someone behind the glass. Is that the whole village?'],
        ['Mira', 'Two people and a lantern. Can you come down from the shrine?'],
        ['Frost Warden', 'When I take my hands off the core, the bridge freezes outward from my feet.'],
        ['Tavi', 'I started this when I put your rehearsal on a loop. How do I get it out?'],
        ['Frost Warden', 'Get me to the end of a phrase without playing over the rest. I can ground it for one breath.'],
        ['Mira', 'Then we’ll make room for the breath. Tell us where to stand.'],
      ] },
      ],
    },
    {
      id: 'summit', name: 'Aurora Summit', position: [86, 16], tint: 'violet',
      story: 'The core and its guardian answer from inside the shrine. The bridge begins to freeze behind you.',
      restored: 'The Warden lets the core go. The village is waiting for the final concert.',
      finish: 'warden-overdrive', legacy: ['frost-warden'],
      dialogue: [
        ['Tavi', 'Three circuits. The first is tied to the plates, the second to the bridge, the third to the core.'],
        ['Frost Warden', 'I can ground one circuit at a time. You will know when I lose my grip.'],
        ['Mira', 'How?'],
        ['Frost Warden', 'The little bells will begin to rattle before the large one rings. Follow the marks on the floor.'],
        ['Tavi', 'If we break the plates, what happens to you?'],
        ['Frost Warden', 'I keep the bell keeper’s voice. The plates are what keep moving my hands.'],
        ['Mira', 'Then stay with us through all three rounds. We’ll come down together.'],
      ],
      stages: [
        { id: 'summit-crossing', title: 'Cross the aurora bridge', track: 'the-ice-giants', requirement: { accuracy: 68 }, description: 'Reach the shrine before the bridge freezes.' },
        { id: 'shrine-bells', title: 'One bell is still warm', track: 'mountain-emperor', optional: true, requirement: { accuracy: 78 }, description: 'A short rehearsal before the Warden wakes.' },
        { id: 'warden-armor', title: 'Frost Warden · Frozen Armor', track: 'carol-of-the-bells', after: 'summit-crossing', bossRound: 1, requirement: { accuracy: 78 }, description: 'Read the attack warnings and break the armor before the song ends.',
          dialogue: [
        ['Frost Warden', 'Keep back while the little bells rattle. The plate is winding up.'],
        ['Tavi', 'There are two cracks on the front. Both spread on the same beat.'],
        ['Mira', 'Wait for the empty bar, then land the next bell together.'],
        ['Frost Warden', 'When it breaks, leave me a moment to catch the core.'],
      ] },
        { id: 'warden-blizzard', title: 'Frost Warden · Whiteout', track: 'mega-hyper-ultrastorm', after: 'warden-armor', bossRound: 2, requirement: { accuracy: 83 }, description: 'Lock into the heavy beat. Misses hurt more in the storm, and clean streaks recover HP.',
          dialogue: [
        ['Tavi', 'The plates are down. The bridge is still drawing power.'],
        ['Frost Warden', 'It can move the marks on the floor now. They slip as one set.'],
        ['Mira', 'We can watch the order they settle in. Stay on the pulse when the snow comes across.'],
        ['Tavi', 'I’ll disconnect the bridge as soon as I can touch the rail.'],
        ['Frost Warden', 'Wait for me to call it. I’ve had enough accidents tonight.'],
      ] },
        { id: 'warden-overdrive', title: 'Frost Warden · Aurora Overdrive', track: 'volatile-reaction', after: 'warden-blizzard', bossRound: 3, requirement: { accuracy: 87 }, description: 'Break the last shield. The score can survive misses as long as your HP holds.',
          dialogue: [
        ['Tavi', 'The rail is warm. The last circuit goes straight into the core.'],
        ['Frost Warden', 'I have one good grip left. I can ground it halfway through the phrase.'],
        ['Mira', 'Give the signal when you feel it loosen.'],
        ['Frost Warden', 'The marks will turn again. Follow the solid notes and keep space for the return.'],
        ['Tavi', 'And after the last chord?'],
        ['Frost Warden', 'Let the song finish. I want to hear what comes after my part.'],
      ] },
      ],
    },
  ],
  finale: {
    id: 'aurora-symphony', title: 'Aurora Symphony', track: 'we-wish-you',
    requirement: { accuracy: 60 }, description: 'Return to the square for the village’s final concert.',
    dialogue: [
        ['Mira', 'The last lantern is still dark. I saved it for you.'],
        ['Frost Warden', 'You want me to ring the bell? In front of everyone?'],
        ['Tavi', 'Just the opening. I’ve disconnected the relay. The square can answer for itself.'],
        ['Frost Warden', 'The keeper used to leave a bar for late arrivals. Is that still the custom?'],
        ['Mira', 'Tonight especially. The folks from the far houses are only just coming over the bridge.'],
        ['Tavi', 'I put the cylinder in the clock case. You can hear the whole rehearsal whenever you want.'],
        ['Frost Warden', 'Tomorrow. Tonight leave the doors open.'],
      ],
  },
});

const formerWinterBoss = { id: 'frost-warden', title: 'Frost Warden', track: 'tuba-plum', boss: true };

export const WINTER_TRACKS = [
  { id: 'jingle-bells', title: 'Jingle Bells', isrc: 'USUAN1100187', role: 'Festive Home', file: 'jingle-bells.mp3' },
  { id: 'jingle-calm', title: 'Jingle Bells (Calm)', isrc: 'USUAN1100188', role: 'Cozy Profile', file: 'jingle-calm.mp3' },
  { id: 'silent-night', title: 'Silent Night', isrc: 'USUAN1100075', role: 'Frozen Village', file: 'silent-night.mp3' },
  { id: 'deck-the-halls', title: 'Deck the Halls B', isrc: 'USUAN1100368', role: 'Clockwork Workshop', file: 'deck-the-halls.mp3' },
  { id: 'oh-holy-night', title: 'Oh Holy Night', isrc: 'USUAN1100127', role: 'Crystal Cavern', file: 'oh-holy-night.mp3', archived: true },
  { id: 'sugar-plum', title: 'Dance of the Sugar Plum Fairy', isrc: 'USUAN1100625', role: 'Aurora Summit', file: 'sugar-plum.mp3' },
  { id: 'tuba-plum', title: 'Dance of the Tuba Plum Fairy', isrc: 'USUAN1900027', role: 'Frost Warden', file: 'tuba-plum.mp3', archived: true },
  { id: 'we-wish-you', title: 'We Wish you a Merry Christmas', isrc: 'USUAN1100369', role: 'Aurora Symphony', file: 'we-wish-you.mp3' },
  { id: 'silent-night-vocal', title: 'Silent Night', artist: 'Catharine Eastman', vocal: true, role: 'Crystal Cavern', file: 'silent-night-vocal.mp3', archived: true },
  { id: 'little-town', title: 'O Little Town of Bethlehem', artist: 'Jason Silver', vocal: true, role: 'Crystal Cavern', file: 'little-town.mp3' },
  { id: 'angels-on-high', title: 'Angels We Have Heard on High', artist: 'U.S. Army Chorus', vocal: true, role: 'Frozen Village', file: 'angels-on-high.mp3', archived: true },
  { id: 'joy-to-the-world', title: 'Joy to the World', artist: 'U.S. Army Chorus', vocal: true, role: 'Frost Warden', file: 'joy-to-the-world.mp3', archived: true },
  { id: 'coventry-carol', title: 'Coventry Carol', artist: 'U.S. Army Chorus', vocal: true, role: 'Original Whiteout recording', file: 'coventry-carol.mp3', keepChart: true , archived: true },
  { id: 'wassail', title: 'Here We Come A-Wassailing', artist: 'U.S. Army Chorus', vocal: true, role: 'Village / Workshop', file: 'wassail.mp3', archived: true },
  { id: 'o-tannenbaum', title: 'O Tannenbaum (O Christmas Tree)', artist: 'U.S. Army Chorus', vocal: true, role: 'Original Workshop recording', file: 'o-tannenbaum.mp3', keepChart: true , archived: true },
  { id: 'carol-of-the-bells', title: 'Carol of the Bells', artist: 'U.S. Air Force Heritage of America Band', role: 'Frost Warden', file: 'carol-of-the-bells.mp3' },
  { id: 'first-voice', title: 'Silent Night · The First Voice', artist: 'Rhythm Forge / Catharine Eastman', vocal: true, role: 'Recovered radio recording', file: 'first-voice.mp3', archived: true },
  { id: 'silent-night-rock', title: 'Silent Night · Rock', artist: 'Rhythm Forge / Catharine Eastman', vocal: true, role: 'Signal in conflict', file: 'silent-night-rock.mp3', archived: true },
  { id: 'silent-night-swing', title: 'Silent Night · Swing', artist: 'Rhythm Forge / Catharine Eastman', vocal: true, role: 'Signal restored', file: 'silent-night-swing.mp3', archived: true },
  { id: 'aurora-medley', title: 'Stars Above the Square', artist: 'Rhythm Forge / credited excerpts', vocal: true, role: 'After the concert', file: 'aurora-medley.mp3', archived: true },
  { id: 'not-a-christmas-song', title: 'This Is Not a Christmas Song', artist: 'NEFFEX', vocal: true, role: 'Frost Warden', file: 'not-a-christmas-song.mp3', archived: true },
  { id: 'mary-christmas', title: 'Mary Christmas', artist: 'Nexto', vocal: true, role: 'Clockwork Workshop', file: 'mary-christmas.mp3' },
  { id: 'up-on-a-housetop', title: 'Up on a Housetop', isrc: 'USUAN1100365', role: 'Village detour', file: 'up-on-a-housetop.mp3' },
  { id: 'holiday-weasel', title: 'Holiday Weasel', isrc: 'USUAN1900028', role: 'Frozen Village', file: 'holiday-weasel.mp3' },
  { id: 'krampus-workshop', title: 'Krampus Workshop', isrc: 'USUAN1900029', role: 'Clockwork Workshop', file: 'krampus-workshop.mp3' },
  { id: 'the-machine-thinks', title: 'The Machine Thinks', isrc: 'USUAN1100351', role: 'Clockwork Workshop', file: 'the-machine-thinks.mp3' },
  { id: 'hall-of-the-mountain-king', title: 'Hall of the Mountain King', isrc: 'USUAN1200072', role: 'Crystal Cavern', file: 'hall-of-the-mountain-king.mp3' },
  { id: 'the-snow-queen', title: 'The Snow Queen', isrc: 'USUAN1100872', role: 'Crystal Cavern', file: 'the-snow-queen.mp3' },
  { id: 'the-ice-giants', title: 'The Ice Giants', isrc: 'USUAN1900053', role: 'Aurora Summit', file: 'the-ice-giants.mp3' },
  { id: 'mega-hyper-ultrastorm', title: 'Mega Hyper Ultrastorm', isrc: 'USUAN1700003', role: 'Frost Warden: Whiteout', file: 'mega-hyper-ultrastorm.mp3' },
  { id: 'volatile-reaction', title: 'Volatile Reaction', isrc: 'USUAN1400039', role: 'Frost Warden: Aurora Overdrive', file: 'volatile-reaction.mp3' },
  { id: 'reawakening', title: 'Reawakening', isrc: 'USUAN1400017', role: 'The First Voice', file: 'reawakening.mp3' },
  { id: 'mountain-emperor', title: 'Mountain Emperor', isrc: 'USUAN1700012', role: 'Encore', file: 'mountain-emperor.mp3' },
  { id: 'village-consort', title: 'Village Consort', isrc: 'USUAN1700007', role: 'Encore', file: 'village-consort.mp3' },
  { id: 'march-of-the-spoons', title: 'March of the Spoons', isrc: 'USUAN1700008', role: 'Winter Survey', file: 'march-of-the-spoons.mp3' },
  { id: 'frozen-star', title: 'Frozen Star', isrc: 'USUAN1100356', role: 'Winter Survey', file: 'frozen-star.mp3' },
];

export const WINTER_FEATURED_VOCALS = ['mary-christmas', 'little-town'];

const winterNightLines = [[.32, 4.15, 'Silent night, holy night'], [4.68, 8.58, 'All is calm, all is bright'],
  [8.99, 12.81, 'Round yon Virgin, Mother and Child'], [13.31, 17.51, 'Holy infant so tender and mild'],
  [17.96, 26.20, 'Sleep in heavenly peace'], [26.92, 35.22, 'Sleep in heavenly peace']];
const shiftWinterLyrics = (lines, offsetFor) => lines.map(([at, end, line], index) => {
  const offset = offsetFor(index);
  return [at + offset, end + offset, line];
});
const winterArrangementLyrics = length => shiftWinterLyrics(winterNightLines, index => length * (1 + Math.floor(index / 2)));
export const WINTER_MUSIC_GUIDE = {
  'up-on-a-housetop': { preview: 12, genre: 'Holiday', motif: 'Bells and bouncing piano', chartMode: 'balanced' },
  'holiday-weasel': { preview: 15, genre: 'Holiday', motif: 'Syncopated mallets and bassoon', chartMode: 'balanced' },
  'krampus-workshop': { preview: 18, genre: 'Holiday orchestral', motif: 'Low brass replies and glockenspiel', chartMode: 'balanced' },
  'the-machine-thinks': { preview: 29, genre: 'Electronic', motif: 'Machine pulse and stacked percussion', chartMode: 'balanced' },
  'hall-of-the-mountain-king': { preview: 54, genre: 'Orchestral', motif: 'Repeated strings accelerating into tutti', chartMode: 'balanced' },
  'the-snow-queen': { preview: 36, genre: 'Winter orchestral', motif: 'Celesta accents over swells', chartMode: 'balanced' },
  'the-ice-giants': { preview: 13, genre: 'Cinematic', motif: 'Orchestral attacks and percussion', chartMode: 'balanced' },
  'mega-hyper-ultrastorm': { preview: 31, genre: 'Chiptune rock', motif: 'Fast synth loop and kick accents', chartMode: 'technical' },
  'volatile-reaction': { preview: 31, genre: 'Battle orchestra', motif: 'Seven-beat brass and percussion phrases', chartMode: 'technical' },
  'reawakening': { preview: 49, genre: 'Cinematic', motif: 'Arpeggios, bass and string response', chartMode: 'balanced' },
  'mountain-emperor': { preview: 33, genre: 'Cinematic', motif: 'Orchestral build and timpani', chartMode: 'balanced' },
  'village-consort': { preview: 33, genre: 'Acoustic folk', motif: 'Medieval dance accents', chartMode: 'balanced' },
  'march-of-the-spoons': { preview: 40, genre: 'Orchestral', motif: 'Pizzicato and woodwind articulation', chartMode: 'balanced' },
  'frozen-star': { preview: 30, genre: 'Electronic', motif: 'Synth arpeggios and sparse downbeats', chartMode: 'balanced' },
  'jingle-bells': { preview: 14, motif: 'Bells and backbeat' },
  'jingle-calm': { preview: 12, motif: 'Soft melody' },
  'silent-night': { preview: 12, motif: 'Piano melody' },
  'deck-the-halls': { preview: 22, motif: 'Rhythmic accents' },
  'oh-holy-night': { preview: 24, motif: 'Piano accents' },
  'sugar-plum': { preview: 13, motif: 'Celesta and alternating taps' },
  'tuba-plum': { preview: 12, motif: 'Low-register bass' },
  'we-wish-you': { preview: 12, motif: 'Repeated melodic phrase' },
  'silent-night-vocal': { preview: 13, genre: 'A cappella', motif: 'Vocal phrasing', lyrics: winterNightLines },
  'silent-night-rock': { preview: 5, genre: 'Rock', motif: 'Power chords and answering voice', lyrics: winterArrangementLyrics(7.57) },
  'silent-night-swing': { preview: 5, genre: 'Swing', motif: 'Swung offbeats and answering voice', lyrics: winterArrangementLyrics(8.88) },
  'little-town': { preview: 48, genre: 'Acoustic pop', motif: 'Vocal and accompaniment' },
  'angels-on-high': { preview: 22, genre: 'Choir', motif: 'Choir responses' },
  'coventry-carol': { preview: 37, genre: 'Choir', motif: 'Entries after the rest' },
  'joy-to-the-world': { preview: 27, genre: 'Choir', motif: 'Choral peaks' },
  'wassail': { preview: 17, genre: 'Choir', motif: 'Syllabic attacks' },
  'o-tannenbaum': { preview: 22, genre: 'Choir', motif: 'Vocal accents' },
  'carol-of-the-bells': { preview: 31, motif: 'Four-note bell motif' },
  'first-voice': { preview: 8, genre: 'A cappella', motif: 'A verse recovered from the radio' },
  'aurora-medley': { preview: 23, motif: 'Bells, workshop rhythm, voice and summit motif', lyrics: shiftWinterLyrics(winterNightLines.slice(0, 2), () => 25) },
  'not-a-christmas-song': { preview: 10, genre: 'Rap rock', motif: 'Heavy backbeat and repeated vocal hook', chartMode: 'beat' },
  'mary-christmas': { preview: 28, genre: 'Afrobeat · R&B', motif: 'Syncopated percussion and the vocal hook', chartMode: 'beat' },
};

export function winterLyricAt(trackId, time) {
  const lines = WINTER_MUSIC_GUIDE[trackId]?.lyrics;
  return lines?.find(([at, end]) => at <= time && time < end)?.[2] || '';
}

const reward = (id, name, slot, color, style) => ({ id, name, slot, color, style });
export const WINTER_JOURNEY = [
  reward('winter-welcome', 'Winter Welcome', 'title', '#cff7ff'),
  reward('pine-frame', 'Pine Wreath', 'avatarFrame', '#6edeb2'),
  reward('lantern-banner', 'Lantern Trail', 'banner', '#dba163'),
  reward('frost-strike', 'Frost Strike', 'hitEffect', '#9be4ff'),
  reward('snowburst', 'Snowburst', 'hitEffect', '#e5faff'),
  reward('glacial-points', 'Glacial Points', 'noteSkin', '#70cbff', 'diamond'),
  reward('village-lights', 'Village Lights', 'receptorSkin', '#ffd58b', 'bar'),
  reward('village-keeper', 'Village Keeper', 'title', '#ffdea0'),
  reward('workshop-brass', 'Workshop Brass', 'avatarFrame', '#efad61'),
  reward('frozen-light', 'Frozen Light', 'receptorSkin', '#9ceaff', 'diamond'),
  reward('clockwork-dusk', 'Clockwork Dusk', 'banner', '#f58c71'),
  reward('copper-sparks', 'Copper Sparks', 'hitEffect', '#ffb779'),
  reward('bell-ringer', 'Bell Ringer', 'title', '#ffe0ab'),
  reward('cavern-halo', 'Cavern Halo', 'receptorSkin', '#a6a8ff', 'ring'),
  reward('snow-crystal-notes', 'Snow Crystal Notes', 'noteSkin', '#d8faff', 'diamond'),
  reward('blue-flame', 'Blue Flame', 'hitEffect', '#4eb7ff'),
  reward('glacier-path', 'Glacier Path', 'banner', '#6fa7ff'),
  reward('crystal-ramble', 'Crystal Ramble', 'title', '#a5bfff'),
  reward('summit-halo', 'Summit Halo', 'avatarFrame', '#a998f6'),
  reward('aurora-night', 'Aurora Night', 'banner', '#aa89ff'),
  reward('aurora-notes', 'Aurora Notes', 'noteSkin', '#d5a9ff', 'neon'),
  reward('grounded-lights', 'Grounded Lights', 'receptorSkin', '#8ae0d4', 'bar'),
  reward('northern-flare', 'Northern Flare', 'hitEffect', '#a297ff'),
  reward('wardens-echo', 'Warden’s Echo', 'title', '#bdadff'),
  reward('winter-guardian', 'Winter Guardian', 'avatarFrame', '#ede7ff'),
  reward('summit-dusk', 'Summit Dusk', 'banner', '#8466db'),
  reward('symphony-ring', 'Symphony Ring', 'receptorSkin', '#ffc7a6', 'ring'),
  reward('core-note', 'Aurora Core Note', 'noteSkin', '#ffe3a2', 'orb'),
  reward('first-light', 'First Light', 'hitEffect', '#ffdf91'),
  reward('aurora-master', 'Aurora Master', 'title', '#fff0b5'),
].map((item, index) => ({ ...item, level: index + 1, threshold: 15 * index + 2 * index ** 2 }));

export const WINTER_FORGE = [
  { ...reward('forge-snowflake', 'Snowflake Avatar', 'avatar', '#e2faff', '❄'), price: 18 },
  { ...reward('forge-frost-trail', 'Frost Trail', 'hitEffect', '#b0f2ff'), price: 30 },
  { ...reward('forge-christmas-lights', 'Christmas Lights Receptors', 'receptorSkin', '#ffc682', 'arrow'), price: 36 },
  { ...reward('forge-crystal-note', 'Crystal Note Skin', 'noteSkin', '#cbaeff', 'diamond'), price: 42 },
  { ...reward('forge-aurora-frame', 'Aurora Profile Frame', 'avatarFrame', '#98f1e5'), price: 45 },
  { ...reward('forge-legendary-banner', 'Legendary Winter Banner', 'banner', '#ffc575'), price: 65 },
  { ...reward('forge-winter-title', 'Forger of Winter', 'title', '#fff2bc'), price: 55 },
  { ...reward('forge-summit-background', 'Summit Showfall', 'background', '#c4b9fb', 'frost-warden.jpg'), price: 74 },
];
export const WINTER_MASTERY_SHARDS = 5;
export const WINTER_SNOWFLAKES = ['map', 'lantern', 'gear', 'crystal', 'gift', 'concert'];
export const WINTER_BOSS_IDS = ['warden-armor', 'warden-blizzard', 'warden-overdrive'];
export const WINTER_RESCUES = { choir: 'Rescue the choir', signal: 'Hold the signal line' };
export const WINTER_CLUES = {
  tuning: { chapter: 'village', after: 'lantern-trail', item: 'Etched tuning fork', text: 'The tuning fork is stamped “First voice missing.”' },
  cylinder: { chapter: 'cavern', after: 'door-of-echoes', item: 'Cracked cylinder', text: 'The cylinder has one track marked “First voice” and the Warden’s signature.' },
};
export const WINTER_SHORTCUTS = {
  village: { after: 'lantern-trail', target: 'lantern-chorus', accuracy: 91 },
  workshop: { after: 'clock-restoration', target: 'workshop-signal', accuracy: 93 },
  cavern: { after: 'door-of-echoes', target: 'voice-in-the-ice', accuracy: 94 },
  summit: { after: 'shrine-bells', target: 'warden-armor', accuracy: 95 },
};
export const winterEncoreStages = [
  { id: 'first-voice', title: 'The First Voice', track: 'reawakening', secret: true, requirement: { accuracy: 75 }, description: 'Play the recording recovered from the tuning fork and cylinder.' },
  { id: 'echo-in-conflict', title: 'Echo in Conflict', track: 'march-of-the-spoons', encore: true, requirement: { accuracy: 75 }, description: 'The Warden answers the old melody with a rougher rhythm.',
    dialogue: [
        ['Tavi', 'I remember why the rehearsal went wrong. I kept counting across the bar where you needed to come in.'],
        ['Frost Warden', 'You were frightened it would go quiet.'],
        ['Tavi', 'I was frightened you’d hear me make a mistake.'],
        ['Frost Warden', 'Play the answer this time. I’ll leave the first beat to you.'],
      ] },
  { id: 'echo-at-home', title: 'Echo at Home', track: 'village-consort', encore: true, after: 'echo-in-conflict', requirement: { accuracy: 75 }, description: 'The square turns the Warden’s reply into a dance.',
    dialogue: [
        ['Mira', 'The lanterns at the doors are the only lights still on.'],
        ['Tavi', 'People are dancing around them. Shall we move the relay out of the way?'],
        ['Frost Warden', 'Leave it. I think I’d like to hear people stepping around something I made.'],
      ] },
  { id: 'aurora-medley', title: 'Stars Above the Square', track: 'frozen-star', encore: true, requirement: { accuracy: 75 }, description: 'A quieter encore after the crowd leaves the square.' },
];
const winterSurveyStages = [
  { id: 'survey-lanterns', title: 'Lantern survey', track: 'up-on-a-housetop', requirement: { accuracy: 80, combo: 15 } },
  { id: 'survey-relay', title: 'Relay survey', track: 'krampus-workshop', requirement: { accuracy: 85, combo: 18 } },
  { id: 'survey-cavern', title: 'Cavern survey', track: 'the-snow-queen', requirement: { accuracy: 88 } },
  { id: 'survey-summit', title: 'Summit survey', track: 'the-ice-giants', requirement: { accuracy: 86, combo: 20 } },
].map(stage => ({ ...stage, survey: true }));

export function winterSurveyWeek(now = Date.now()) {
  const first = Date.UTC(2026, 10, 23);
  return Math.max(0, Math.floor((now - first) / 604_800_000));
}

export function winterSurveyForWeek(week) {
  return winterSurveyStages[week % winterSurveyStages.length];
}

export const WINTER_COSMETICS = [...WINTER_JOURNEY, ...WINTER_FORGE,
  reward('aurora-guardian', 'Aurora Guardian', 'title', '#ffe5a1'),
  reward('hidden-snowflake', 'The Snow Between Notes', 'avatarFrame', '#eff9ff'),
  reward('warden-fragment-1', 'Warden Frame · Left', 'avatarFrame', '#92c5e8'),
  reward('warden-fragment-2', 'Warden Frame · Crest', 'avatarFrame', '#c0bcff'),
  reward('warden-fragment-3', 'Warden Frame · Right', 'avatarFrame', '#cf9ef4'),
  reward('warden-frame', 'Frost Warden Frame', 'avatarFrame', '#b2edff'),
  reward('warden-frame-gauntlet', 'Frost Warden Frame · Aurora', 'avatarFrame', '#ffd993')];

const winterPhaseTitle = ['Exposed', 'Counterattack', 'Enraged'];
export const WINTER_ATTACK_NAMES = ['Frost lock · Aim at the fixed marks', 'Whiteout · Watch notes emerge', 'Aurora echoes · Follow the solid notes'];
export const WINTER_INTERFERENCE_PROFILES = {
  easy:   { drift: .07, speed: .08, veil: .23, receptor: .10, echo: 0, guardMs: 320 },
  normal: { drift: .18, speed: .18, veil: .43, receptor: .23, echo: 1, guardMs: 275 },
  hard:   { drift: .29, speed: .30, veil: .61, receptor: .36, echo: 1, guardMs: 235 },
  expert: { drift: .40, speed: .43, veil: .76, receptor: .48, echo: 2, guardMs: 200 },
};

export function winterInterference(boss, pressure, settings, effects) {
  if(!boss||pressure!=='attack'||!settings.effects||settings.reducedMotion||effects.interference===false)return 0;
  return Math.max(0,Math.min(1,effects.strength??.75));
}
const winterUnit = value => Math.max(0,Math.min(1,value));
function winterSmooth(value) {
  const t=winterUnit(value);
  return t*t*(3-2*t);
}

export function winterAttackVisual(boss, phase, timeMs, strength, rate = 1) {
  const profile=WINTER_INTERFERENCE_PROFILES[boss.difficulty]||WINTER_INTERFERENCE_PROFILES.easy;
  const ramp=Math.min(240,boss.beat*.48);
  const power=strength*winterSmooth(Math.min(timeMs-phase.attackStart,phase.attackEnd-timeMs)/ramp);
  return {round:boss.round,profile,power,guardMs:profile.guardMs*rate,
    wave:Math.PI*(timeMs-phase.attackStart)/boss.beat,
    tint:['#a3ddff','#7bcddc','#df9bf0'][boss.round-1]};
}

export function winterNoteVisual(attack, delta, lane) {
  if(delta<=attack.guardMs||delta>=2100)return null;
  const {profile,round,wave}=attack;
  const approach=winterSmooth((delta-attack.guardMs)/345)*winterSmooth((2100-delta)/460)*attack.power;
  const skew=Math.sin(wave*.63+lane*1.45+delta/490);
  const swell=Math.sin(wave*.52-lane*.72+delta/690);
  return {
    laneOffset:profile.drift*approach*skew*(round===2?.64:1),
    visualDelta:delta+Math.min(550,delta-attack.guardMs)*profile.speed*approach*swell*(round===1?.42:1),
    opacity:1-profile.veil*approach*(round===1?.29:(.76+.24*skew)),
    tint:approach*(round===2?.72:.85),
    echoAlpha:round===3&&delta>attack.guardMs+190?approach*.8:0,
  };
}

export function winterReceptorVisual(attack, lane) {
  const {round,wave,profile,power}=attack;
  const swing=Math.sin(wave*.7+lane*Math.PI/2)*profile.receptor*power;
  return {laneOffset:swing*(round===2?.55:1), heightOffset:swing*(round===1?.68:.92),
    opacity:1-power*(round===2?.28:.51), squeeze:1+.26*power*Math.cos(wave*.7+lane*1.4)};
}
const winterBossScale = { easy: .73, normal: .78, hard: .83, expert: .87 };
const winterHpScale = { easy: .61, normal: .77, hard: .91, expert: 1 };
const winterDamage = { marvelous: 1, perfect: .95, great: .81, good: .44, ok: .15, bad: 0, miss: 0 };

export function eventIsAvailable(config, version) {
  const [major, minor] = String(version || '').split('.').map(Number);
  return major === config.availability.major && minor === config.availability.minor;
}

export function winterAsset(file) {
  return new URL('./public/winter/' + file, document.baseURI).href;
}

export function findWinterStage(id) {
  return WINTER_EVENT.chapters.flatMap(chapter => chapter.stages).find(stage => stage.id === id)
    || winterEncoreStages.find(stage => stage.id === id)
    || winterSurveyStages.find(stage => stage.id === id)
    || (id === WINTER_EVENT.finale.id ? WINTER_EVENT.finale : null)
    || (id === formerWinterBoss.id ? formerWinterBoss : null);
}

export function winterTrackAvailable(track, progress) {
  return !!track && !track.archived &&
    (track.id!=='reawakening'||winterStageUnlocked(findWinterStage('first-voice'),progress));
}

export const winterStageRewardIsBoss = stage => !!stage?.bossRound || stage === formerWinterBoss;

export function winterState(seasonal, ledger = []) {
  const local = seasonal?.[WINTER_EVENT.id] || {};
  const stages = local.stages || {};
  const core = WINTER_EVENT.chapters.map(chapter => !!stages[chapter.finish]?.cleared || chapter.legacy.some(id => {
    const evidence = stages[id];
    return evidence?.cleared && (evidence.campaignRevision || 1) === 1;
  }));
  const xp = ledger.filter(item => item.resource === 'winter-xp').reduce((sum, item) => sum + item.amount, 0);
  const shards = ledger.filter(item => item.resource === 'aurora-shards').reduce((sum, item) => sum + item.amount, 0);
  const unlocked = new Set(ledger.filter(item => item.resource === 'unlock' && item.rewardId).map(item => item.rewardId));
  WINTER_BOSS_IDS.forEach((id, index) => { if (stages[id]?.cleared) unlocked.add('warden-fragment-' + (index + 1)); });
  if (WINTER_BOSS_IDS.every(id => stages[id]?.cleared)) unlocked.add('warden-frame');
  if (Object.keys(local.expedition?.gauntletWins || {}).length) unlocked.add('warden-frame-gauntlet');
  const rewards = WINTER_JOURNEY.filter(item => item.threshold <= xp);
  return { ...local, stages, core, shards, xp, level: rewards.at(-1)?.level || 1, unlocked,
    complete: !!stages[WINTER_EVENT.finale.id]?.cleared };
}

export function winterStageUnlocked(stage, progress) {
  if (stage.id === WINTER_EVENT.finale.id) return progress.core.every(Boolean);
  if (stage.secret) return Object.keys(WINTER_CLUES).every(id => progress.expedition?.clues?.[id]);
  if (stage.encore || stage.survey) return progress.complete && (!stage.after || !!progress.stages[stage.after]?.cleared);
  const chapter = WINTER_EVENT.chapters.findIndex(item => item.stages.includes(stage));
  if (chapter < 0 || (chapter > 0 && !progress.core[chapter - 1])) return false;
  const cleared = id => !!progress.stages[id]?.cleared;
  const shortcut = WINTER_SHORTCUTS[WINTER_EVENT.chapters[chapter].id];
  if (shortcut?.target === stage.id && (progress.stages[shortcut.after]?.accuracy || 0) >= shortcut.accuracy) return true;
  return cleared(stage.id) || ((!stage.after || cleared(stage.after)) && (!stage.afterAny || stage.afterAny.some(cleared)));
}

export function winterStoryChange(account, action, id, now = Date.now()) {
  const progress = winterState(account.seasonal, account.ledger);
  const expedition = { ...progress.expedition };
  if (action === 'rescue') {
    if (!Object.hasOwn(WINTER_RESCUES, id) || !progress.stages['lantern-trail']?.cleared) throw Error('Relight the trail before choosing who to help.');
    expedition.rescue ||= { id, at: now };
  } else {
    const clue = WINTER_CLUES[id];
    if (!clue || !progress.stages[clue.after]?.cleared) throw Error('Explore that chapter before searching the prop.');
    expedition.clues = { ...expedition.clues, [id]: expedition.clues?.[id] || now };
  }
  return { ...account.seasonal, [WINTER_EVENT.id]: { stages: {}, ...account.seasonal?.[WINTER_EVENT.id], expedition } };
}

export function winterStoryLines(scene, progress) {
  const lines = [...(scene.dialogue || [])];
  const choice = progress.expedition?.rescue?.id;
  if ((scene.id === 'workshop' || scene.id === 'workshop-signal') && choice) {
    lines.push(['Tavi', choice === 'choir' ? 'The choir you helped is here to carry the signal.' : 'The line you held kept the relay alive. We can call the choir now.']);
  }
  if (scene.secret) lines.push(['Recording · First Voice', 'I was the village’s first bell keeper. The core carried my voice into the Warden’s frame.']);
  if (scene.id === WINTER_EVENT.finale.id && progress.stages['echo-route']?.cleared && progress.stages['crystal-route']?.cleared) {
    lines.push(['Mira', 'The Echo route answered with space. Crystal answered with speed. Tonight the square gets both rhythms.'],
      ['Frost Warden', 'Leave the second lantern lit. I want to hear the encore from here.']);
  }
  return lines;
}

export function winterBossJournal(plays) {
  return WINTER_BOSS_IDS.map((id, index) => {
    const rows = plays.filter(play => play.eventStageId === id && !play.practice);
    const clears = rows.filter(play => play.completed && !play.failed && play.bossHp === 0 && play.bossPlayerHp > 0 &&
      play.accuracy >= findWinterStage(id).requirement.accuracy && (!play.bossRematch || winterRematchMet(play)));
    const byDifficulty = ['easy','normal','hard','expert'].map(difficulty => {
      const times = clears.filter(play => play.difficulty === difficulty);
      return { difficulty, bestHp: Math.max(0, ...times.map(play => play.bossPlayerHp)),
        accuracy: Math.max(0, ...times.map(play => play.accuracy)), noMiss: times.some(play => play.result?.judgements?.miss === 0) };
    });
    return { id, index, attempts: rows.length, failures: rows.length - clears.length, byDifficulty };
  });
}

export function winterRematchMet(play) {
  if (play.bossRematch === 'health') return play.bossPlayerHp >= .9;
  if (play.bossRematch === 'combo') return play.totalObjects > 0 && play.maxCombo === play.totalObjects;
  return true;
}

export function winterGauntletWin(play, prior) {
  if (!play.bossRun || play.eventStageId !== WINTER_BOSS_IDS[2]) return null;
  const matching = [...prior.filter(row => row.bossRun === play.bossRun && row.difficulty === play.difficulty), play]
    .sort((a, b) => a.completedAt - b.completedAt);
  if (matching.length !== WINTER_BOSS_IDS.length || matching.some((row, index) =>
      row.eventStageId !== WINTER_BOSS_IDS[index] || !row.completed || row.failed || row.practice || row.autoplay || row.bossRematch ||
      !Number.isFinite(row.completedAt) || (index > 0 && row.completedAt <= matching[index - 1].completedAt) ||
      row.bossHp !== 0 || !Number.isFinite(row.bossPlayerHp) || row.bossPlayerHp <= 0 || row.bossPlayerHp > 1 ||
      row.accuracy < findWinterStage(WINTER_BOSS_IDS[index]).requirement.accuracy)) return null;
  if (matching[0].bossStartHp !== 1 || matching.slice(1).some((row, index) => !Number.isFinite(row.bossStartHp) ||
      Math.abs(row.bossStartHp - Math.min(1, matching[index].bossPlayerHp + .12)) > .00001)) return null;
  return { at: play.completedAt, hp: play.bossPlayerHp, score: matching.reduce((sum, row) => sum + row.score, 0) };
}

const wardenLaneLayouts={
  inner:[0,2,1,3],
  mirror:[3,2,1,0],
  rotate:[3,0,1,2],
};
export function winterControlAt(boss,timeMs){
  if(!boss||boss.damage>=boss.target)return null;
  return boss.control?.find(window=>timeMs>=window.warning&&timeMs<window.end)||null;
}

function wardenControlWindows(notes,duration,beat,round,difficulty){
  if(round===1||difficulty==='easy')return [];
  let soundEnd=0;
  const boundaries=[];
  for(const note of notes){
    if(note.timeMs-soundEnd>=244)boundaries.push({at:(soundEnd+note.timeMs)/2,gap:note.timeMs-soundEnd});
    soundEnd=Math.max(soundEnd,note.endTimeMs||note.timeMs);
  }
  const sections=difficulty==='expert'?[[.28,.56],[.57,.84]]:[[.40,.76]];
  const windows=[];
  for(const [from,to] of sections){
    const span=boundaries.filter(boundary=>boundary.at>=duration*from&&boundary.at<=duration*to);
    if(span.length<2)continue;
    const start=span[0].at;
    const end=span.find(boundary=>boundary.at>=start+Math.max(2500,beat*6))?.at;
    if(!end)continue;
    const mode=difficulty==='normal'?'inner':round===2?'mirror':'rotate';
    const name={inner:'Inner lanes swap',mirror:'Mirror lanes',rotate:'Rotate lanes'}[mode];
    windows.push({warning:start-Math.max(1800,beat*4),start,end,name,lanes:wardenLaneLayouts[mode]});
  }
  return windows;
}

export function createWinterBoss(chart, objects, round, { hp = 1, training = false } = {}) {
  const tempo = chart.metadata.bpm || 120, beat = 60_000 / tempo, bar = (round===3&&chart.chartId.includes('volatile-reaction')?7:4) * beat;
  const duration = chart.metadata.audioDurationMs, offset = (chart.metadata.offsetMs || 0) % bar;
  const phrase = measure => Math.round((duration * measure - offset) / bar) * bar + offset;
  const difficulty = chart.metadata.difficulty;
  const chords = [];
  let longestRest = null, tail = null, lastSound = 0;
  for (let index = 0; index < chart.notes.length; index++) {
    const note = chart.notes[index], gap = note.timeMs - lastSound;
    if (lastSound > duration * .15 && note.timeMs < duration * .82 && gap >= 650 && gap > (longestRest?.duration || 0)) {
      longestRest = { start: Math.max(lastSound, note.timeMs - 2 * beat), hit: note.timeMs, duration: gap };
    }
    if (!tail && note.type === 'hold' && note.endTimeMs > duration * .42) tail = note;
    lastSound = Math.max(lastSound, note.endTimeMs || note.timeMs);
    const before = chart.notes[index - 1];
    if (before?.timeMs === note.timeMs && before.lane !== note.lane && note.timeMs > duration * .20 && note.timeMs < duration * .80) {
      if (chords.at(-1)?.at !== note.timeMs) chords.push({ at: note.timeMs, ids: new Set([before.id]) });
      chords.at(-1).ids.add(note.id);
    }
  }
  const chord = chords[Math.floor(chords.length / 2)];
  const control=training?[]:wardenControlWindows(chart.notes,duration,beat,round,difficulty);
  return { round, difficulty, damage: 0, target: Math.max(1, objects * ((winterBossScale[difficulty] || .73) + .02 * (round - 1))),
    duration, beat, start: Math.max(4 * beat, phrase(.10), (chart.notes[0]?.timeMs || 0)),
    phaseMarks: [phrase(.33), phrase(.67)], resonance: .2, playerHp: hp,
    cleanHits: 0, hitsTaken: 0, training,
    control, chord, chordHits: new Set(), rest: longestRest, tail, tailDone: false, vulnerableUntil: -1,
    phraseStart: round === 3 ? phrase(.58) : -1, phraseEnd: round === 3 ? phrase(.70) : -1,
    phraseBroken: false, phraseDone: false, aided: false, trail: [], message: '', messageUntil: -1 };
}
export function winterBossPhase(boss, timeMs) {
  if(boss.damage>=boss.target)return {phase:3,name:'Armor shattered',pressure:'quiet',mechanic:''};

  const phase = timeMs < boss.phaseMarks[0] ? 0 : timeMs < boss.phaseMarks[1] ? 1 : 2;
  const cycle = (boss.round === 1 ? 16 : boss.round === 2 ? 12 : 8) * boss.beat;
  const inCycle = (timeMs - boss.start) % cycle;
  const attack = (boss.round === 1 ? 3 : 4) * boss.beat;
  const live = timeMs >= boss.start && timeMs < boss.duration - boss.beat;
  const ambush = boss.rest && timeMs >= boss.rest.start && timeMs < boss.rest.hit + boss.beat;
  const pressure = ambush ? timeMs < boss.rest.hit ? 'warning' : 'attack' : !live ? 'quiet' :
    inCycle >= cycle - attack ? 'attack' : inCycle >= cycle - attack - 2 * boss.beat ? 'warning' : 'quiet';
  const mechanic = ambush ? 'Counter after the rest' : timeMs <= boss.vulnerableUntil && timeMs >= 0 ? 'Armor cracked' :
    boss.chord && timeMs >= boss.chord.at - 2 * boss.beat && timeMs < boss.chord.at + boss.beat ? '◇ Strike the marked chord' :
    boss.tail && timeMs >= boss.tail.endTimeMs - 2 * boss.beat && timeMs < boss.tail.endTimeMs + boss.beat ? 'Release on the hold tail' :
    boss.round === 3 && timeMs >= boss.phraseStart - 2 * boss.beat && timeMs < boss.phraseEnd ? 'Keep combo through the chorus' : '';
  const attackStart=ambush?boss.rest.hit:timeMs-inCycle+cycle-attack;
  const attackEnd=ambush?boss.rest.hit+boss.beat:Math.min(timeMs-inCycle+cycle,boss.duration-boss.beat);
  return { phase, name: winterPhaseTitle[phase], pressure, mechanic, attackStart, attackEnd };
}

function winterBossMessage(boss, text, at) {
  boss.message = text;
  boss.messageUntil = at + 2 * boss.beat;
}

export function advanceWinterBoss(boss, timeMs) {
  if (boss.round !== 3 || boss.damage >= boss.target) return;
  if (!boss.aided && timeMs >= boss.phraseStart - 2 * boss.beat) {
    boss.aided = true;
    if (boss.playerHp > 0) boss.playerHp = Math.min(1, boss.playerHp + .10);
    winterBossMessage(boss, 'Warden grounds the core · +10% HP', timeMs);
  }
  // Wait for the final note's late judgement window to close.
  if (!boss.phraseDone && timeMs >= boss.phraseEnd + 220) {
    boss.phraseDone = true;
    if (boss.phraseBroken) boss.damage = Math.max(0, boss.damage - boss.target * .02);
    else boss.vulnerableUntil = timeMs + 4 * boss.beat;
    winterBossMessage(boss, boss.phraseBroken ? 'The missed phrase restored armor' : 'Chorus held · weak point exposed', timeMs);
  }
}

export function strikeWinterBoss(boss, judgement, timeMs, { sameMissedHold = false, noteId, noteType } = {}) {
  if (boss.damage >= boss.target) return 0;
  const active = winterBossPhase(boss, timeMs).pressure === 'attack';
  const weak = judgement === 'miss' || judgement === 'bad';
  const hp = boss.playerHp;
  const tail = boss.tail?.id === noteId && noteType === 'hold-tail' && !boss.tailDone;
  if (tail) {
    boss.tailDone = true;
    if (!weak) { boss.vulnerableUntil = timeMs + 2 * boss.beat; winterBossMessage(boss, 'Clean release · armor exposed', timeMs); }
  }
  if (!weak && noteType !== 'hold-tail' && boss.chord?.ids.has(noteId)) {
    boss.chordHits.add(noteId);
    if (boss.chordHits.size === boss.chord.ids.size) {
      boss.vulnerableUntil = timeMs + 3 * boss.beat;
      winterBossMessage(boss, 'Chord broke the armor', timeMs);
    }
  }
  if (weak && !sameMissedHold) {
    const miss = judgement === 'miss';
    const penalty = ((miss ? .15 : .085) + .035 * boss.round + (active ? .15 : 0) + (tail ? .06 : 0)) * (winterHpScale[boss.difficulty]||1);
    boss.playerHp = Math.max(boss.training ? .05 : 0, boss.playerHp - penalty);
    boss.hitsTaken++;
    boss.cleanHits = 0;
    if (boss.round === 3 && timeMs >= boss.phraseStart && timeMs < boss.phraseEnd) boss.phraseBroken = true;
    if (noteId && hp > boss.playerHp) boss.trail.push({ at: timeMs, hp: boss.playerHp, lost: hp - boss.playerHp,
      cause: tail ? 'Hold release' : active ? 'Warden attack' : 'Guard broken' });
    if (boss.round === 3) boss.damage = Math.max(0, boss.damage - (active ? 3 : 1));
  } else if (!weak) {
    const armor = timeMs <= boss.vulnerableUntil ? 1.30 : active && boss.round === 1 ? .70 : 1;
    boss.damage = Math.min(boss.target, boss.damage + (winterDamage[judgement] || 0) * armor);
    if (judgement === 'marvelous' || judgement === 'perfect') {
      boss.cleanHits++;
      if (boss.playerHp > 0 && boss.cleanHits % 16 === 0) boss.playerHp = Math.min(1, boss.playerHp + (boss.round === 2 ? .07 : .04));
    } else boss.cleanHits = 0;
  }
  boss.resonance = Math.min(1, Math.max(.08, boss.resonance + (judgement === 'miss' ? -.1 : (winterDamage[judgement] || 0) * .015)));
  return Math.max(0, 1 - boss.damage / boss.target);
}

function winterTransaction(owner, resource, type, key, amount, timestamp, rewardId) {
  return { id: resource + ':' + key, accountId: owner, resource, type, amount, sourceId: key, timestamp, version: WINTER_EVENT.id, ...(rewardId ? { rewardId } : {}) };
}
export function winterPlayProgress(play, account, ledger, prior = []) {
  const previous = winterState(account.seasonal, ledger);
  const stage = findWinterStage(play.eventStageId);
  if (!stage || !play.completed || play.failed || play.autoplay || play.practice || !winterStageUnlocked(stage, previous) ||
      (stage.minimumDifficulty && play.difficulty === 'easy')) return { seasonal: account.seasonal, awards: [], cleared: false };
  const requirement = stage.requirement;
  const cleared = play.accuracy >= requirement.accuracy && play.maxCombo >= (requirement.combo || 0) &&
    play.holdsCompleted >= (requirement.holds || 0) && play.chordHits >= (requirement.chords || 0) &&
    (!stage.bossRound || (play.bossHp === 0 && play.bossPlayerHp > 0 && winterRematchMet(play))) &&
    (!stage.survey || (Number.isSafeInteger(play.surveyWeek) && play.surveyWeek >= 0 && winterSurveyForWeek(play.surveyWeek) === stage));
  if (!cleared) return { seasonal: account.seasonal, awards: [], cleared: false };
  const old = previous.stages[stage.id];
  const stamp = play.completedAt, owner = play.accountId;
  const stages = { ...previous.stages, [stage.id]: {
    cleared: true, campaignRevision: old?.cleared ? old.campaignRevision || 1 : 2, date: old?.date || stamp,
    score: Math.max(old?.score || 0, play.score), accuracy: Math.max(old?.accuracy || 0, play.accuracy),
  } };
  const expedition = { ...previous.expedition };
  if (stage.survey) expedition.surveys = { ...expedition.surveys, [play.surveyWeek]: Math.max(play.score, expedition.surveys?.[play.surveyWeek] || 0) };
  const gauntlet = winterGauntletWin(play, prior);
  if (gauntlet && gauntlet.score > (expedition.gauntletWins?.[play.difficulty]?.score || 0)) {
    expedition.gauntletWins = { ...expedition.gauntletWins, [play.difficulty]: gauntlet };
  }
  const seasonal = { ...(account.seasonal || {}), [WINTER_EVENT.id]: {
    ...account.seasonal?.[WINTER_EVENT.id], eventId: WINTER_EVENT.id, eventName: WINTER_EVENT.name,
    season: 2026, gameVersion: play.gameVersion, stages, expedition,
    ...(stage === WINTER_EVENT.finale ? { completedAt: previous.completedAt || stamp } : {}),
  } };
  const ids = new Set(ledger.map(row => row.id));
  const awards = [];
  function add(row) {
    if (ids.has(row.id)) return;
    ids.add(row.id);
    awards.push(row);
  }
  const key = WINTER_EVENT.id + ':stage:' + stage.id;
  add(winterTransaction(owner, 'winter-xp', 'earn', key, winterStageRewardIsBoss(stage) ? 150 : stage === WINTER_EVENT.finale ? 180 : 75, stamp, stage.id));
  add(winterTransaction(owner, 'aurora-shards', 'earn', key, winterStageRewardIsBoss(stage) ? 38 : 23, stamp, stage.id));
  const masteryKey = WINTER_EVENT.id + ':mastery:' + stage.id + ':' + play.difficulty;
  if (play.accuracy >= 90) {
    const rewardId = stage.id + ':' + play.difficulty;
    add(winterTransaction(owner, 'winter-xp', 'earn', masteryKey, 65, stamp, rewardId));
    add(winterTransaction(owner, 'aurora-shards', 'earn', masteryKey, WINTER_MASTERY_SHARDS, stamp, rewardId));
  }
  const xp = previous.xp + awards.filter(item => item.resource === 'winter-xp').reduce((sum, item) => sum + item.amount, 0);
  for (const item of WINTER_JOURNEY) {
    if (item.threshold <= xp) add(winterTransaction(owner, 'unlock', 'unlock', WINTER_EVENT.id + ':journey:' + item.id, 1, stamp, item.id));
  }
  if (stage === WINTER_EVENT.finale) add(winterTransaction(owner, 'unlock', 'unlock', WINTER_EVENT.id + ':finale', 1, stamp, 'aurora-guardian'));
  return { seasonal, awards, cleared: true };
}

export function craftWinterCosmetic(account, cosmeticId, time = Date.now()) {
  const item = WINTER_FORGE.find(entry => entry.id === cosmeticId), ledger = account.ledger || [];
  const progress = winterState(account.seasonal, ledger);
  if (!item || !progress.core[1]) throw Error('Restore the Clockwork Workshop to open the Gift Forge.');
  if (progress.unlocked.has(item.id)) throw Error('This cosmetic is already in the collection.');
  if (progress.shards < item.price) throw Error('You need more Aurora Shards to craft this item.');
  const key = WINTER_EVENT.id + ':craft:' + item.id;
  return [
    ...ledger,
    winterTransaction(account.id, 'aurora-shards', 'spend', key, -item.price, time, item.id),
    winterTransaction(account.id, 'unlock', 'unlock', key, 1, time, item.id),
  ];
}

export function discoverWinterSnowflake(account, id, time = Date.now()) {
  if (!WINTER_SNOWFLAKES.includes(id)) throw Error('This snowflake does not belong to the expedition.');
  const ledger = account.ledger || [], key = WINTER_EVENT.id + ':snowflake:' + id;
  if (ledger.some(item => item.sourceId === key)) return ledger;
  const updated = [...ledger, winterTransaction(account.id, 'winter-xp', 'earn', key, 55, time, 'snowflake-' + id)];
  const discoveries = updated.filter(item => item.sourceId.startsWith(WINTER_EVENT.id + ':snowflake:')).length;
  const { xp } = winterState(account.seasonal, updated);
  for (const item of WINTER_JOURNEY) {
    const id = WINTER_EVENT.id + ':journey:' + item.id;
    if (item.threshold <= xp && !updated.some(row => row.sourceId === id)) {
      updated.push(winterTransaction(account.id, 'unlock', 'unlock', id, 1, time, item.id));
    }
  }
  if (discoveries === WINTER_SNOWFLAKES.length) updated.push(winterTransaction(account.id, 'unlock', 'unlock', WINTER_EVENT.id + ':snowflake-complete', 1, time, 'hidden-snowflake'));
  return updated;
}
