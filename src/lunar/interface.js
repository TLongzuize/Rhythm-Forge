import { LUNAR_ACHIEVEMENTS, lunarAchievements, lunarChapterProgress, lunarStageUnlocked } from './event.js';
import { LUNAR_CHAPTERS, LUNAR_DIFFICULTIES, LUNAR_SEALS, LUNAR_COSMETICS, LUNAR_STAGES, LUNAR_STORY, LUNAR_SPEAKERS } from './story.js';
import { LUNAR_CREDITS } from './credits.js';
import { LUNAR_PORTRAITS } from './portraits.js';

export function lunarPackInvitation() {
  return '<button type="button" class="btn btn-secondary" data-action="navigate" data-screen="lunar">Lunar Forge 2027</button>';
}

export function lunarWordmark() {
  return '<span class="lf-wordmark" data-event-logo="lunar-forge-2027"><span aria-hidden="true">✦</span> Lunar Forge 2027</span>';
}

export function seasonalHubMarkup(events, escape) {
  const rows = events.map(event => `<article class="rf-event-card" data-event-id="${escape(event.id)}">
    <div class="rf-event-cover">${event.cover}<div class="rf-event-cover-logo">${event.logo}</div></div>
    <div class="rf-event-info">
      <p class="rf-event-status">${escape(event.status)}</p><h2>${escape(event.title)}</h2>
      <p>${escape(event.description)}</p>
      <div class="rf-event-progress"><progress aria-label="${escape(event.title)} campaign progress" value="${event.completed}" max="${event.total}"></progress>
      <span>${event.completed} / ${event.total} stages</span></div>
      <p>${escape(event.content)}</p>
      <button type="button" class="btn btn-primary" data-action="navigate" data-screen="${escape(event.route)}">
        ${escape(event.action)}
      </button>
    </div>
  </article>`).join('');
  return `<section class="rf-events subpage"><div class="page-heading"><h1>Event Hub</h1></div><div class="rf-event-grid">${rows}</div></section>`;
}

