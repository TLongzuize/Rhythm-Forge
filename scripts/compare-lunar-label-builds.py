"""Verify the application version correction independently of its prior QA."""
from hashlib import file_digest, sha256
from pathlib import Path
import json
import re
import sys
from zipfile import ZipFile

previous, current = map(Path, sys.argv[1:])
prior_base = previous.stem
current_base = current.stem
asset_archive = 'Lunar/LUNAR-FORGE-2027.rfpack'
architecture = 'docs/lunar-forge-2027/ARCHITECTURE.md'
version_meta = b'name="application-version" content="0.6.0"'
corrected_meta = b'name="application-version" content="0.5.0"'


def digest(path):
    with path.open('rb') as stream:
        return file_digest(stream, 'sha256').hexdigest()


def read_pack_header(stream):
    header = stream.read(12)
    assert header[:8] == b'RFCP\r\n\x1a\n'
    return json.loads(stream.read(int.from_bytes(header[8:], 'big')))


def verify_version_mark(input_bytes, output_bytes):
    assert input_bytes.count(version_meta) == 1
    assert input_bytes.replace(version_meta, corrected_meta, 1) == output_bytes


moved = {prior_base + suffix: current_base + suffix for suffix in ('-Full.html', '-Lite.html')}
changed = {asset_archive, architecture, 'Web/index.html', 'Web/offline-manifest.js', 'SDK/package.json'}
with ZipFile(previous) as before, ZipFile(current) as after:
    assert len(set(before.namelist())) == len(before.namelist())
    assert {moved.get(name, name) for name in before.namelist()} == set(after.namelist())
    for name in before.namelist():
        other = moved.get(name, name)
        if name in moved or name == 'Web/index.html':
            verify_version_mark(before.read(name), after.read(other))
        elif name == 'Web/offline-manifest.js':
            trim_revision = lambda data: re.sub(rb'RF_OFFLINE_REVISION="[^"]+"', b'RF_OFFLINE_REVISION=""', data)
            assert trim_revision(before.read(name)) == trim_revision(after.read(other))
        elif name == 'SDK/package.json':
            contents = json.loads(before.read(name))
            assert contents['version'] == '0.6.0'
            contents['version'] = '0.5.0'
            assert contents == json.loads(after.read(other))
        elif name == asset_archive:
            with before.open(name) as original, after.open(other) as corrected:
                old_manifest, new_manifest = read_pack_header(original), read_pack_header(corrected)
                assert old_manifest.pop('description') != new_manifest.pop('description')
                assert old_manifest == new_manifest
                assert new_manifest['version'] == '1.0.0' and new_manifest['game']['min'] == '0.5.0'
                payload_sha = file_digest(original, 'sha256').hexdigest()
                assert payload_sha == file_digest(corrected, 'sha256').hexdigest()
        elif name != architecture:
            with before.open(name) as orig, after.open(other) as new:
                assert file_digest(orig, 'sha256').hexdigest() == file_digest(new, 'sha256').hexdigest(), name

print(json.dumps({
    'priorZipSha256': digest(previous), 'currentZipSha256': digest(current),
    'priorAppVersion': '0.6.0', 'currentAppVersion': '0.5.0',
    'packageVersion': new_manifest['version'], 'identicalAssetPayloadSha256': payload_sha,
    'assetEntries': len(new_manifest['assets']),
    'standaloneChanges': 'Application version metadata only',
    'changedMembers': sorted(changed | set(moved.values())),
}, indent=2))
