#!/usr/bin/env python3
"""Dependency-free static production build for Rhythm Forge."""
from pathlib import Path
import hashlib
import json
import shutil
ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'
if DIST.exists(): shutil.rmtree(DIST)
DIST.mkdir(parents=True)
for item in ['index.html', 'rf-offline.js']:
    shutil.copy2(ROOT / item, DIST / item)
shutil.copytree(ROOT / 'src', DIST / 'src', dirs_exist_ok=True, ignore=shutil.ignore_patterns('*.tsx', '*.ts'))
shutil.copytree(ROOT / 'public', DIST / 'public', dirs_exist_ok=True)
for f in ['favicon.ico','favicon.svg','apple-touch-icon.png']:
    shutil.copy2(ROOT/'public'/f, DIST/f)
# The offline worker caches this exact Web build on an explicit user action.
runtime = sorted(file for file in DIST.rglob('*') if file.is_file() and file.name != 'rf-offline.js')
urls = [file.relative_to(DIST).as_posix() for file in runtime]
fingerprint = hashlib.sha256()
for file in runtime:
    fingerprint.update(file.relative_to(DIST).as_posix().encode())
    fingerprint.update(hashlib.sha256(file.read_bytes()).digest())
(DIST / 'offline-manifest.js').write_text(
    'self.RF_OFFLINE_REVISION=' + json.dumps(fingerprint.hexdigest()[:16]) + ';\n'
    'self.RF_OFFLINE_FILES=' + json.dumps(urls, separators=(',', ':')) + ';\n',
    encoding='utf-8',
)
# Runtime asset paths are rooted at /public, so the public directory remains the single source of truth.
# Preserve docs/scripts for reproducibility in the source archive; the published site only needs runtime files.
print(f'Built static site to {DIST} ({sum(p.stat().st_size for p in DIST.rglob("*") if p.is_file()):,} bytes).')
