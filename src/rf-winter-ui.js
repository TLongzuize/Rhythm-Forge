import { WINTER_COSMETICS, WINTER_EVENT, WINTER_FORGE, WINTER_JOURNEY, WINTER_MASTERY_SHARDS, WINTER_TRACKS, winterAsset, winterStageUnlocked } from './rf-winter.js';
import { WINTER_BOSS_IDS, WINTER_CLUES, WINTER_MUSIC_GUIDE, WINTER_RESCUES, WINTER_SHORTCUTS, findWinterStage, winterBossJournal, winterEncoreStages, winterSurveyForWeek } from './rf-winter.js';
import { WINTER_FEATURED_VOCALS, winterTrackAvailable } from './rf-winter.js';

const winterTabs = [
  ['expedition', 'Expedition'], ['journey', 'Winter Journey'], ['gift', 'Gift Forge'],
  ['collection', 'Collection'], ['music', 'Music'], ['passport', 'Passport'], ['journal', 'Journal'], ['encore', 'Encore'],
];

export function winterSpotlight(progress, escape, liteNotice = '') {
  const found = progress.core.filter(Boolean).length;
  const next = progress.complete ? 'The concert is complete. Revisit the expedition.' : found === 4 ? 'Play the final concert.' : WINTER_EVENT.chapters[found].name;
  return `<section class="winter-spotlight" style="--winter-art:${liteNotice?'none':"url('"+winterAsset('expedition.jpg')+"')"}">
    <button class="winter-banner-close" data-action="winter-hide-banner" aria-label="Hide Winter Forge banner">×</button>
    <p class="winter-period">WINTER FORGE 2026</p>
    <h2>${liteNotice?'Lite Edition':'The Lost Aurora'}</h2><p>${liteNotice?escape(liteNotice):escape(next)+' · '+found+'/4 fragments'}</p>
    <button class="btn btn-primary" data-action="navigate" data-screen="winter">${liteNotice?'Winter Forge editions':'Continue expedition'}</button>
  </section>`;
}

export function winterFestoon(count = 15) {
  const bulbs = Array.from({length: count}, (_, index) => {
    const position = (index + 1) / (count + 1);
    // Sample the same quadratic curve drawn by the cable underneath.
    const height = (4 + 112 * position * (1 - position)) / 40;
    const color = ['#ffdb89','#ff8b93','#80dfba','#a8dfff'][index%4];
    return `<span class="winter-socket" style="--left:${position*100}%;--fall:${height*100}%;--bulb:${color};--delay:${index*-.34}s"><i></i></span>`;
  }).join('');
  return `<div class="winter-festoon" aria-hidden="true"><svg viewBox="0 0 1000 40" preserveAspectRatio="none" focusable="false"><path d="M0 4 Q500 60 1000 4" vector-effect="non-scaling-stroke"/></svg>${bulbs}</div>`;
}

const wreathBranches=Array.from({length:24},(_,i)=>{
  const needles=Array.from({length:7},(_,j)=>{
    const x=-13+j*4;
    return `M${x} ${j*.85}l-7 ${-9+j*.43}m7 ${9-j*.43}l-8 ${8-j*.32}`;
  }).join('');
  const fill=['#79aa83','#598d71','#416f59','#afd1a1'][i%4];
  return `<g transform="rotate(${15*i} 100 100) translate(100 11) rotate(${i%2?14:-13})">
    <path d="M-18 0Q0 -5 16 7 ${needles}" stroke="${fill}" stroke-width="1.55" stroke-linecap="round" fill="none"/>
    ${i%4===0?`<circle cx="7" cy="4" r="2.3" fill="#ee6673"/><circle cx="11" cy="5" r="2.2" fill="#b93552"/>`:''}
    ${i%3===0?`<circle cx="-8" cy="-5" r="1.75" fill="#ffda9c" class="winter-wreath-light" style="--delay:${i*-.18}s"/>`:''}</g>`;
}).join('');
export function winterWreath() {
  return `<span class="winter-wreath" aria-hidden="true"><svg viewBox="0 0 200 200" focusable="false">${wreathBranches}</svg><i class="winter-wreath-bow"></i></span>`;
}

