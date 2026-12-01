import { forgeAchievementCards, forgeEarnedProfileRewards } from './rf-progression.js';
import { WINTER_EVENT, WINTER_COSMETICS } from './rf-winter.js';

export function accountMarkup({ account, accounts, projects, plays, results, skills, progression, error, busy, remembered }, escape) {
  const disabled = busy ? 'disabled' : '';
  const field = (name, label, value, limit, type = 'text') =>
    `<label>${label}<input name="${name}" type="${type}" maxlength="${limit}" value="${escape(value)}" ${type === 'password' ? 'inputmode="numeric" autocomplete="off"' : ''}></label>`;
  const title = account?.displayName || 'Local player';
  const rewards=forgeEarnedProfileRewards(account?.ledger||[]);
  const frame = rewards.frames.find(item=>item.id===account?.avatarFrame)||WINTER_COSMETICS.find(item => item.slot === 'avatarFrame' && item.id === account?.winterEquipped?.avatarFrame);
  const banner = WINTER_COSMETICS.find(item => item.slot === 'banner' && item.id === account?.winterEquipped?.banner);
  const playTime = plays.reduce((sum, play) => sum + Math.max(0, play.durationMs || play.replay?.end || 0) / (play.rate || 1), 0);
  const fullCombos = plays.filter(play => play.completed && play.totalObjects > 0 && play.maxCombo === play.totalObjects).length;
  const bestRp = plays.reduce((best,play)=>play.ranked&&Number.isFinite(play.rp)?Math.max(best,play.rp):best,0);
  const favorites = projects.filter(project => account?.settings?.favoriteIds?.includes?.(project.id));
  const hitCount = plays.reduce((sum, play) => sum + Object.entries(play.result?.judgements || {})
    .filter(([tier]) => tier !== 'miss').reduce((total, [, count]) => total + (Number(count) || 0), 0), 0);
  const matches = results.filter(play => Number.isFinite(play.score)).sort((a, b) => b.score - a.score).slice(0, 5);
  const chartTitles = new Map(projects.flatMap(project => (project.charts || []).map(chart => [chart.chartId, project.title])));
  const resultRows = entries => entries.length ? entries.map(entry => {
    const play = entry.result || entry;
    return `<li><strong>${escape(chartTitles.get(play.chartId) || play.difficulty || 'Saved chart')}</strong><span>${Number(play.score || 0).toLocaleString()} · ${Number(play.accuracy || 0).toFixed(2)}%</span></li>`;
  }).join('') : '<li>No plays recorded yet.</li>';
  const achievements=progression?forgeAchievementCards(plays,progression,account?.seasonal?.[WINTER_EVENT.id]):[];
  const categories=[...new Set(achievements.map(card=>card.category))];
  const latest=progression?.achievements.slice().sort((a,b)=>b.timestamp-a.timestamp).slice(0,3)
    .map(award=>achievements.find(card=>card.id===award.rewardId)).filter(Boolean)||[];
  return `<div class="subpage account-page rf-player-profile">
    <div class="page-heading"><div><h1>Player profile</h1><p>Manage accounts and progress stored in this browser.</p></div><div class="account-actions"><button class="btn btn-secondary" data-action="navigate" data-screen="settings">Settings</button>
    <button class="btn btn-secondary" data-action="navigate" data-screen="versions">Versions</button>
    <button class="btn btn-primary" data-action="navigate" data-screen="saves">Save manager</button></div></div>
    <p id="account-operation-status" class="account-status" role="status">${escape(error || (busy ? 'Loading the selected account…' : ''))}</p>
    ${account ? `
      <section class="panel profile-overview" data-account-id="${account.id}" ${banner?`style="--profile-banner:${banner.color}"`:''}>
        <b class="profile-avatar" ${frame?`data-frame="${frame.id}" style="--profile-frame:${frame.color}"`:''} aria-hidden="true">${escape(account.avatar)}</b>
        <div><h2>${escape(title)}</h2><p>${account.guest ? 'Guest profile' : '@' + escape(account.username)} · Joined ${escape(new Date(account.createdAt).toLocaleDateString())}</p>
        ${account.title ? `<p>${escape(account.title)}</p>` : ''}${account.biography ? `<p>${escape(account.biography)}</p>` : ''}</div>
        ${latest.length?`<div class="rf-profile-showcase" aria-label="Recent achievements">${latest.map(card=>`<span>${card.symbol} ${escape(card.title)}</span>`).join('')}</div>`:''}
        <dl><div><dt>Plays on record</dt><dd>${plays.length.toLocaleString()}</dd></div>
        <div><dt>Notes hit</dt><dd>${hitCount.toLocaleString()}</dd></div>
        <div><dt>Playtime on record</dt><dd>${Math.round(playTime/60000)} min</dd></div><div><dt>Full combos</dt><dd>${fullCombos.toLocaleString()}</dd></div><div><dt>Songs</dt><dd>${projects.length.toLocaleString()}</dd></div>
        ${progression?`<div><dt>Level</dt><dd>${progression.level}</dd></div><div><dt>Forge XP</dt><dd>${progression.xp.toLocaleString()}</dd></div><div><dt>Total RP</dt><dd>${progression.totalRp.toFixed(2)}</dd></div><div><dt>Best Play RP</dt><dd>${bestRp.toFixed(2)}</dd></div>`:''}</dl>
        <button class="btn btn-secondary" data-action="public-profile-card">Share profile</button>
      </section>
      ${progression?.rankCounts?`<section class="panel account-panel rf-rank-ledger"><h2>Rank collection</h2><p>One best ranked grade per song.</p><div class="rf-rank-totals">${Object.entries(progression.rankCounts).map(([grade,count])=>`<div><span class="lz-grade g-${grade.toLowerCase()}" aria-label="${grade}">${grade}</span><strong aria-label="${grade} count">${count}</strong></div>`).join('')}</div></section>`:''}
      <div class="account-grid">
        ${progression?`<section class="panel account-panel"><h2>Weekly challenges</h2><ul>${progression.challenges.map(challenge=>
          `<li><strong>${escape(challenge.title)}</strong> <span>${Math.min(challenge.target,challenge.completed)} / ${challenge.target}${challenge.claimed?' · Reward earned':''}</span></li>`).join('')}</ul></section>
          </div><section class="panel account-panel rf-achievements"><h2>Achievements</h2>
          <p>${achievements.filter(card=>card.earned).length} / ${achievements.length} badges earned</p>
          ${categories.map(category=>`<section class="rf-achievement-section"><h3>${category}</h3><div class="rf-achievement-grid">
            ${achievements.filter(card=>card.category===category).map(card=>`<article class="rf-achievement" aria-current="${card.earned}"><i aria-hidden="true">${card.symbol}</i><div>
              <strong>${card.id==='winter-secret'&&!card.earned?'Hidden recording':escape(card.title)}</strong>
              <p>${card.id==='winter-secret'&&!card.earned?'Find both pieces of the village’s rehearsal.':escape(card.description)}</p>
              <em>${card.earned?'Unlocked':`${Math.floor(card.value)} / ${card.target}`}${card.rare?' · Rare':''}</em>
              ${card.reward?`<p>Reward · ${escape(card.reward)}</p>`:''}
            </div></article>`).join('')}</div></section>`).join('')}</section><div class="account-grid">`:''}
        <section class="panel account-panel"><h2>Recent plays</h2><ul>${resultRows(plays.slice(0, 5))}</ul></section>
        <section class="panel account-panel"><h2>Favorite songs</h2>${favorites.length?`<ul>${favorites.slice(0,12).map(song=>`<li>${escape(song.title)}</li>`).join('')}</ul>`:'<p>Favorite a song in Song Select to pin it here.</p>'}</section>
        <section class="panel account-panel"><h2>Best scores</h2><ul>${resultRows(matches)}</ul></section>
        <section class="panel account-panel"><h2>Profile settings</h2>
          <form data-account-form="update">
            ${field('username', 'Username', account.username, 32)}${field('displayName', 'Display name', account.displayName, 48)}
            ${field('avatar', 'Avatar symbol', account.avatar, 8)}
            ${rewards.titles.length?`<label>Title<select name="achievementTitle"><option value="">Current title</option>${rewards.titles.map(title=>`<option value="${escape(title)}" ${title===account.title?'selected':''}>${escape(title)}</option>`).join('')}</select></label>`:''}
            ${rewards.frames.length?`<label>Badge frame<select name="achievementFrame"><option value="default">Default or seasonal frame</option>${rewards.frames.map(item=>`<option value="${item.id}" ${item.id===account.avatarFrame?'selected':''}>${escape(item.name)}</option>`).join('')}</select></label>`:''}
            <label>Biography<textarea name="biography" maxlength="280" rows="3">${escape(account.biography)}</textarea></label>
            <label class="account-checkbox"><input type="checkbox" name="shareStats" ${account.privacy?.shareStats ? 'checked' : ''}> Include gameplay statistics when sharing a public card</label>
            <button class="btn btn-primary" type="submit" ${disabled}>Save profile</button>
          </form>
        </section>
        <section class="panel account-panel"><h2>Local account</h2>
          ${account.guest ? `<form data-account-form="convert">${field('username', 'Account username', '', 32)}
          <button class="btn btn-primary" type="submit" ${disabled}>Convert guest</button></form>` : `
          ${account.pin?'<p>Enter your PIN to switch to this account after reopening the game.</p>':
            `<label class="account-checkbox"><input type="checkbox" data-account-remember ${remembered ? 'checked' : ''}> Remember account on this device</label>`}
          <form data-account-form="pin">${account.pin ? field('previousPin', 'Current PIN', '', 12, 'password') : ''}
            ${field('pin', 'New PIN', '', 12, 'password')}
            <p>A local PIN controls access through this menu. Leave the new PIN blank to remove it.</p>
            <button class="btn btn-secondary" type="submit" ${disabled}>Update PIN</button>
          </form>`}
          <form data-account-form="duplicate">${field('username', 'Name for the copy', '', 32)}<button class="btn btn-secondary" type="submit" ${disabled}>Duplicate account</button></form>
          <div class="account-actions">
            ${account.guest ? '' : `<button class="btn btn-secondary" data-action="account-logout" ${disabled}>Log out to guest</button>`}
            <button class="btn btn-danger" data-action="account-delete" ${disabled}>Delete account</button>
          </div>
        </section>
      </div>` : '<div class="panel account-panel"><p>Local account storage is unavailable. You can still play the built-in demo.</p></div>'}
    <div class="account-grid">
      <section class="panel account-panel"><h2>Switch account</h2>
        ${accounts.some(item => item.id !== account?.id) ? `<form data-account-form="switch">
          <label>On this device<select name="id">${accounts.filter(item => item.id !== account?.id).map(item =>
            `<option value="${item.id}">${escape(item.displayName)}${item.guest ? ' · Guest' : ''}</option>`).join('')}</select></label>
          ${field('pin', 'Local PIN if enabled', '', 12, 'password')}
          <button class="btn btn-secondary" type="submit" ${disabled}>Switch account</button>
        </form>` : '<p>No other local profiles are available.</p>'}
      </section>
      <section class="panel account-panel"><h2>Create account</h2>
        <form data-account-form="create">${field('username', 'Username', '', 32)}
        <button class="btn btn-primary" type="submit" ${disabled}>Create account</button></form>
      </section>
    </div>
    ${skills?.plays ? `<section class="panel account-panel"><h2>Skill profile</h2><p>${Number(skills.plays).toLocaleString()} plays analysed</p></section>` : ''}
  </div>`;
}
