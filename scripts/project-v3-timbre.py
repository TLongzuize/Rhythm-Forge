"""Select proposed attacks with similar nearby octave-band changes, without labels.

Usage: python3 scripts/project-v3-timbre.py AUDIO > timbre.json
Needs numpy and ffmpeg only in the offline research environment.
"""
from bisect import bisect_left
from functools import lru_cache
import hashlib
import json
from pathlib import Path
import subprocess
import sys

import numpy as np


ROOT = Path('benchmarks/v3-bound')
RATE = 22050
WIDTH = round(0.032 * RATE)
WINDOW = np.hanning(WIDTH)
EDGES = np.searchsorted(np.fft.rfftfreq(WIDTH, 1/RATE), 40 * 2**np.arange(8))


def magnitudes(frame):
    return np.add.reduceat(np.abs(np.fft.rfft(frame * WINDOW)), EDGES)


def select(pcm, heads, proposals):
    @lru_cache(maxsize=None)
    def signature(t):
        index = round(t * RATE / 1000)
        if index < WIDTH or index + WIDTH > len(pcm):
            return None
        diff = magnitudes(pcm[index:index+WIDTH]) - magnitudes(pcm[index-WIDTH:index])
        return np.maximum(diff, 0)

    def similar(x, y):
        if x is None or y is None:
            return False
        a, b = np.linalg.norm(x), np.linalg.norm(y)
        return a > 0 and 0.5*a <= b <= 2*a and x @ y >= 0.90 * a * b

    def matches(t, step):
        for multiplier in (1, 2, 4, 8):
            center = t + multiplier * step
            k = bisect_left(heads, center - 20)
            while k < len(heads) and heads[k] <= center + 20:
                if similar(signature(t), signature(heads[k])):
                    return True
                k += 1
        return False

    selected = {'either': [], 'bilateral': []}
    for t in proposals:
        i = bisect_left(heads, t)
        assert 0 < i < len(heads) and heads[i] != t
        step = (heads[i] - heads[i-1]) / 2
        left, right = matches(t, -step), matches(t, step)
        if left or right:
            selected['either'].append(t)
        if left and right:
            selected['bilateral'].append(t)
    return selected


def sha(data):
    return hashlib.sha256(data).hexdigest()


def main(folder):
    files = {sha(p.read_bytes()): p for d in [Path('public/winter'), folder] for p in d.glob('*.mp3')}
    output = json.loads((ROOT/'proposals.json').read_text())
    for name, entry in output.items():
        base = json.loads((ROOT/'outputs'/(name+'.json')).read_text())
        assert entry['source'] == base['source'] and entry['pcm'] == base['pcm']
        if any(a['transient'] for a in entry['arms']):
            raw = subprocess.check_output([
                'ffmpeg', '-v', 'error', '-i', files[entry['source']],
                '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-',
            ])
            assert sha(raw) == entry['pcm']
            pcm = np.frombuffer(raw, '<f4')
        else:
            pcm = np.empty(0)
        for k, difficulty in enumerate(['hard', 'expert']):
            chart = next(c for c in base['charts'] if c['revision'] == 'strike-2'
                         and c['difficulty'] == difficulty)
            entry['arms'][k] = select(pcm, chart['heads'], entry['arms'][k]['transient'])
    print(json.dumps(output, separators=(',', ':')))


if __name__ == '__main__':
    main(Path(sys.argv[1]))