export const winterAtmosphere = `<div class="winter-atmosphere" aria-hidden="true"><i class="winter-aurora"></i><i class="winter-ice-corners"></i></div>`;

export function winterHomeOrnaments() {
  return `<div class="winter-marquee" aria-hidden="true">${winterFestoon(19)}
    <i class="winter-holly winter-holly-left"></i><i class="winter-holly winter-holly-right"></i>
    <i class="winter-star winter-star-left">✧</i><i class="winter-star winter-star-right">✦</i>
    <span class="winter-bauble winter-bauble-red">❄</span><span class="winter-bauble winter-bauble-gold">✦</span>
    <span class="winter-bauble winter-bauble-green">❄</span><span class="winter-bauble winter-bauble-ice">✦</span></div>
    <div class="winter-horizon" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>`;
}

export const winterIntroOrbit = `<div class="rf-intro-orbit" aria-hidden="true"><i></i><i></i><i></i><i></i>${
  Array.from({length: 12}, (_, index) => `<b style="--turn:${index*30}deg;--delay:${index*28}ms"></b>`).join('')
}</div>`;

export function winterCreditsMarkup() {
  return `<footer class="winter-credits">
    <p class="winter-period">COMING SOON</p>
    <h3>Thanks for playing Rhythm Forge v0.4.0!</h3>
    <p>More updates are on the way.</p>
  </footer>`;
}

export function winterIntroMarkup() {
  return `<section class="winter-intro-card" style="--winter-art:url('${winterAsset('expedition.jpg')}')">
    <p class="winter-period" data-event-logo="winter-forge-2026">WINTER FORGE 2026</p><h1>The Lost Aurora</h1>
    <p>An ice storm shattered the Aurora Core into four fragments. The village went dark and the workshop fell silent. Follow the fragments to the summit and bring the music home.</p>
    <div class="winter-actions"><button class="btn btn-primary" data-action="enter-winter">Enter expedition</button>
    <button class="btn btn-secondary" data-action="dismiss-winter">Skip introduction</button></div>
  </section>`;
}

export function winterDialogueMarkup({ title, dialogue, stage }, escape) {
  return `<section class="winter-intro-card winter-dialogue" style="--winter-art:url('${winterAsset(stage ? 'stage-'+stage.track+'.jpg' : 'expedition.jpg')}')">
    <h2>${escape(title)}</h2><dl>${dialogue.map(([speaker, line]) => `<dt>${escape(speaker)}</dt><dd>${escape(line)}</dd>`).join('')}</dl>
    <div class="winter-actions">${stage ? `<button class="btn btn-primary" data-action="winter-start-stage" data-id="${stage.id}">${stage.bossRound ? 'Begin round' : 'Play song'}</button>` : ''}
      <button class="btn btn-secondary" data-action="close-winter-dialogue">${stage ? 'Back to map' : 'Back to chapter'}</button></div></section>`;
}

function winterCoreMarkup(progress) {
  return `<div class="winter-core" aria-label="${progress.core.filter(Boolean).length} of 4 core fragments">
    ${progress.core.map((restored, index) => `<i class="${restored ? 'restored' : ''}" title="${WINTER_EVENT.chapters[index].name}"></i>`).join('')}
  </div>`;
}

