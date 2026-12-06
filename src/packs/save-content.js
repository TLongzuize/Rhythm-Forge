import { isPackId, isPackVersion } from './format.js';

const savedPackChart = /^rfpack:([^:]+):[a-z0-9][a-z0-9-]{0,31}@[a-f0-9]{64}$/;

export function resolveSavedPackContent(refs = [], plays = [], results = [], catalog = new Map(), catalogKnown = true) {
  const groups = new Map(), coveredCharts = new Set();
  const revisionKey = (chartId, difficulty) => chartId + '#' + (difficulty ?? '');
  function group(id, version) {
    const key = id + '@' + (version ?? '');
    if (!groups.has(key)) groups.set(key, { id, version, revisions: new Set() });
    return groups.get(key);
  }
  function recordChart(record, version) {
    const id = savedPackChart.exec(record?.chartId)?.[1];
    if (!isPackId(id)) return;
    const revision = revisionKey(record.chartId, record.difficulty);
    group(id, version).revisions.add(revision);
    coveredCharts.add(revision);
  }
  for (const ref of refs) group(ref.id, ref.version);
  for (const play of plays) {
    recordChart(play, isPackVersion(play.contentPackVersion) &&
      savedPackChart.exec(play.chartId)?.[1] === play.contentPackId ? play.contentPackVersion : null);
  }
  for (const item of results) {
    const result = item.result ?? item;
    if (!coveredCharts.has(revisionKey(result.chartId, result.difficulty))) recordChart(result, null);
  }
  const inventory = new Map();
  for (const { id } of groups.values()) {
    if (!inventory.has(id)) {
      inventory.set(id, new Set(catalog.get(id)?.songs?.flatMap(song => song.charts.flatMap(chart => [
        revisionKey(chart.chartId, chart.metadata?.difficulty ?? chart.difficulty),
        revisionKey(chart.chartId),
      ])) ?? []));
    }
  }
  return [...groups.values()].map(({ id, version, revisions }) => {
    const pack = catalog.get(id);
    const installedVersion = pack?.manifest.version;
    const missingRevisions = [...revisions].filter(chartId => !inventory.get(id).has(chartId)).length;
    let status = 'available';
    if (!pack) status = catalogKnown ? 'missing' : 'unknown-storage';
    else if (pack.readiness !== 'ready') status = pack.readiness;
    else if (!pack.enabled) status = 'disabled';
    else if (!pack.active) status = 'blocked';
    else if (missingRevisions) status = 'changed-revision';
    else if (version && installedVersion !== version) status = revisions.size ? 'compatible-version' : 'unverified-version';
    return { id, version, installedVersion, status, missingRevisions, revisionCount: revisions.size };
  });
}

export function savedPackContentMessage(ref) {
  const label = ref.id + (ref.version ? ' v' + ref.version : '');
  const current = ref.installedVersion ? 'v' + ref.installedVersion : '';
  switch (ref.status) {
    case 'unknown-storage': return `Pack storage could not confirm availability: ${label}.`;
    case 'missing': return `Content unavailable: ${label}. Install the pack to access its charts.`;
    case 'disabled': return `Pack disabled: ${label}. Enable the installed pack to check chart availability.`;
    case 'unavailable': return `Content unavailable in this edition: ${label}.`;
    case 'damaged': return `Pack needs repair: ${label}.`;
    case 'incompatible': return `Pack is incompatible with this game version: ${label}.`;
    case 'blocked': return `Pack dependencies unavailable: ${label}.`;
    case 'changed-revision': return `Chart revision unavailable: ${label}. ${ref.missingRevisions} of ${ref.revisionCount} saved chart revisions are absent from ${current}. Scores and replays remain archived.`;
    case 'compatible-version': return `Compatible chart revision in installed ${current}: ${label}.`;
    case 'unverified-version': return `Different pack version installed: ${label}. The save has no chart revision for a compatibility check against ${current}.`;
    default: return '';
  }
}
