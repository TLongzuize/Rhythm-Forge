#!/usr/bin/env python3
"""Build review artifacts locally without changing tags, refs, or live hosting."""
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo
import hashlib
import json
import shutil
import subprocess
import sys

root = Path(__file__).resolve().parents[1]
version = json.loads((root / 'package.json').read_text())['version']
basename = f'Rhythm-Forge-v{version}-LUNAR-FORGE-2027'
if sys.argv[1:] == ['--basename']:
    print(basename)
    sys.exit(0)
folder = root / 'artifacts' / ('v' + version)
folder.mkdir(parents=True, exist_ok=True)
targets = {edition: folder / f'{basename}-{edition.title()}.html' for edition in ('full', 'lite')}
archive = folder / (basename + '.zip')

lunar = root / 'artifacts' / 'lunar-forge-2027'
subprocess.run(['node', 'scripts/prepare-lunar-pack.mjs'], cwd=root, check=True)
subprocess.run(['python3', 'scripts/build.py'], cwd=root, check=True)

files = [
    (root / 'README.md', 'README.md'),
    (root / 'CHANGELOG.md', 'CHANGELOG.md'),
    (root / 'LICENSE', 'LICENSE'),
    (root / 'docs/development/V050_RELEASE_NOTES.md', 'RELEASE-NOTES.md'),
    (root / 'docs/development/V040_RELEASE_NOTES.md', 'docs/development/V040_RELEASE_NOTES.md'),
    (root / 'docs/development/V040_PLAYER_GUIDE.md', 'docs/development/V040_PLAYER_GUIDE.md'),
    (root / 'docs/development/V040_EDITIONS.md', 'docs/development/V040_EDITIONS.md'),
    (root / 'docs/development/V040_FINAL_REFINEMENT.md', 'docs/development/V040_FINAL_REFINEMENT.md'),
    (root / 'docs/development/V040_RELEASE_GATES.md', 'docs/development/V040_RELEASE_GATES.md'),
    (root / 'docs/development/V040_HANDOFF.md', 'docs/development/V040_HANDOFF.md'),
    (root / 'docs/development/RF_USP_1_0.md', 'docs/development/RF_USP_1_0.md'),
    (root / 'docs/development/RF_USP_1_0.md', 'RF-USP-1.0.md'),
    (root / 'public/winter/CREDITS.txt', 'WINTER-CREDITS.txt'),
    (root / 'public/winter/CREDITS.txt', 'public/winter/CREDITS.txt'),
    (root / 'public/winter/recordings.json', 'WINTER-RECORDINGS.json'),
]
for name in ['RF_CONTENT_PACK_1_0.md', 'V050_PLAYER_SDK_GUIDE.md',
             'V050_PROGRESS.md', 'V050_QUALIFICATION.md', 'V050_RELEASE_NOTES.md']:
    files.append((root / 'docs/development' / name, 'docs/development/' + name))
files.append((root / 'AGENTS.md', 'AGENTS.md'))
files.extend((lunar / name, 'Lunar/' + name)
             for name in ['LUNAR-FORGE-2027.rfpack', 'LICENSES.md', 'asset-provenance.json'])
files.extend((entry, 'docs/lunar-forge-2027/' + entry.name)
             for entry in sorted((root / 'docs/lunar-forge-2027').glob('*.md'))
             if entry.name != 'QUALIFICATION.md')
files.append((root / 'content/lunar-forge-2027/chart-analysis.json', 'Lunar/chart-analysis.json'))
sdk_files = [
    'package.json', 'scripts/rfpack.mjs', 'scripts/build-sample-pack.mjs', 'sdk/first-signal/manifest.json',
    'src/core.js', 'src/packs/format.js', 'src/rf-points.js', 'src/rf-save.js', 'src/cache.js', 'src/rf-accounts.js',
]

def write_member(bundle, path, name):
    info = ZipInfo(name, date_time=(2026, 12, 5, 0, 0, 0))
    info.compress_type = ZIP_DEFLATED
    info.create_system = 3
    info.external_attr = 0o100644 << 16
    info.file_size = path.stat().st_size
    with path.open('rb') as source, bundle.open(info, 'w') as destination:
        shutil.copyfileobj(source, destination, 1024 * 1024)


with TemporaryDirectory(prefix='.build-', dir=folder) as destination:
    pending = {edition: Path(destination) / output.name for edition, output in targets.items()}
    pending_zip = Path(destination) / archive.name
    for edition, file in pending.items():
        subprocess.run(['python3', 'scripts/build-artifact.py', str(file), '--edition', edition], cwd=root, check=True)
    pending_sample = Path(destination) / 'First-Signal.rfpack'
    subprocess.run(['node', 'scripts/build-sample-pack.mjs', str(pending_sample)], cwd=root, check=True)
    with ZipFile(pending_zip, 'w', compression=ZIP_DEFLATED, allowZip64=True) as bundle:
        for file in pending.values():
            write_member(bundle, file, file.name)
        for file in sorted((root / 'dist').rglob('*')):
            if file.is_file():
                write_member(bundle, file, 'Web/' + file.relative_to(root / 'dist').as_posix())
        write_member(bundle, pending_sample, pending_sample.name)
        for file in sdk_files:
            write_member(bundle, root / file, 'SDK/' + file)
        for file, member in files:
            write_member(bundle, file, member)
    with ZipFile(pending_zip) as bundle:
        if bundle.testzip() is not None:
            raise RuntimeError('Archive failed its ZIP consistency check.')
    for edition, file in pending.items():
        file.replace(targets[edition])
    # Keep existing local links and test runners pointing to the current Full build.
    previous_name = Path(destination) / (basename + '.html')
    shutil.copyfile(targets['full'], previous_name)
    previous_name.replace(folder / previous_name.name)
    pending_zip.replace(archive)
    pending_sample.replace(folder / pending_sample.name)
    # The Lite site is the exact tested Lite HTML served at the site root.
    lite_site = folder / 'Lite-Web'
    lite_site.mkdir(exist_ok=True)
    entry = Path(destination) / 'index.html'
    shutil.copyfile(targets['lite'], entry)
    entry.replace(lite_site / 'index.html')

for file in [*targets.values(), archive, folder / 'First-Signal.rfpack']:
    with file.open('rb') as stream:
        digest = hashlib.file_digest(stream, 'sha256').hexdigest()
    print(f'{file}  {file.stat().st_size:,} bytes  SHA-256 {digest}')