function winterStageCard(stage, progress, difficulty, escape) {
  const unlocked = winterStageUnlocked(stage, progress), played = progress.stages[stage.id];
  const enough = !stage.minimumDifficulty || difficulty !== 'easy';
  const track = WINTER_TRACKS.find(item => item.id === stage.track);
  const sponsors = { 'village-wassail': 'Mira', bellows: 'Tavi', 'shrine-bells': 'Frost Warden' };
  const label = stage.bossRound ? `Round ${stage.bossRound} of 3` : stage.optional ? `${sponsors[stage.id]}’s side challenge` : stage.branch ? 'Route choice' : '';
  const genre = WINTER_MUSIC_GUIDE[track.id]?.genre;
  return `<article class="winter-stage ${stage.bossRound ? 'winter-boss-stage' : ''} ${played ? 'winter-stage-cleared' : ''}" ${!stage.secret||unlocked?`style="--winter-stage-art:url('${winterAsset('stage-'+track.id+'.jpg')}')"`:''}>
    <div>${label ? `<p class="winter-stage-kind">${label}</p>` : ''}<h3>${escape(stage.title)}</h3>
      ${stage.secret&&!unlocked?'':`<p class="winter-stage-track">${escape(track.title)}${genre ? ' · ' + escape(genre) : track.vocal ? ' · Vocals' : ''}</p>`}
      <p>${escape(stage.description || ('Reach '+stage.requirement.accuracy+'% accuracy'+(stage.requirement.combo?' and '+stage.requirement.combo+' combo':'')+'.'))}</p>
      ${(!stage.secret||unlocked)&&WINTER_MUSIC_GUIDE[track.id]?.motif ? `<p>Listen for ${escape(WINTER_MUSIC_GUIDE[track.id].motif.toLowerCase())}.</p>` : ''}
      ${played ? `<p class="winter-best">Best score ${played.score.toLocaleString()} · ${played.accuracy.toFixed(1)}%</p>` : ''}</div>
    <div class="winter-stage-actions">${!stage.secret||unlocked?`<button class="btn btn-secondary" data-action="winter-preview" data-id="${track.id}">Preview</button>`:''}
    <button class="btn ${unlocked && enough ? 'btn-primary' : 'btn-secondary'}" data-action="winter-play" data-id="${stage.id}" ${unlocked && enough ? '' : 'disabled'}>
      ${!unlocked ? 'Locked' : !enough ? 'Normal or higher' : played ? 'Play again' : 'Play'}</button>
    ${stage.bossRound && progress.complete ? `<button class="btn btn-secondary" data-action="winter-rematch" data-id="${stage.id}">90% HP rematch</button>
      <button class="btn btn-secondary" data-action="winter-rematch" data-id="${stage.id}" data-goal="combo">Full combo rematch</button>` : ''}</div>
  </article>`;
}

