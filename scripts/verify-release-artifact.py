#!/usr/bin/env python3
"""Verify release bytes and bind standalone and Web payloads to their ZIP."""
import argparse
import hashlib
import json
from pathlib import Path, PurePosixPath
import re
from zipfile import ZipFile


def digest(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def verify_release(bundle_path, approved_sha=None, web=None):
    bundle_sha = digest(bundle_path)
    if approved_sha is not None:
        if not re.fullmatch(r'[0-9a-f]{64}', approved_sha) or bundle_sha != approved_sha:
            raise ValueError('The ZIP does not match the approved SHA-256.')
    basename = bundle_path.stem
    standalone = [f'{basename}-Full.html', f'{basename}-Lite.html']
    sample = 'First-Signal.rfpack'
    expected = {
        *standalone, sample, 'Web/index.html', 'Web/src/app.js', 'Web/rf-offline.js',
        'Web/offline-manifest.js', 'RELEASE-NOTES.md', 'SDK/scripts/rfpack.mjs',
    }
    members = {}
    with ZipFile(bundle_path) as archive:
        names = archive.namelist()
        if len(names) != len(set(names)) or not expected.issubset(names):
            raise ValueError('The ZIP has duplicate entries or is missing release files.')
        for name in sorted(names):
            path = PurePosixPath(name)
            if path.is_absolute() or '..' in path.parts or '\\' in name or path.as_posix() != name:
                raise ValueError(f'Invalid ZIP entry {name!r}.')
            with archive.open(name) as stream:
                # Reading the full member also checks the ZIP's CRC.
                members[name] = hashlib.file_digest(stream, 'sha256').hexdigest()
        for name in [*standalone, sample]:
            if digest(bundle_path.with_name(name)) != members[name]:
                raise ValueError(f'{name} differs from the ZIP member.')
        web_members = {name[4:]: sha for name, sha in members.items() if name.startswith('Web/')}
        if web is not None:
            files = {path.relative_to(web).as_posix(): digest(path) for path in web.rglob('*') if path.is_file()}
            if files != web_members:
                raise ValueError('The Web directory differs from the ZIP.')
        tree = hashlib.sha256()
        for name, sha in sorted(web_members.items()):
            tree.update(name.encode('utf-8') + b'\0' + bytes.fromhex(sha))
        return {
            'archive': bundle_path.name,
            'sha256': bundle_sha,
            'bytes': bundle_path.stat().st_size,
            'members': len(names),
            'standalone': {name: members[name] for name in standalone},
            'sample': {sample: members[sample]},
            'webTreeSha256': tree.hexdigest(),
        }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('zip', type=Path)
    parser.add_argument('--approved-sha256')
    parser.add_argument('--web', type=Path)
    args = parser.parse_args()
    print(json.dumps(verify_release(args.zip, args.approved_sha256, args.web), indent=2))


if __name__ == '__main__':
    main()
