import { LUNAR_ACHIEVEMENTS, lunarAchievements, lunarStageUnlocked } from './event.js';
import { LUNAR_CHAPTERS, LUNAR_DIFFICULTIES, LUNAR_SEALS, LUNAR_COSMETICS, LUNAR_STAGES, LUNAR_STORY, LUNAR_SPEAKERS } from './story.js';
import { LUNAR_CREDITS } from './credits.js';
import { LUNAR_PORTRAITS } from './portraits.js';

export function lunarPackInvitation() {
  return '<button type="button" class="btn btn-secondary" data-action="navigate" data-screen="lunar">Lunar Forge 2027</button>';
}

export function lunarHubMarkup({passport,available,installed,tab,difficulty}, escape) {
  const stages = passport.stages ?? {};
  const achievements = lunarAchievements(passport);
  const complete = LUNAR_STAGES.filter(stage=>Object.keys(stages[stage.id] ?? {}).length).length;
  const seals = LUNAR_SEALS.filter(([id])=>passport.seals?.[id]).length;
  const art = (path, primary = false) => available ?
    '<img alt="" data-lunar-art="'+escape(path)+'" loading="'+(primary?'eager':'lazy')+'" decoding="async">' : '';
  const tabs = [
    ['expedition','Expedition'],['seals','Lantern Seals'],['rewards','Achievements and rewards'],['credits','Credits'],
  ];
  const card = (chapter,index) => {
    const first = chapter.stages[0][0];
    const cleared = chapter.stages.filter(([id])=>Object.keys(stages[id] ?? {}).length).length;
    const open = available && lunarStageUnlocked(passport,first);
    const rows = chapter.stages.map(([id,title,boss]) => {
      const canPlay = available && lunarStageUnlocked(passport,id);
      const evidence = stages[id]?.[difficulty];
      const credits = LUNAR_CREDITS.find(row=>row.id===id);
      return `<li class="lf-stage">
        <div><strong>${escape(title)}</strong>${boss?'<span class="lf-boss-tag">Boss encounter</span>':''}
        <small>${credits?escape(credits.recording+' · '+credits.artist):''}</small>
        <small>${evidence?escape(evidence.grade+' · '+evidence.accuracy.toFixed(2)+'%') : canPlay?'Ready':'Clear the preceding stage'}</small></div>
        <div class="lf-actions"><button class="btn btn-primary" data-action="lunar-scene" data-id="${escape(id)}" ${canPlay?'':'disabled'}>${evidence?'Replay stage':'Open stage'}</button>
        ${stages[id]&&LUNAR_STORY['after-'+id]?`<button class="btn btn-secondary" data-action="lunar-read" data-id="after-${escape(id)}">Replay scene</button>`:''}</div>
      </li>`;
    }).join('');
    return `<article class="lf-chapter"><div class="lf-chapter-cover">${art('artwork/'+first+'.jpg')}<span>Chapter ${index+1}</span></div>
      <details ${open&&cleared<chapter.stages.length?'open':''}><summary>
      <span><strong>${escape(chapter.name)}</strong><small>${escape(chapter.vietnamese)}</small></span>
      <span>${cleared} / ${chapter.stages.length}${open?'':' · Locked'}</span></summary>
      <p>${escape(chapter.description)}</p><ol class="lf-stages">${rows}</ol></details></article>`;
  };
  const sections = {
    expedition: `<div class="lf-control"><label>Difficulty <select data-lunar-difficulty>${LUNAR_DIFFICULTIES.map(value=>
      `<option value="${value}" ${value===difficulty?'selected':''}>${value[0].toUpperCase()+value.slice(1)}</option>`).join('')}</select></label>
      <p>Clear a stage with at least 75% accuracy. Boss stages also require zero boss HP.</p></div>
      <div class="lf-chapters">${LUNAR_CHAPTERS.map(card).join('')}</div>`,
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
    <header class="lf-hero">${art('artwork/event-key-art.jpg',true)}<div><p>LUNAR FORGE 2027</p><h1>The First Dawn</h1><p>A new year must be forged.</p></div></header>
    ${available?'':`<div class="lf-notice" role="status"><p>${installed?'Enable the official Lunar Forge recording set in Content Packs. The event requires the verified 1.0.0 files.':'Install LUNAR-FORGE-2027.rfpack from Content Packs to open the expedition.'}</p>
    <button class="btn btn-primary" data-action="navigate" data-screen="packs">Content Packs</button></div>`}
    <div class="lf-stats"><span><strong>${complete}/15</strong> stages</span><span><strong>${seals}/12</strong> seals</span><span><strong>${achievements.size}/18</strong> achievements</span></div>
    <nav class="lf-tabs" aria-label="Lunar Forge sections">${tabs.map(([id,label])=>
      `<button class="btn btn-secondary" data-action="lunar-tab" data-id="${id}" aria-pressed="${tab===id}">${escape(label)}</button>`).join('')}</nav>
    ${sections[tab] ?? sections.expedition}</section>`;
}

export function lunarLineMarkup(scene, index, canStart, escape) {
  const [speaker,text] = scene[index];
  const portrait = LUNAR_PORTRAITS[speaker];
  return `<div class="lf-dialog-inner"><div class="lf-dialog-heading">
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
  return `<section class="lf-result"><h3>Lunar Forge expedition</h3><p>${result.autoplay?'Replay · no progression':result.eventCleared==null?'Saving expedition progress…':result.eventCleared?'Stage cleared':'Stage requirements outstanding'}</p>${boss}
    ${result.lunarNewAchievements?.length?`<p>Unlocked ${escape(result.lunarNewAchievements.join(', '))}</p>`:''}
    ${result.lunarNewCosmetics?.length?`<p>New cosmetics ${escape(result.lunarNewCosmetics.join(', '))}</p>`:''}
    <button class="btn btn-secondary" data-action="navigate" data-screen="lunar">Return to the expedition</button></section>`;
}
