"""Bind local Lunar evidence to the exact packaged candidate."""
from hashlib import file_digest
from pathlib import Path
from statistics import median
from zipfile import ZipFile
import json
import re

root = Path(__file__).resolve().parents[1]
artifacts = root / 'artifacts/lunar-forge-2027'
qa = artifacts / 'qa'
history = artifacts / 'history/superseded-version-label'
version = json.loads((root / 'package.json').read_text())['version']
prior = json.loads((history / 'qualification-sha256.json').read_text())
comparison = json.loads((qa / 'version-equivalence.json').read_text())
release = json.loads((artifacts / 'release-sha256.json').read_text())
zip_path = artifacts.parent / ('v' + version) / release['archive']
pack_path = artifacts / 'LUNAR-FORGE-2027.rfpack'
report = root / 'docs/lunar-forge-2027/QUALIFICATION.md'


def digest(path):
    with path.open('rb') as stream:
        return file_digest(stream, 'sha256').hexdigest()


def evidence(path):
    return {'path': path.relative_to(root).as_posix(), 'sha256':digest(path), 'bytes':path.stat().st_size}


assert digest(zip_path) == release['sha256'] == comparison['currentZipSha256']
assert prior['release']['sha256'] == comparison['priorZipSha256']
assert version == comparison['currentAppVersion']
assert (qa / 'extracted-release.json').read_bytes() == (artifacts / 'release-sha256.json').read_bytes()
with ZipFile(zip_path) as bundle, bundle.open('Lunar/' + pack_path.name) as contained:
    assert file_digest(contained, 'sha256').hexdigest() == digest(pack_path)
engines = ('chromium', 'firefox', 'webkit')
editions = ('Web', 'Full', 'Lite')
browser_runs = {}
for engine in engines:
    for edition in editions:
        name = f'{engine}-{edition}'
        log = qa / (name + '.log')
        assert 'PASS '+engine in log.read_text(), name
        browser_runs[name] = evidence(log)

natural_runs = {}
for stage in ('hollow-lan','mirror-current','the-first-dawn'):
    log = history / 'qa' / ('natural-' + stage + '.log')
    assert digest(log) == prior['naturalPlayback'][stage]['log']['sha256']
    content = log.read_text()
    assert 'PASS chromium' in content
    assert 'NATURAL ' in content
    result = json.loads(next(line[8:] for line in content.splitlines() if line.startswith('NATURAL ')))
    assert result['playbackRate'] == 1 and result['bossHealth'] == 0
    natural_runs[stage] = {'log':evidence(log), 'testedZipSha256':comparison['priorZipSha256'], **result}

chart_log = history / 'qa/chart-review.json'
assert digest(chart_log) == prior['chartQa']['sha256']
chart = json.loads(chart_log.read_text())
charts = [row for levels in chart.values() for row in levels.values()]
assert len(chart) == 15 and len(charts) == 60
assert all(row['shortestLaneClearanceMs'] >= 1 for row in charts)
assert not any(row['noteHeadsInSustainedSilence'] for row in charts)

raw = qa / 'startup-samples.jsonl'
config, *samples = [json.loads(line) for line in raw.read_text().splitlines()]
assert len(samples) == 16 and config['variants']['B']['zipSha256'] == release['sha256']
assert config['variants']['A']['zipSha256'] == '9272a4ded2fea7389512909844f937c9b2ef99ec6fcdb99cb8a4f7e96a6b1fa9'
assert len({(row['edition'],row['round'],row['variant'])for row in samples}) == 16
startup = {}
for edition in ('Full','Lite'):
    rows = {(row['round'],row['variant']):row for row in samples if row['edition']==edition}
    rounds = sorted({number for number,_ in rows})
    for (number, variant), row in rows.items():
        assert row['sha256'] == config['variants'][variant]['files'][edition]['sha256']
    base = [rows[number,'A']['interactiveMs'] for number in rounds]
    candidate = [rows[number,'B']['interactiveMs'] for number in rounds]
    delta = [b-a for a,b in zip(base,candidate)]
    startup[edition] = {'pairedRuns':len(delta),'baselineMedianMs':median(base),'candidateMedianMs':median(candidate),
        'pairedMedianDeltaMs':median(delta),'deltasMs':delta,'slowerPairs':sum(value>0 for value in delta)}

suite = qa / 'automated-tests.log'
assert re.search(r'tests 273\b',suite.read_text()) and re.search(r'pass 273\b',suite.read_text())
assert re.search(r'fail 0\b',suite.read_text())
assert (qa/'encrypted-save-extended.log').read_text().startswith('PASS ')
assert (qa/'reproduced-release.json').read_bytes() == (artifacts/'release-sha256.json').read_bytes()
result = {
    'schemaVersion':1, 'release':release, 'pack':evidence(pack_path), 'report':evidence(report),
    'audioProvenance':evidence(artifacts/'asset-provenance.json'), 'licenses':evidence(artifacts/'LICENSES.md'),
    'automated':evidence(suite),'syntax':evidence(qa/'typecheck.log'),
    'reproducibleBuild':evidence(qa/'reproduced-release.json'),
    'browserRuns':browser_runs,
    'versionEquivalence':evidence(qa/'version-equivalence.json'),
    'priorQualification':evidence(history/'qualification-sha256.json'),
    'naturalPlayback':natural_runs,
    'chartQa':{'testedZipSha256':comparison['priorZipSha256'], 'evidence':evidence(chart_log)},
    'legacyInstall':evidence(qa/'v050-install.log'), 'legacySdk':evidence(qa/'v050-sdk.log'),
    'packLifecycle':evidence(qa/'lifecycle.log'), 'extendedSave':evidence(qa/'encrypted-save-extended.log'),
    'startup':{'samples':evidence(raw),'comparison':startup},
    'screenshots':[evidence(image) for image in sorted(qa.glob('*.png'))],
    'acceptance':{'localReview':'CONDITIONAL GO','stableProduction':'NO-GO','humanPlaytest':'NOT TESTED','physicalDevices':'NOT TESTED'},
}
(artifacts/'qualification-sha256.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
(artifacts/'SHA256SUMS').write_text(f"{digest(pack_path)}  {pack_path.name}\n{release['sha256']}  ../v{version}/{zip_path.name}\n")
print(json.dumps(startup,indent=2))
