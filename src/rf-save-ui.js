import { savedPackContentMessage } from './packs/save-content.js';

export function rfSaveMarkup({ busy, status, capabilities, file, encrypted, preview, checkpoints, account, packContent = [] }, escape) {
  const disabled = busy ? 'disabled' : '';
  const incompatible = capabilities.integrity && capabilities.compression ? '' : 'disabled';
  const conflicts = preview?.merge.conflicts || [];
  const hard = conflicts.some(conflict => conflict.hard);
  const availability = packContent.filter(ref => !['available', 'compatible-version'].includes(ref.status));
  const compatible = packContent.filter(ref => ref.status === 'compatible-version');
  return `<div class="subpage account-page save-page">
    <div class="page-heading"><div><h1>Save manager</h1><p>Back up this account and transfer progress with an RF-USP file.</p></div>
      <button class="btn btn-secondary" data-action="navigate" data-screen="profile">Player profile</button></div>
    <p id="save-operation-status" class="account-status" role="status">${escape(status)}</p>
    ${busy ? '<button class="btn btn-secondary" data-action="cancel-save-operation">Cancel operation</button>' : ''}
    ${incompatible ? '<p class="inline-error">This browser cannot open or export RF-USP files. Compression and Web Crypto support are required.</p>' : ''}
    ${availability.length ? `<section class="panel account-panel"><h2>Unavailable content</h2>
      <p>Your scores and progress are saved. To restore access, enable or reinstall a compatible pack.</p>
      <ul>${availability.slice(0, 16).map(ref => `<li>${escape(savedPackContentMessage(ref))}</li>`).join('')}</ul>
      <button class="btn btn-secondary" data-action="navigate" data-screen="packs">Content Packs</button></section>` : ''}
    ${compatible.length ? `<section class="panel account-panel"><h2>Compatible pack updates</h2>
      <ul>${compatible.slice(0,16).map(ref => `<li>${escape(savedPackContentMessage(ref))}</li>`).join('')}</ul></section>` : ''}
    <div class="account-grid">
      <section class="panel account-panel"><h2>Export</h2>
        <form data-save-form="export">
          <label>Save content<select name="saveType"><option value="account">Account save</option><option value="full">Full backup with charts and replays</option></select></label>
          <label class="account-checkbox"><input type="checkbox" name="includeMedia"> Include imported media in full backups</label>
          <label>Password, optional<input name="password" type="password" maxlength="1024" autocomplete="new-password" ${capabilities.encryption ? '' : 'disabled'}></label>
          <label>Confirm password<input name="confirmation" type="password" maxlength="1024" autocomplete="new-password" ${capabilities.encryption ? '' : 'disabled'}></label>
          <label class="account-checkbox"><input type="checkbox" data-show-save-password> Show password</label>
          <p>Keep your password somewhere safe. Rhythm Forge cannot recover it.</p>
          <div class="account-actions"><button class="btn btn-primary" type="submit" value="download" ${disabled} ${incompatible} ${account ? '' : 'disabled'}>Export save</button>
            <button class="btn btn-secondary" type="submit" value="quick" ${disabled} ${incompatible} ${account ? '' : 'disabled'}>Quick Save</button></div>
        </form>
      </section>
      <section class="panel account-panel"><h2>Import</h2>
        <form data-save-form="inspect">
          <label>Open a save file<input type="file" data-save-file ${disabled} ${incompatible}></label>
          ${file ? `<p>${escape(file.name || 'Selected save')}</p>` : ''}
          ${encrypted ? '<label>Save password<input name="password" type="password" maxlength="1024" required autocomplete="off"></label><label class="account-checkbox"><input type="checkbox" data-show-save-password> Show password</label>' : ''}
          <button class="btn btn-primary" type="submit" ${file ? '' : 'disabled'} ${disabled} ${incompatible}>Validate and preview</button>
        </form>
        <p>Choose the file from any version using a supported RF-USP protocol.</p>
      </section>
    </div>
    ${preview ? `<section class="panel account-panel"><h2>Import preview and integrity report</h2>
      <p><b>${escape(preview.incoming.account.displayName)}</b> · ${escape(preview.incoming.account.id)}</p>
      <p>RF-USP ${escape(preview.incoming.doc.manifest.protocolVersion)} · Rhythm Forge ${escape(preview.incoming.doc.manifest.gameVersion)} · SHA-256 verified · ${encrypted ? 'AES-GCM authenticated' : 'Unencrypted file'}</p>
      <dl class="save-summary"><div><dt>Plays</dt><dd>${preview.merge.snapshot.records.plays.length.toLocaleString()}</dd></div>
      <div><dt>Projects</dt><dd>${preview.merge.snapshot.records.projects.length.toLocaleString()}</dd></div>
      <div><dt>Duplicate records</dt><dd>${preview.incoming.duplicates.toLocaleString()}</dd></div></dl>
      ${preview.incoming.warnings.length ? `<ul>${preview.incoming.warnings.slice(0, 18).map(warning => `<li>${escape(warning)}</li>`).join('')}</ul>` : ''}
      ${conflicts.length ? `<p>${conflicts.length} merge conflict${conflicts.length === 1 ? '' : 's'} found.</p><ul>${conflicts.slice(0, 16).map(conflict => `<li>${escape(conflict.kind)} · ${escape(conflict.key)}</li>`).join('')}</ul>` : ''}
      <form data-save-form="commit">
        ${preview.needsPin ? '<label>Target account PIN<input name="pin" type="password" maxlength="12" inputmode="numeric" required autocomplete="off"></label>' : ''}
        ${conflicts.length && !hard ? '<label>Resolve conflicting fields<select name="prefer"><option value="local">Keep local values</option><option value="incoming">Use incoming values</option></select></label>' : ''}
        ${hard ? '<p>Conflicting play IDs, reward claims or an overspent balance need review. Keep the incoming data as a separate branch to preserve both versions.</p>' : ''}
        <div class="account-actions">
          <button class="btn btn-primary" type="submit" value="apply" ${hard ? 'disabled' : ''} ${disabled}>${preview.local ? 'Merge into local account' : 'Import account'}</button>
          ${preview.local ? `<button class="btn btn-secondary" type="submit" value="branch" ${disabled}>Keep as backup branch</button>` : ''}
          <button class="btn btn-secondary" data-action="discard-save-preview" type="button" ${disabled}>Discard preview</button>
        </div>
      </form>
    </section>` : ''}
    <section class="panel account-panel"><h2>Time Machine</h2><p>Store a checkpoint before changing or merging local progress.</p>
      <form data-save-form="checkpoint">
        <label>Checkpoint name<input name="label" maxlength="80" placeholder="Manual checkpoint"></label>
        <button class="btn btn-secondary" type="submit" ${disabled} ${account ? '' : 'disabled'}>Create checkpoint</button>
      </form>
      <div id="save-checkpoint-list">${rfCheckpointMarkup(checkpoints, escape, busy)}</div>
    </section>
  </div>`;
}


export function rfCheckpointMarkup(checkpoints, escape, busy = false) {
  if (!checkpoints.length) return '<p>No checkpoints for this account.</p>';
  return `<ul class="save-checkpoints">${checkpoints.map(item => `<li><div><strong>${escape(item.label || item.kind)}</strong><br>
    <span>${escape(new Date(item.createdAt).toLocaleString())} · ${item.plays} plays · ${item.projects} projects</span></div>
    <button class="btn btn-secondary" data-action="restore-checkpoint" data-id="${item.id}" ${busy ? 'disabled' : ''}>Restore</button></li>`).join('')}</ul>`;
}
