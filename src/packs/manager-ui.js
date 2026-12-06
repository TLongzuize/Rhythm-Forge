function packBytes(bytes) {
  if (!Number.isFinite(bytes)) return 'Unavailable';
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KiB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MiB';
}

function packStatus(record) {
  if (record.readiness === 'unavailable') return 'Other editions';
  if (record.readiness === 'damaged') return 'Needs repair';
  if (record.readiness === 'incompatible') return 'Incompatible';
  if (record.issues.length) return 'Dependency issue';
  return record.enabled ? 'Enabled' : 'Disabled';
}

function packButton(action, label, variant = 'secondary', disabled = false) {
  return `<button type="button" class="btn btn-${variant}" data-action="pack-${action}" ${disabled ? 'disabled' : ''}>${label}</button>`;
}

function packFileButton(disabled) {
  return `<label class="btn btn-primary rf-pack-file${disabled ? ' is-disabled' : ''}"><span>Choose .rfpack file</span>
    <input type="file" accept=".rfpack,application/vnd.rhythm-forge.pack" aria-label="Choose .rfpack file" data-pack-file ${disabled ? 'disabled' : ''}>
  </label>`;
}

function packInventory(item) {
  return item.inventory ?? { songs: item.songs.length, charts: item.songs.reduce((total, song) => total + song.charts.length, 0) };
}

function packDetails(item, ui, e, candidate) {
  const m = item.manifest, inventory = packInventory(item);
  const title = candidate ? 'Review pack file' : 'Pack details';
  const availability = candidate ? (item.compatible ? 'Compatible' : 'Incompatible game version') : packStatus(item);
  const installed = item.source === 'installed', ready = item.readiness === 'ready';
  const artwork = candidate ? m.artwork : m.artwork || item.artworkUrl && ready;
  const audio = candidate ? m.preview : m.preview || item.previewUrl && ready;
  const dependencies = m.dependencies.map(dep =>
    `<li><strong>${e(dep.id)}</strong><span>${e(dep.range.min)}${dep.range.max ? ' to below ' + e(dep.range.max) : ' or later'}</span></li>`).join('');
  const issues = item.issues ?? [];
  let actions = '';
  if (candidate) {
    actions = packButton('install', ui.candidateLabel, 'primary', !item.compatible || !!ui.candidateBlocked || ui.busy) +
      packButton('discard', 'Cancel review', 'quiet', ui.busy);
  } else if (item.readiness !== 'unavailable' && !item.core) {
    actions = (ready ? packButton(item.enabled ? 'disable' : 'enable', item.enabled ? 'Disable' : 'Enable', 'primary', ui.busy) : '') +
      (item.active && m.id === 'rhythm-forge.winter-2026' ?
        '<button type="button" data-action="navigate" data-screen="winter" class="btn btn-secondary">Open expedition</button>' : '') +
      (item.active && item.id === ui.lunarEventPackId ?
        '<button type="button" data-action="navigate" data-screen="lunar" class="btn btn-secondary">Open Lunar Forge</button>' : '') +
      (installed && ready ? packButton('validate', 'Validate', 'secondary', ui.busy) : '') +
      (installed && m.license.redistribute && ready ? packButton('export', 'Export', 'secondary', ui.busy) : '') +
      (installed && item.previousVersion ? packButton('ask-rollback', 'Roll back', 'secondary', ui.busy) : '') +
      (installed ? packButton('ask-uninstall', 'Uninstall', 'danger', ui.busy) : '');
  }
  return `<section class="rf-pack-dossier" aria-label="${title}">
    <div class="rf-pack-cover${artwork ? ' has-art' : ''}"><div class="rf-pack-art" data-pack-art hidden></div>
      <div class="rf-pack-heading"><p>${candidate ? 'Review pack file' : item.source === 'built-in' || item.id === ui.lunarEventPackId ? 'Official content' : 'Community content'}</p>
        <h2>${e(m.name)}</h2><span>${e(availability)}${m.version === '0.0.0' ? '' : ' · v' + e(m.version)}</span></div></div>
    <div class="rf-pack-dossier-body">
      <p class="rf-pack-description">${e(m.description || 'Select the original .rfpack file to repair unavailable data.')}</p>
      <dl class="rf-pack-facts">
        <div><dt>Creator</dt><dd>${e(m.author || 'Unknown')}</dd></div>
        <div><dt>Content</dt><dd>${inventory.songs} song${inventory.songs===1?'':'s'}${inventory.charts == null ? '' : ` · ${inventory.charts} chart${inventory.charts===1?'':'s'}`}${inventory.chapters ? ` · ${inventory.chapters} chapters` : ''}</dd></div>
        <div><dt>Capabilities</dt><dd>${e(m.capabilities.join(', ') || 'Unavailable')}</dd></div>
        <div><dt>${candidate ? 'File size' : 'Storage'}</dt><dd>${e(item.delivery || packBytes(item.size))}</dd></div>
        ${m.game ? `<div><dt>Game version</dt><dd>${e(m.game.min)}${m.game.max ? ' to below ' + e(m.game.max) : ' or later'}</dd></div>` : ''}
        ${item.previousVersion ? `<div><dt>Rollback</dt><dd>v${e(item.previousVersion)}</dd></div>` : ''}
      </dl>
      ${dependencies ? `<section class="rf-pack-dependencies"><h3>Dependencies</h3><ul>${dependencies}</ul></section>` : ''}
      ${issues.length ? `<p class="rf-pack-alert">${e(issues.join('. '))}</p>` : ''}
      ${ui.candidateBlocked && candidate ? `<p class="rf-pack-alert">${e(ui.candidateBlocked)}</p>` : ''}
      ${item.manifest.theme && !candidate && item.active && (item.id !== 'rhythmforge.lunar-forge-2027' || item.id === ui.lunarEventPackId) ?
        `<section class="rf-pack-dependencies"><h3>${item.id === ui.lunarEventPackId ? 'Lunar Forge interface theme' : e(item.manifest.theme.name)}</h3>
          ${packButton('theme', ui.activeTheme === item.id ? 'Use base theme' : item.id === ui.lunarEventPackId ? 'Use Lunar Forge theme' : 'Use pack accent', 'secondary', ui.busy)}</section>` : ''}
      ${audio ? '<div class="rf-pack-preview"><audio preload="none" controls aria-label="Soundtrack preview" data-pack-audio></audio></div>' : ''}
      <details class="rf-pack-license"><summary>${e(m.license.name || 'License')}</summary><p>${e(m.license.notice)}</p></details>
      ${actions ? `<div class="rf-pack-actions">${actions}</div>` : ''}
      ${installed ? '<p class="rf-pack-footnote">Choose a file with this pack’s ID to update or repair it.</p>' :
        item.source === 'built-in' && !item.core && ready ? '<p class="rf-pack-footnote">Disabling bundled content keeps its files in this edition.</p>' : ''}
    </div></section>`;
}