function winterExpedition(progress, chapterId, difficulty, escape) {
  const chapter = WINTER_EVENT.chapters.find(item => item.id === chapterId) || WINTER_EVENT.chapters[0];
  const index = WINTER_EVENT.chapters.indexOf(chapter);
  const chapterUnlocked = index === 0 || progress.core[index - 1];
  const cleared = chapter.stages.filter(stage => progress.stages[stage.id]?.cleared).length;
  const rescue = progress.expedition?.rescue?.id;
  const shortcut = WINTER_SHORTCUTS[chapter.id];
  const shortcutUnlocked = (progress.stages[shortcut.after]?.accuracy || 0) >= shortcut.accuracy;
  return `<section class="winter-expedition">
    <div class="winter-map" style="--winter-art:url('${winterAsset('expedition.jpg')}')">
      ${WINTER_EVENT.chapters.flatMap(item => item.stages.filter(stage => progress.stages[stage.id]?.cleared).map((stage, step) =>
        `<i class="winter-waylight" style="--left:${item.position[0] - 6 + 2 * step}%;--top:${item.position[1] + 8 + (step % 2) * 3}%" title="${escape(stage.title)} lit"></i>`)).join('')}
      ${WINTER_EVENT.chapters.map((item, i) => `<button class="winter-marker ${progress.core[i] ? 'restored' : ''} ${chapter === item ? 'selected' : ''}"
        data-action="winter-chapter" data-id="${item.id}" style="--left:${item.position[0]}%;--top:${item.position[1]}%"
        aria-label="${item.name}" aria-pressed="${chapter === item}"><b>${i + 1}</b><span>${item.name}</span></button>`).join('')}
      ${progress.mapSeen ? '<button class="winter-flake flake-map" data-action="winter-secret" data-id="map" aria-label="Inspect a glint on the map">✧</button>' : ''}
    </div>
    <section class="winter-chapter" style="--chapter:${chapter.tint === 'gold' ? '#ffd592' : chapter.tint === 'ice' ? '#8ce8ff' : '#b69eff'}">
      <div class="winter-chapter-header"><div><h2>${chapter.name}</h2>
      <p>${progress.core[index] ? chapter.restored : chapter.story}</p>
      <p class="winter-stage-track">${cleared} / ${chapter.stages.length} cleared</p>
      ${chapterUnlocked ? '<button class="btn btn-secondary" data-action="winter-chapter-story">Read chapter dialogue</button>' : ''}</div>
      <label>Chart difficulty <select data-winter-setting="difficulty">
        ${['easy','normal','hard','expert'].map(item => `<option value="${item}" ${item === difficulty ? 'selected' : ''}>${item[0].toUpperCase() + item.slice(1)}</option>`).join('')}</select></label></div>
      ${index === 3 && chapterUnlocked ? `<aside class="winter-boss-brief"><strong>Frost Warden · Three songs</strong>
        <p>Misses and Bad hits cost HP. Attacks deal extra damage. The round ends if your HP reaches zero.
        The expedition restores full HP each round. Gauntlet carries your HP forward with 12 percentage points of recovery.</p>
        <p>Frost Lock shifts the receptor shells. Whiteout bends note travel and fades distant notes. Aurora Overdrive adds dashed decoys on Normal and above. Use the fixed marks and aim for solid notes. Whiteout swaps lanes from Normal onward, and Overdrive rotates them on Hard and Expert. The warning shows before the next pattern changes.</p></aside>` : ''}
      ${chapterUnlocked ? `<p class="winter-status">Shortcut ${shortcutUnlocked ? 'open' : 'opens at ' + shortcut.accuracy + '% accuracy in ' + escape(findWinterStage(shortcut.after).title)}.</p>` : ''}
      ${chapter.id === 'village' && progress.stages['lantern-trail']?.cleared ? `<aside class="winter-boss-brief"><strong>Who do you help first?</strong>
        ${rescue ? `<p>${escape(WINTER_RESCUES[rescue])}</p>` : Object.entries(WINTER_RESCUES).map(([id, label]) => `<button class="btn btn-secondary" data-action="winter-rescue" data-id="${id}">${label}</button>`).join(' ')}</aside>` : ''}
      ${Object.entries(WINTER_CLUES).filter(([, prop]) => prop.chapter === chapter.id && progress.stages[prop.after]?.cleared).map(([id, prop]) =>
        `<button class="btn btn-secondary" data-action="winter-clue" data-id="${id}">${escape(prop.item)}</button>`).join('')}
      ${index === 3 && chapterUnlocked ? `<div class="winter-actions">${WINTER_BOSS_IDS.map((id, index) => `<button class="btn btn-secondary" data-action="winter-rehearse" data-id="${id}">Rehearse round ${index + 1}</button>`).join('')}
        <button class="btn btn-primary" data-action="winter-gauntlet" ${progress.stages['warden-overdrive']?.cleared ? '' : 'disabled'}>Start Gauntlet</button></div>` : ''}
      ${chapter.stages.map(stage => winterStageCard(stage, progress, difficulty, escape)).join('')}
      ${progress.core[index] && index < 3 ? `<button class="winter-flake" data-action="winter-secret" data-id="${['lantern','gear','crystal'][index]}" aria-label="Examine a snowflake in this chapter">✦</button>` : ''}
      ${index === 3 ? winterStageCard(WINTER_EVENT.finale, progress, difficulty, escape) : ''}
      ${progress.complete && index === 3 ? `<div class="winter-ending"><h3>The aurora is restored</h3><p>The lights shine over the village. The guardians will remember the night the music returned.</p>
          <button class="btn btn-primary" data-action="winter-postcard">Save Winter Postcard</button><button class="winter-flake" data-action="winter-secret" data-id="concert" aria-label="Inspect the last crystal">✦</button></div>` : ''}
      ${index === WINTER_EVENT.chapters.length-1 ? winterCreditsMarkup() : ''}
    </section>
  </section>`;
}