export function lunarHubMarkup({passport,available,installed,tab,difficulty,chapter:selection}, escape) {
  const stages = passport.stages ?? {};
  const achievements = lunarAchievements(passport);
  const chapters = lunarChapterProgress(passport);
  const complete = chapters.reduce((sum, chapter) => sum + chapter.cleared, 0);
  const expeditionCleared = complete === LUNAR_STAGES.length;
  const chapter = chapters.find(item => item.id === selection) ??
    chapters.find(item => item.cleared < item.stages.length) ?? chapters.at(-1);
  const seals = LUNAR_SEALS.filter(([id]) => passport.seals?.[id]).length;
  const art = (path, primary = false) => available ?
    `<img alt="" data-lunar-art="${escape(path)}" loading="${primary?'eager':'lazy'}" decoding="async">` : '';
  const tabs = [
    ['expedition','Expedition'],['seals','Lantern Seals'],['rewards','Achievements and rewards'],['credits','Credits'],
    ...(expeditionCleared ? [['finale','Epilogue']] : []),
  ];

  const chapterNavigation = chapters.map((item,index) =>
    `<button type="button" data-action="lunar-chapter" data-id="${item.id}" aria-pressed="${chapter.id===item.id}" class="lf-chapter-nav">
      ${art('artwork/'+item.stages[0][0]+'.jpg')}
      <span>Chapter ${index+1} · ${available&&item.open ? (item.cleared===item.stages.length?'Complete':item.cleared+' / '+item.stages.length) : 'Locked'}</span>
      <strong>${escape(item.name)}</strong></button>`).join('');

  const rows = chapter.stages.map(([id,title,boss], index) => {
    const canPlay = available && lunarStageUnlocked(passport,id);
    const cleared = Object.keys(stages[id] ?? {}).length > 0;
    const evidence = stages[id]?.[difficulty];
    const credits = LUNAR_CREDITS.find(row => row.id === id);
    const [speaker, line] = LUNAR_STORY[id][0];
    return `<li class="lf-stage" data-stage-id="${id}">
      <div class="lf-stage-art">${art('artwork/'+id+'.jpg')}</div>
      <div class="lf-stage-copy">
        <strong>${index+1}. ${escape(title)}</strong>
        ${boss?'<span class="lf-boss-tag">Boss encounter</span>':''}
        <p>${escape(LUNAR_SPEAKERS[speaker])} · ${escape(line)}</p>
        <small>${credits?escape(credits.recording+' · '+credits.artist):''}</small>
        <small>${evidence?escape(evidence.grade+' · '+evidence.accuracy.toFixed(2)+'%') : cleared?'Cleared on another difficulty':canPlay?'Ready':'Clear the preceding stage'}</small>
      </div>
      <div class="lf-actions"><button class="btn btn-primary" data-action="lunar-scene" data-id="${id}" ${canPlay?'':'disabled'}>${cleared?'Replay stage':'Open stage'}</button>
      ${available&&cleared&&LUNAR_STORY['after-'+id]?`<button class="btn btn-secondary" data-action="lunar-read" data-id="after-${id}">Replay scene</button>`:''}</div>
    </li>`;
  }).join('');

  const sections = {
    expedition: `<nav class="lf-chapters" aria-label="Lunar Forge chapters">${chapterNavigation}</nav>
      <section class="lf-chapter" aria-labelledby="lf-selected-chapter">
        <header class="lf-chapter-cover">${art('artwork/'+chapter.stages[0][0]+'.jpg')}
          <div><h2 id="lf-selected-chapter">${escape(chapter.name)}</h2><p>${escape(chapter.vietnamese)}</p></div>
        </header>
        <div class="lf-chapter-intro"><p>${escape(chapter.description)}</p>
          <p>${chapter.cleared===chapter.stages.length?'Chapter complete':chapter.cleared+' of '+chapter.stages.length+' stages cleared'}</p></div>
        <div class="lf-control"><label>Difficulty <select data-lunar-difficulty>${LUNAR_DIFFICULTIES.map(value=>
          `<option value="${value}" ${value===difficulty?'selected':''}>${value[0].toUpperCase()+value.slice(1)}</option>`).join('')}</select></label>
          <p>Clear a stage with at least 75% accuracy. Boss stages also require zero boss HP.</p></div>
        <ol class="lf-stages">${rows}</ol>
      </section>`,
    finale: expeditionCleared ? `<section class="lf-finale">${art('artwork/the-first-dawn.jpg',true)}
      <div><h2>Expedition complete</h2><p>All four chapters restored. The First Bell has sounded.</p>
      <div class="lf-actions"><button class="btn btn-primary" data-action="lunar-read" data-id="after-the-first-dawn">Watch epilogue</button>
      <button class="btn btn-secondary" data-action="lunar-tab" data-id="rewards">View rewards</button></div></div></section>` : '',
    seals: `<div class="lf-list">${LUNAR_SEALS.map(([id,label,clue,stage])=>{
      const found = !!passport.seals?.[id], unlocked = !!stages[stage];
      return `<details class="lf-seal"><summary>${found?escape(label):'Unlit lantern'} · ${found?'Discovered':unlocked?'Clue available':'Chapter progress needed'}</summary>
      <p>${unlocked?escape(clue):'Clear more of the expedition to find this lantern.'}</p>
      ${unlocked&&!found?`<button class="btn btn-secondary" data-action="lunar-seal" data-id="${id}" ${available?'':'disabled'}>Inspect the lantern</button>`:''}</details>`;
    }).join('')}</div>`,
    rewards: `<div class="lf-achievements">${LUNAR_ACHIEVEMENTS.map(([id,name,description])=>
      `<article><strong>${escape(name)}</strong><span>${achievements.has(id)?'Unlocked':'Locked'}</span><p>${escape(description)}</p></article>`).join('')}</div>
      <h2>Cosmetic rewards</h2><div class="lf-list">${LUNAR_COSMETICS.map(([id,name,kind,unlock])=>
      `<div class="lf-stage"><div><strong>${escape(name)}</strong><small>${escape(kind)} · ${escape(LUNAR_ACHIEVEMENTS.find(row=>row[0]===unlock)?.[1] ?? '')}</small></div>
      <button class="btn btn-secondary" data-action="lunar-equip" data-id="${id}" ${available&&achievements.has(unlock)?'':'disabled'}>${passport.equipped?.[kind]===id?'Unequip':'Equip'}</button></div>`).join('')}</div>`,
    credits: `<p>Original recordings are used under <a href="https://creativecommons.org/licenses/by/4.0/" rel="noopener noreferrer" target="_blank">CC BY 4.0</a>. The stage labels belong to the expansion.</p>
      <ul class="lf-credits">${LUNAR_CREDITS.map(row=>`<li><strong>${escape(row.title)}</strong><br>“${escape(row.recording)}” by ${escape(row.artist)} · <a href="${escape(row.source)}" rel="noopener noreferrer" target="_blank">Artist source</a></li>`).join('')}</ul>`,
  };
  return `<section class="lf-page">
    <header class="lf-hero">${art('artwork/event-key-art.jpg',true)}<div>${lunarWordmark()}<h1>The First Dawn</h1><p>A new year must be forged.</p></div></header>
    ${available?'':`<div class="lf-notice" role="status"><p>${installed?'Enable the official Lunar Forge recording set in Content Packs. The event requires the verified 1.0.0 files.':'Install LUNAR-FORGE-2027.rfpack from Content Packs to open the expedition.'}</p>
    <button class="btn btn-primary" data-action="navigate" data-screen="packs">Content Packs</button></div>`}
    <div class="lf-stats"><span><strong>${complete}/15</strong> stages</span><span><strong>${seals}/12</strong> seals</span><span><strong>${achievements.size}/18</strong> achievements</span></div>
    <nav class="lf-tabs" aria-label="Lunar Forge sections">${tabs.map(([id,label])=>
      `<button class="btn btn-secondary" data-action="lunar-tab" data-id="${id}" aria-pressed="${tab===id}">${escape(label)}</button>`).join('')}</nav>
    ${sections[tab] || sections.expedition}</section>`;
}

