"""Measure PCM delays independently of any chart. Private scratch directory only."""
import argparse
import json
from pathlib import Path
import numpy as np


def offsets(source, decoded):
    # Use identifiable blocks throughout the song. Remove the energy bias of
    # unnormalised correlation; no onset label or chart timing participates.
    best = []
    for fraction in [.14, .34, .56, .74, .90]:
        at = int(len(source) * fraction)
        radius = 2700
        x = source[at:at + 8192].astype(float)
        y = decoded[at-radius:at+radius+len(x)].astype(float)
        if len(y) < 2 * radius + len(x) or np.dot(x, x) < 1e-8:
            continue
        n = 2 ** ((len(x) + len(y) - 1).bit_length())
        xy = np.fft.irfft(np.fft.rfft(y, n) * np.fft.rfft(x[::-1], n), n)[len(x)-1:len(y)]
        sums = np.r_[0, np.cumsum(y*y)]
        norm = np.sqrt(np.dot(x, x) * np.maximum(1e-16, sums[len(x):] - sums[:-len(x)]))
        rho = xy / norm
        i = int(np.argmax(rho))
        if rho[i] > 0:
            z = y[i:i+len(x)]
            best.append([i-radius, round(float(rho[i]), 8), round(float(np.sum(x*z)/np.sum(z*z)), 7)])
    shifts = [point[0] for point in best]
    if len(best) < 3 or max(shifts) - min(shifts) > 2 or np.median([p[1] for p in best]) < .8:
        raise ValueError(f'Uncertain audio origin. Inspect the raw PCM. {best}')
    return dict(points=best, shift=float(np.median(shifts)), frames=len(decoded), original=len(source))


def read(path):
    return np.memmap(path, mode='r', dtype='<f4')


def main(root):
    output = {}
    for path in sorted(root.glob('*-ff-*.f32')):
        song, _, rate = path.stem.rsplit('-', 2)
        source = read(path)
        for engine in ['chromium', 'firefox', 'webkit']:
            key = f'{song}-{engine}-{rate}'
            values = offsets(source, read(root / (key + '.f32')))
            output[key] = values
            print(key, values['shift'], [p[1] for p in values['points']])
    if not output:
        raise ValueError('No FFmpeg captures')
    (root / 'offsets.json').write_text(json.dumps(output, indent=2))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory', type=Path)
    main(parser.parse_args().directory)
