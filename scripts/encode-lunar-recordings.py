"""Encode the full, licensed recordings to the release's bounded MP3 format."""
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from pathlib import Path
import json
import subprocess
import sys

root = Path(sys.argv[1]).resolve()
provenance = root / 'recordings.json'
rows = json.loads(provenance.read_text())
if len(rows) != 15:
    raise SystemExit('15 cleared originals are required.')
sources = root / 'recording-source'
dest = root / 'audio-release'
dest.mkdir(exist_ok=True)


def encode(row):
    slug = row['id']
    source = sources / (slug + '.mp3')
    data = source.read_bytes()
    if sha256(data).hexdigest() != row['sha256']:
        raise ValueError(f'Original recording checksum changed for {slug}.')
    output = dest / (slug + '.mp3')
    subprocess.run([
        'ffmpeg','-nostdin','-v','error','-y','-i',str(source),'-map','0:a:0','-map_metadata','-1',
        '-c:a','libmp3lame','-b:a','192k','-id3v2_version','3','-write_xing','1',str(output),
    ], check=True)
    encoded = output.read_bytes()
    row['distributedSha256'] = sha256(encoded).hexdigest()
    row['distributedBytes'] = len(encoded)
    row['modifications'] = 'Complete original performance re-encoded to 192 kbps MP3. No musical edits.'
    return row


with ThreadPoolExecutor(max_workers=3) as executor:
    prepared = list(executor.map(encode, rows))
if sum(row['distributedBytes'] for row in prepared) > 108 * 1024 * 1024:
    raise SystemExit('Recordings leave insufficient room for validated charts and artwork.')
provenance.write_text(json.dumps(prepared,ensure_ascii=False,indent=2)+'\n')
print(sum(row['distributedBytes'] for row in prepared), 'bytes of encoded recordings')