export function lunarLineMarkup(scene, index, canStart, escape) {
  const [speaker,text] = scene[index];
  const portrait = LUNAR_PORTRAITS[speaker];
  return `<div class="lf-dialog-inner">${lunarWordmark()}<div class="lf-dialog-heading">
    ${portrait?`<img class="lf-portrait" alt="" src="${portrait}">`:''}<div><h2 id="lunar-dialog-title">${escape(LUNAR_SPEAKERS[speaker])}</h2>
    <p class="lf-dialog-step">${index+1} / ${scene.length}</p></div></div>
    <p class="lf-dialog-text" aria-live="polite">${escape(text)}</p><div class="lf-actions">
    <button class="btn btn-quiet" data-lunar-dialog="back" ${index?'':'disabled'}>Back</button>
    <button class="btn btn-secondary" data-lunar-dialog="skip">${canStart?'Skip to stage':'Close scene'}</button>
    <button class="btn btn-primary" data-lunar-dialog="next">${index<scene.length-1?'Next':canStart?'Play stage':'Continue'}</button></div></div>`;
}

export function lunarResultsMarkup(result, escape) {
  if(!result.lunarStageId) return '';
  const boss = result.lunarBossHp == null ? '' : `<p>Boss HP ${Math.ceil(100*result.lunarBossHp)}% · Player HP ${Math.ceil(100*result.bossPlayerHp)}%</p>`;
  return `<section class="lf-result">${lunarWordmark()}<h3>Lunar Forge expedition</h3><p>${result.autoplay?'Replay · no progression':result.eventCleared==null?'Saving expedition progress…':result.eventCleared?(result.lunarChapterCleared?'Chapter complete':'Stage cleared'):'Stage requirements outstanding'}</p>${boss}
    ${result.lunarNewAchievements?.length?`<p>Unlocked ${escape(result.lunarNewAchievements.join(', '))}</p>`:''}
    ${result.lunarNewCosmetics?.length?`<p>New cosmetics ${escape(result.lunarNewCosmetics.join(', '))}</p>`:''}
    <div class="lf-actions">${result.lunarNextStage?`<button class="btn btn-primary" data-action="lunar-continue" data-id="${escape(result.lunarNextStage.id)}">${result.lunarChapterCleared?'Next chapter':'Next stage'} · ${escape(result.lunarNextStage.title)}</button>`:''}
    ${result.lunarExpeditionCleared?`<button class="btn btn-primary" data-action="lunar-finale">Open epilogue</button>`:''}
    <button class="btn btn-secondary" data-action="navigate" data-screen="lunar">Return to the expedition</button></div></section>`;
}

export function lunarLanterns() {
  return '<div class="lf-theme-lanterns" aria-hidden="true"><i></i><i></i><i></i></div>';
}

export function lunarHomeMarkup(passport, icon) {
  const cleared = lunarChapterProgress(passport).reduce((sum, chapter) => sum + chapter.cleared, 0);
  const tools = [
    ['practice','Practice & setlists','gauge'], ['generator','Generator','wand'],
    ['editor','Chart editor','grid'], ['import','Import music','plus'], ['settings','Settings','settings'],
  ];
  const link = ([route,label,glyph]) => {
    const target = route==='import'?'data-action="choose-audio"':`data-action="navigate" data-screen="${route}"`;
    return `<button type="button" ${target}>${icon(glyph,22)}<span>${label}</span></button>`;
  };
  return `<section class="lf-theme-home" aria-labelledby="lf-home-title">
    <div class="lf-home-stage">
      ${lunarLanterns()}
      <div class="lf-home-heading">
        ${lunarWordmark()}
        <h1 id="lf-home-title">The First<br><em>Dawn</em></h1>
        <div class="lf-home-actions">
          <button type="button" class="btn btn-primary" data-action="navigate" data-screen="library">${icon('play',18)} Song Select</button>
          <button type="button" class="btn btn-secondary" data-action="navigate" data-screen="lunar">Enter expedition ${icon('arrow',17)}</button>
        </div>
      </div>
      <button type="button" class="lf-home-passport" data-action="navigate" data-screen="lunar" aria-label="Open expedition, ${cleared} of ${LUNAR_STAGES.length} stages cleared">
        <strong>${cleared}<span> / ${LUNAR_STAGES.length}</span></strong>
        <small>Stages cleared</small>
        <progress aria-label="Lunar stages cleared" value="${cleared}" max="${LUNAR_STAGES.length}"></progress>
      </button>
    </div>
    <nav class="lf-home-tools" aria-label="Rhythm Forge shortcuts">${tools.map(link).join('')}</nav>
  </section>`;
}

export function lunarWelcomeMark() {
  return `<span class="lf-welcome-mark" aria-hidden="true">✦</span><span class="lf-welcome-label">Enter the festival</span>`;
}
