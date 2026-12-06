"""Verify the independent Forge Universe and Lunar Forge download artifacts."""
from hashlib import file_digest
from pathlib import Path
from zipfile import ZipFile
import argparse
import json
import re

root = Path(__file__).resolve().parents[1]
artifacts = root / 'artifacts/lunar-forge-2027'
qa = artifacts / 'qa'
history = artifacts / 'history'
superseded = history / 'bundled-edition'
prior_bosses = history / 'superseded-version-label'
version = json.loads((root / 'package.json').read_text())['version']
release_path = artifacts / 'release-sha256.json'
release = json.loads(release_path.read_text())
zip_path = artifacts.parent / ('v' + version) / release['archive']
pack_path = artifacts / 'LUNAR-FORGE-2027.rfpack'
report = root / 'docs/lunar-forge-2027/QUALIFICATION.md'
parser = argparse.ArgumentParser()
parser.add_argument('--previous-pack', type=Path, default=superseded / pack_path.name)
args = parser.parse_args()


def digest(path):
    with path.open('rb') as stream:
        return file_digest(stream, 'sha256').hexdigest()


def evidence(path):
    return {'path':path.relative_to(root).as_posix(), 'sha256':digest(path), 'bytes':path.stat().st_size}


def pack_inventory(path):
    with path.open('rb') as stream:
        header = stream.read(12)
        assert header[:8] == b'RFCP\r\n\x1a\n'
        manifest = json.loads(stream.read(int.from_bytes(header[8:], 'big')))
        payload = file_digest(stream, 'sha256').hexdigest()
    return manifest, payload


assert release['archive'] == f'Rhythm-Forge-v{version}-FORGE-UNIVERSE.zip'
assert digest(zip_path) == release['sha256']
for name in ('extracted-release.json','reproduced-release.json'):
    assert (qa / name).read_bytes() == release_path.read_bytes()
browser_release_path = qa / 'browser-tested-release.json'
browser_release = json.loads(browser_release_path.read_text())
documentation_rebuild = qa / 'documentation-rebuild.json'
rebuild = json.loads(documentation_rebuild.read_text())
assert rebuild['browserTestedZipSha256'] == browser_release['sha256']
assert rebuild['finalZipSha256'] == release['sha256']
assert rebuild['changedFiles'] == ['docs/development/V050_QUALIFICATION.md']
for key in ('archive', 'members', 'standalone', 'sample', 'webTreeSha256'):
    assert browser_release[key] == release[key], key

with ZipFile(zip_path) as archive:
    members = archive.namelist()
    assert 'First-Signal.rfpack' in members
    assert all(Path(name).name != pack_path.name and not name.startswith('Lunar/') for name in members)

previous = json.loads((superseded / 'qualification-sha256.json').read_text())
assert digest(args.previous_pack) == previous['pack']['sha256']
old_pack, old_payload = pack_inventory(args.previous_pack)
new_pack, payload = pack_inventory(pack_path)
assert old_pack.pop('description') != new_pack.pop('description')
assert new_pack == old_pack and payload == old_payload
assert (qa / 'addon-reproduced.sha256').read_text().strip() == digest(pack_path)
assert len(new_pack['songs']) == 15 and sum(len(song['charts']) for song in new_pack['songs']) == 60

engines = ('chromium','firefox','webkit')
editions = ('Web','Full','Lite')
browser_runs = {}
for engine in engines:
    for edition in editions:
        name = f'{engine}-{edition}'
        log = qa / (name + '.log')
        assert 'PASS '+engine in log.read_text(), name
        assert 'base without Lunar, separate pack install and hub' in log.read_text(), name
        browser_runs[name] = evidence(log)
assert sorted((qa/'browser-status.log').read_text().splitlines()) == sorted(
    f'{engine} {edition} 0' for engine in engines for edition in editions
)

suite = qa / 'automated-tests.log'
assert all(re.search(pattern,suite.read_text()) for pattern in (r'tests 273\b',r'pass 273\b',r'fail 0\b'))
checks = {'packLifecycle':'lifecycle.log','saveAndAccount':'encrypted-save-extended.log','legacyInstall':'v050-install.log','baseDemo':'base-demo.log'}
for filename in checks.values():
    assert (qa/filename).read_text().startswith('PASS '), filename

boss_evidence = {}
for stage, row in previous['naturalPlayback'].items():
    path = prior_bosses / 'qa' / f'natural-{stage}.log'
    assert digest(path) == row['log']['sha256']
    boss_evidence[stage] = {**row,'log':evidence(path)}
chart = prior_bosses / 'qa/chart-review.json'
assert digest(chart) == previous['chartQa']['evidence']['sha256']

result = {
    'schemaVersion':1, 'release':release, 'optionalPack':evidence(pack_path), 'report':evidence(report),
    'baseIncludesLunarArchive':False,
    'packVersion':new_pack['version'],
    'packPayloadComparison':{'priorPackSha256':previous['pack']['sha256'], 'unchangedPayloadSha256':payload},
    'licenses':evidence(artifacts/'LICENSES.md'), 'audioProvenance':evidence(artifacts/'asset-provenance.json'),
    'automated':evidence(suite), 'syntax':evidence(qa/'typecheck.log'),
    'reproducibleBaseBuild':evidence(qa/'reproduced-release.json'), 'browserRuns':browser_runs,
    'browserTestedArchive':evidence(browser_release_path),
    'documentationOnlyRebuild':evidence(documentation_rebuild),
    'initialFirefoxLaunch':evidence(qa/'initial-entry-attempt/firefox-Web.log'),
    'builtSdk':evidence(qa/'lunar-sdk.log'), 'legacySdk':evidence(qa/'v050-sdk.log'),
    **{key:evidence(qa/filename) for key,filename in checks.items()},
    'historicalEvidence':{'naturalPlayback':boss_evidence,'chartQa':{
        'testedZipSha256':previous['chartQa']['testedZipSha256'],'evidence':evidence(chart)}},
    'screenshots':[evidence(image) for image in sorted(qa.glob('*.png'))],
    'acceptance':{'localReview':'CONDITIONAL GO','stableProduction':'NO-GO','humanPlaytest':'NOT TESTED','physicalDevices':'NOT TESTED'},
}
(artifacts/'qualification-sha256.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
(artifacts/'SHA256SUMS').write_text(f"{digest(pack_path)}  {pack_path.name}\n{release['sha256']}  ../v{version}/{zip_path.name}\n")
print(release['archive'], release['sha256'])
print(pack_path.name, digest(pack_path))
print(len(browser_runs), 'browser/edition combinations')
