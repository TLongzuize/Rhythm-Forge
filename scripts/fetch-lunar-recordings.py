"""Retrieve the specific CC BY 4.0 recordings from their artist pages."""
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from html.parser import HTMLParser
from pathlib import Path
import json
import subprocess
import sys
from urllib.parse import urljoin, urlparse

ROOT = Path(__file__).resolve().parents[1]
TRACKS = ROOT / 'content/lunar-forge-2027/tracks.json'
LICENSE = 'https://creativecommons.org/licenses/by/4.0/'
DOMAINS = {'www.scottbuckley.com.au', 'www.silvermansound.com', 'neonhusky.dev'}


class ArtistPage(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []

    def handle_starttag(self, tag, attributes):
        if tag == 'a' and (link := dict(attributes).get('href')):
            self.links.append(link)


def request(url):
    return subprocess.check_output([
        'curl', '--fail', '--silent', '--show-error', '--location', '--proto', '=https',
        '--max-time', '90', '--retry', '2', url,
    ])


def fetch(track, output):
    slug, title, original, artist, source, _, reason = track
    html = request(source).decode('utf-8')
    if 'creativecommons.org/licenses/by/4.0' not in html.lower() or original.lower() not in html.lower():
        raise ValueError(f'The artist page did not substantiate the recording and CC BY 4.0: {source}')
    page = ArtistPage()
    page.feed(html)
    links = [urljoin(source, value) for value in page.links]
    if artist == 'Neon Husky':
        expected = original.lower().replace(' ', '-')
        links = [link for link in links if expected in link]
    links = [link for link in dict.fromkeys(links)
             if urlparse(link).hostname in DOMAINS and urlparse(link).path.lower().endswith('.mp3')]
    if not links:
        raise ValueError(f'There is no official MP3 download for {original}')
    download = urlparse(links[0])._replace(scheme='https').geturl()
    data = request(download)
    if len(data) < 64_000 or len(data) > 32 * 1024 * 1024:
        raise ValueError(f'Unexpected recording size for {original}: {len(data)}')
    path = output / 'audio' / f'{slug}.mp3'
    path.write_bytes(data)
    duration = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration',
                                             '-of', 'default=nw=1:nk=1', str(path)]).strip())
    print(f'{title}: {original} ({duration:.2f}s) · CC BY 4.0', flush=True)
    return {'id': slug, 'title': title, 'recording': original, 'artist': artist, 'source': source,
            'download': download, 'license': LICENSE, 'sha256': sha256(data).hexdigest(), 'bytes': len(data),
            'durationSeconds': duration, 'placement': reason, 'modifications': 'Original audio bytes retained.'}


if __name__ == '__main__':
    dest = Path(sys.argv[1]).resolve()
    (dest / 'audio').mkdir(parents=True, exist_ok=True)
    tracks = json.loads(TRACKS.read_text())
    records = []
    failures = []
    with ThreadPoolExecutor(max_workers=5) as executor:
        futures = [executor.submit(fetch, track, dest) for track in tracks]
        for track, future in zip(tracks, futures):
            try:
                records.append(future.result())
            except (OSError, ValueError, subprocess.SubprocessError) as error:
                failures.append({'id': track[0], 'title': track[1], 'blocked': str(error)})
    (dest / 'recordings.json').write_text(json.dumps(records, ensure_ascii=False, indent=2) + '\n')
    if failures:
        (dest / 'recordings-blocked.json').write_text(json.dumps(failures, ensure_ascii=False, indent=2) + '\n')
        for row in failures:
            print(f"BLOCKED {row['title']}: {row['blocked']}", file=sys.stderr)
        sys.exit(1)
    if len({row['sha256'] for row in records}) != 15:
        sys.exit('The event must contain 15 distinct recordings.')