function filteredPackRecords(records, ui) {
  const query = ui.query.trim().toLocaleLowerCase();
  const view = [...records.values()].filter(item =>
    (!query || [item.manifest.name, item.manifest.author, item.id].join(' ').toLocaleLowerCase().includes(query)) &&
    (ui.filter === 'all' || ui.filter === item.source || ui.filter === 'active' && item.active ||
      ui.filter === 'inactive' && !item.active));
  if (ui.sort === 'name') view.sort((a, b) => a.manifest.name.localeCompare(b.manifest.name));
  if (ui.sort === 'recent') view.sort((a, b) => (b.installedAt ?? 0) - (a.installedAt ?? 0));
  return view;
}

export function selectedPackRecord(records, ui, view = filteredPackRecords(records, ui)) {
  return view.find(item => item.id === ui.selected) ?? view[0];
}

export function packManagerMarkup(records, ui, e) {
  const view = filteredPackRecords(records, ui);
  const selected = selectedPackRecord(records, ui, view);
  const installed = [...records.values()].filter(record => record.source === 'installed');
  const total = installed.reduce((bytes, record) => bytes + (record.size ?? 0) + (record.previousSize ?? 0), 0);
  const options = (pairs, value) => pairs.map(([id, label]) => `<option value="${id}" ${value === id ? 'selected' : ''}>${label}</option>`).join('');
  const list = view.map(item => {
    const count = packInventory(item).songs;
    return `<button class="rf-pack-row" data-action="pack-select" data-id="${e(item.id)}" aria-current="${!ui.candidate && item.id === selected?.id ? 'true' : 'false'}">
      <span class="rf-pack-index" aria-hidden="true">${({ expansion: '❋', music: '◈', theme: '◐' })[item.manifest.type] ?? '◇'}</span>
      <span class="rf-pack-row-name"><strong>${e(item.manifest.name)}</strong><small>${e(item.manifest.author || item.id)} · ${count} song${count===1?'':'s'}</small></span>
      <small class="rf-pack-row-status">${e(packStatus(item))}</small></button>`;
  }).join('');
  const item = ui.candidate ?? selected;
  return `<div class="subpage rf-pack-page">
    <header class="rf-pack-page-heading"><div><h1>Content Packs</h1><p>Forge Universe</p></div>${packFileButton(ui.busy || !!ui.storageError)}</header>
    <div class="rf-pack-status" tabindex="-1" role="status" aria-live="polite">${e(ui.status || ui.storageError || '')}</div>
    ${ui.busy ? packButton('cancel', 'Cancel operation', 'quiet') : ''}
    <div class="rf-pack-layout">
      <aside class="rf-pack-shelf" aria-label="Pack library">
        <form class="rf-pack-search" data-pack-search><label><span>Find a pack</span><input type="search" name="query" value="${e(ui.query)}" placeholder="Search name or creator"></label>
          <button class="btn btn-secondary">Search</button></form>
        <div class="rf-pack-filters"><label>Show <select data-pack-field="filter">${options([['all','All packs'],['built-in','Official packs'],['installed','Installed packs'],['active','Enabled'],['inactive','Unavailable or disabled']],ui.filter)}</select></label>
        <label>Sort <select data-pack-field="sort">${options([['featured','Default'],['name','Name'],['recent','Recently installed']],ui.sort)}</select></label></div>
        <div class="rf-pack-list">${list || '<p class="rf-pack-empty">No packs match these filters.</p>'}</div>
        <details class="rf-pack-storage"><summary>Storage · ${packBytes(total)} installed</summary>
          <p>${installed.length} installed packs including retained rollback files.</p>
          ${Number.isFinite(ui.quota?.quota) && Number.isFinite(ui.quota?.usage) ? `<p>Browser estimate for this origin: ${packBytes(Math.max(0,ui.quota.quota-ui.quota.usage))} available.</p>` : ''}
          <p>All local accounts share installed packs. Each account keeps its own records and theme preferences.</p>
          ${packButton('cleanup', 'Clean unused pack data', 'secondary', ui.busy || !!ui.storageError)}
          ${packButton('refresh', 'Refresh storage', 'quiet', ui.busy)}
        </details>
      </aside>
      ${item ? packDetails(item,ui,e,!!ui.candidate) : '<p class="rf-pack-empty">Choose a .rfpack file to add content.</p>'}
    </div></div>`;
}
