#!/usr/bin/env python3
"""Build review artifacts locally without changing tags, refs, or live hosting."""
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZipFile
import hashlib
import json
import shutil
import subprocess

root = Path(__file__).resolve().parents[1]
version = json.loads((root / 'package.json').read_text())['version']
folder = root / 'artifacts' / ('v' + version)
folder.mkdir(parents=True, exist_ok=True)
basename = f'Rhythm-Forge-v{version}-WINTER-FORGE-2026'
targets = {edition: folder / f'{basename}-{edition.title()}.html' for edition in ('full', 'lite')}
archive = folder / (basename + '.zip')

subprocess.run(['python3', 'scripts/build.py'], cwd=root, check=True)

files = [
    (root / 'README.md', 'README.md'),
    (root / 'CHANGELOG.md', 'CHANGELOG.md'),
    (root / 'LICENSE', 'LICENSE'),
    (root / 'docs/development/V040_RELEASE_NOTES.md', 'RELEASE-NOTES.md'),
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
with TemporaryDirectory(prefix='.build-', dir=folder) as destination:
    pending = {edition: Path(destination) / output.name for edition, output in targets.items()}
    pending_zip = Path(destination) / archive.name
    for edition, file in pending.items():
        subprocess.run(['python3', 'scripts/build-artifact.py', str(file), '--edition', edition], cwd=root, check=True)
    with ZipFile(pending_zip, 'w', compression=ZIP_DEFLATED, allowZip64=True) as bundle:
        for file in pending.values():
            bundle.write(file, file.name)
        for file in sorted((root / 'dist').rglob('*')):
            if file.is_file():
                bundle.write(file, 'Web/' + file.relative_to(root / 'dist').as_posix())
        for file, member in files:
            bundle.write(file, member)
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
    # The Lite site is the exact tested Lite HTML served at the site root.
    lite_site = folder / 'Lite-Web'
    lite_site.mkdir(exist_ok=True)
    entry = Path(destination) / 'index.html'
    shutil.copyfile(targets['lite'], entry)
    entry.replace(lite_site / 'index.html')

for file in [*targets.values(), archive]:
    with file.open('rb') as stream:
        digest = hashlib.file_digest(stream, 'sha256').hexdigest()
    print(f'{file}  {file.stat().st_size:,} bytes  SHA-256 {digest}')