function winterRewardCard(item, progress, equipped, kind, escape) {
  const owned = progress.unlocked.has(item.id);
  const active = equipped?.[item.slot] === item.id;
  const craft = kind === 'forge' && !owned;
  return `<article class="winter-reward" style="--reward:${item.color}">
    <span class="winter-reward-shape" aria-hidden="true">${item.style === '❄' ? '❄' : '◇'}</span>
    <div><h3>${escape(item.name)}</h3><p>${kind === 'journey' ? 'Level ' + item.level + ' · ' + item.threshold.toLocaleString() + ' XP' : craft ? item.price + ' Aurora Shards' : escape(item.slot.replace(/([A-Z])/g, ' $1'))}</p></div>
    ${craft ? `<button class="btn btn-secondary" data-action="winter-craft" data-id="${item.id}" ${progress.core[1] && progress.shards >= item.price ? '' : 'disabled'}>Craft</button>`
      : owned ? `<button class="btn btn-secondary" data-action="winter-equip" data-id="${item.id}" ${active ? 'disabled' : ''}>${active ? 'Equipped' : 'Equip'}</button>`
      : '<span class="winter-reward-lock">Locked</span>'}
  </article>`;
}

export function winterMarkup({ progress, panel, chapter, difficulty, equipped, music, status, plays = [], surveyWeek = 0, currentWeek = 0, effects = {} }, escape) {
  const owned = WINTER_COSMETICS.filter(item => progress.unlocked.has(item.id));
  let content = '';
  if (panel === 'journal') {
    const chapters = WINTER_EVENT.chapters.filter((_, index) => index === 0 || progress.core[index - 1]);
    const stages = [...chapters.flatMap(chapter => chapter.stages), WINTER_EVENT.finale, ...winterEncoreStages]
      .filter(item => (item.dialogue || item.secret) && winterStageUnlocked(item, progress));
    const scenes = [...chapters, ...stages];
    content = `<section class="winter-panel"><h2>Expedition Journal</h2><div class="winter-actions">${scenes.map(scene =>
      `<button class="btn btn-secondary" data-action="winter-journal-scene" data-id="${scene.id}">${escape(scene.title || scene.name)}</button>`).join('')}</div>
      ${['village-wassail','bellows','shrine-bells'].filter(id=>progress.stages[id]?.cleared).map(id=>`<button class="btn btn-secondary" data-action="winter-side-scene" data-id="${id}">After ${escape(findWinterStage(id).title)}</button>`).join('')}
      <h2>Frost Ledger</h2>${winterBossJournal(plays).map(entry=>`<section><h3>${escape(findWinterStage(entry.id).title)}</h3><p>${entry.attempts} attempts · ${entry.failures} setbacks</p>
        ${entry.byDifficulty.filter(row=>row.bestHp>0).map(row=>`<p>${row.difficulty} · Survival ${Math.ceil(row.bestHp*100)}% HP · Accuracy ${row.accuracy.toFixed(1)}%
          ${row.bestHp>=.9?' · 90% HP milestone':''}${row.accuracy>=95?' · 95% accuracy milestone':''}${row.noMiss?' · No miss milestone':''}</p>`).join('')}
        ${entry.failures?`<button class="btn btn-secondary" data-action="winter-failure-hint" data-id="${entry.id}">Read Warden’s advice</button>`:''}</section>`).join('')}
      <h3>Gauntlet bests</h3>${Object.entries(progress.expedition?.gauntletWins || {}).sort((a,b)=>b[1].score-a[1].score).map(([tier, win])=>`<p>${tier} · ${win.score.toLocaleString()} points · ${Math.ceil(win.hp*100)}% HP</p>`).join('') || '<p>Finish all three rounds with shared HP.</p>'}
      <h3>Boss effects</h3><label><input type="checkbox" data-winter-setting="warnings" ${effects.warnings!==false?'checked':''}> Warning text and markers</label>
      <label><input type="checkbox" data-winter-setting="edge" ${effects.edge!==false?'checked':''}> Storm edges</label>
      <label><input type="checkbox" data-winter-setting="interference" ${effects.interference!==false?'checked':''}> Frost interference on notes and receptors</label>
      <p>Higher difficulties increase drift, speed changes and visual interference. This setting controls visuals. Attack damage follows the chart difficulty.</p>
      <label><input type="checkbox" data-winter-setting="cue" ${effects.cue!==false?'checked':''}> Warning sound</label>
      <label><input type="checkbox" data-winter-setting="cinematic" ${effects.cinematic!==false?'checked':''}> Round transitions</label>
      <label>Intensity <input type="range" min="0" max="1" step=".1" data-winter-setting="strength" value="${effects.strength??.75}"></label></section>`;
  }
  if (panel === 'encore') {
    const survey = winterSurveyForWeek(surveyWeek);
    content = `<section class="winter-panel"><h2>Encore and snow surveys</h2>${winterEncoreStages.map(stage=>winterStageCard(stage,progress,difficulty,escape)).join('')}
      <h3>Snow surveys</h3><label>Archived week <input type="number" min="1" max="${currentWeek+1}" value="${surveyWeek+1}" data-winter-setting="survey-week"></label>
      <p>Week ${surveyWeek + 1} · ${surveyWeek === currentWeek ? 'Current survey' : 'Archive'} · ${progress.expedition?.surveys?.[surveyWeek]?.toLocaleString() || 'No score'}</p>
      ${winterStageCard(survey,progress,difficulty,escape)}</section>`;
  }
  if (panel === 'expedition') content = winterExpedition(progress, chapter, difficulty, escape);
  if (panel === 'journey') content = `<section class="winter-panel"><h2>Winter Journey</h2><p>Level ${progress.level} of 30 · ${progress.xp.toLocaleString()} Winter XP</p>
    <div class="winter-reward-grid">${WINTER_JOURNEY.map(item => winterRewardCard(item, progress, equipped, 'journey', escape)).join('')}</div></section>`;
  if (panel === 'gift') content = `<section class="winter-panel"><h2>Gift Forge</h2><p>${progress.core[1] ? progress.shards.toLocaleString() + ' Aurora Shards available' : 'Restore the Clockwork Workshop to start crafting.'}</p>
    ${progress.core[1] ? `<p>Earn ${WINTER_MASTERY_SHARDS} extra shards the first time you clear each stage and difficulty with at least 90% accuracy.</p>` : ''}
    <div class="winter-reward-grid">${WINTER_FORGE.map(item => winterRewardCard(item, progress, equipped, 'forge', escape)).join('')}</div>
    ${progress.core[1] ? '<button class="winter-flake" data-action="winter-secret" data-id="gift" aria-label="Inspect a glimmer near the forge">✦</button>' : ''}</section>`;
  if (panel === 'collection') content = `<section class="winter-panel"><h2>Seasonal collection</h2>
    ${owned.length ? `<div class="winter-reward-grid">${owned.map(item => winterRewardCard(item, progress, equipped, 'collection', escape)).join('')}</div>` : '<p>Complete an expedition stage to begin collecting winter cosmetics.</p>'}</section>`;
  if (panel === 'passport') content = `<section class="winter-panel"><h2>Seasonal Passport</h2><p>${progress.complete ? 'Expedition complete' : 'Expedition in progress'} · Winter 2026</p>
    ${winterCoreMarkup(progress)}${progress.completedAt ? `<p>Completed ${escape(new Date(progress.completedAt).toLocaleDateString())} · Rhythm Forge ${escape(progress.gameVersion)}</p>` : ''}
    <p>${owned.length} cosmetics earned</p>
    <h3>First Voice clues</h3>${Object.entries(WINTER_CLUES).map(([id, prop])=>`<p>${escape(progress.expedition?.clues?.[id] ? prop.text : 'Search the props in ' + WINTER_EVENT.chapters.find(ch=>ch.id===prop.chapter).name + ' after a clear.')}</p>`).join('')}
    ${progress.complete ? '<button class="btn btn-primary" data-action="winter-postcard">Save Winter Postcard</button>' : ''}
    <button class="btn btn-secondary" data-action="public-profile-card">Save public profile card</button></section>`;
  if (panel === 'music') content = `<section class="winter-panel"><h2>Winter music player</h2>
    <label>Recording <select data-winter-setting="track">${[
      ['Featured vocals', WINTER_FEATURED_VOCALS.map(id => WINTER_TRACKS.find(track => track.id === id))],
      ['Winter soundtrack', WINTER_TRACKS.filter(track => !WINTER_FEATURED_VOCALS.includes(track.id))],
    ].map(([label, tracks]) => `<optgroup label="${label}">${tracks.filter(track => winterTrackAvailable(track, progress)).map(track => {
      const index = WINTER_TRACKS.indexOf(track);
      return `<option value="${index}" ${index === music.index ? 'selected' : ''}>${escape(track.title)} · ${escape(WINTER_MUSIC_GUIDE[track.id]?.genre || track.role)}</option>`;
    }).join('')}</optgroup>`).join('')}</select></label>
    <div class="winter-actions"><button class="btn btn-secondary" data-action="winter-track" data-step="-1">Previous</button>
      <button class="btn btn-primary" data-action="toggle-winter-music">${music.enabled ? 'Stop music' : 'Play music'}</button>
      <button class="btn btn-secondary" data-action="winter-track" data-step="1">Next</button></div>
    <label>Volume <input type="range" data-winter-setting="volume" min="0" max="1" step=".05" value="${music.volume}"></label>
    <label><input type="checkbox" data-winter-setting="mute" ${music.muted ? 'checked' : ''}> Mute</label>
    <label><input type="checkbox" data-winter-setting="lyrics" ${music.lyrics ? 'checked' : ''}> Show available lyrics during play</label>
    <output class="winter-lyrics" id="winter-music-lyrics">${WINTER_MUSIC_GUIDE[WINTER_TRACKS[music.index]?.id]?.lyrics ? 'First-verse lyrics appear with playback.' : 'Timed lyrics are unavailable for this recording.'}</output>
    <p>Instrumentals and vocal recordings. ${escape(WINTER_TRACKS[music.index]?.artist || 'Kevin MacLeod')} performs the selected track.</p></section>`;
  return `<div class="winter-page">
    <header class="winter-hero" style="--winter-art:url('${winterAsset('expedition.jpg')}')">${winterFestoon()}
      <div><p class="winter-period" data-event-logo="winter-forge-2026">WINTER FORGE 2026</p><h1>The Lost Aurora</h1>${winterCoreMarkup(progress)}
      <p class="winter-hero-detail">Four chapters · A three-song Frost Warden battle</p>
      <div class="winter-actions"><button class="btn btn-secondary" data-action="winter-intro">Watch introduction</button>
        <button class="btn btn-secondary" data-action="winter-theme">Switch Classic / Winter theme</button></div></div>
    </header>
    <nav class="winter-tabs" aria-label="Winter Forge">${winterTabs.map(([id, name]) =>
      `<button data-action="winter-panel" data-id="${id}" aria-pressed="${id === panel}">${name}</button>`).join('')}</nav>
    <p class="winter-status" role="status">${escape(status)}</p>${content}
  </div>`;
}
