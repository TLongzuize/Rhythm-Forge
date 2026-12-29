"""Prepare independent research references for V3 accent transfer.

Use the regular test Python for flux, and the optional research environment
for networks. Never needs a chart. The output contains no audio samples.
"""
import argparse
import hashlib
import json
from pathlib import Path
from runpy import run_path
import subprocess
import numpy as np

songs = ['volatile-reaction', 'deck-the-halls', 'hall-of-the-mountain-king',
         'holiday-weasel', 'mary-christmas', 'the-snow-queen', 'up-on-a-housetop']
private = {'galaxy': '*Galaxy_Collapse*', 'unity': '*Unity*', 'mutilator': '*MUTILATOR*',
           'sigma': '*Sigma Boy*', 'phut': '*2 Phut Hon*', 'homage': 'HOMAGE*', 'malvado': 'MALVADO*'}


def settings():
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('kind', choices=['flux', 'network'])
    args.add_argument('destination', type=Path)
    args.add_argument('--audio', type=Path)
    args.add_argument('--timing-reserve', action='store_true')
    args.add_argument('--bounded-reserve', action='store_true')
    args.add_argument('--lunar-reserve', action='store_true')
    args.add_argument('--focus-reserve', action='store_true')
    return args.parse_args()


def main():
    args = settings()
    args.destination.mkdir(exist_ok=True, parents=True)
    titles = ['carol-of-the-bells', 'frozen-star', 'krampus-workshop', 'march-of-the-spoons',
              'the-ice-giants', 'village-consort'] if args.timing_reserve else songs
    if args.bounded_reserve:
        titles = ['jingle-calm', 'little-town', 'silent-night', 'the-machine-thinks', 'we-wish-you']
    paths = {name: Path('public/winter', name + '.mp3') for name in titles}
    if args.lunar_reserve:
        titles = ['drums-wake-the-city', 'hollow-lan', 'lionheart-parade', 'mirror-current', 'the-first-dawn']
        paths = {name: Path('content/lunar-forge-2027/audio', name + '.mp3') for name in titles}
    if args.focus_reserve:
        paths = {name: Path('public/winter', name + '.mp3') for name in
                 ['mega-hyper-ultrastorm', 'reawakening', 'sugar-plum']}
        paths.update({name: Path('content/lunar-forge-2027/audio', name + '.mp3') for name in
                      ['eight-beats-to-midnight', 'the-unstruck-bell', 'river-of-lanterns']})
    if args.audio:
        for name, pattern in private.items():
            file, = args.audio.glob(pattern + '.mp3')
            paths[name] = file
    network = args.kind == 'network'
    if network:
        from madmom.audio.signal import Signal
        from madmom.features.onsets import CNNOnsetProcessor, RNNOnsetProcessor, OnsetPeakPickingProcessor
        models = [RNNOnsetProcessor(), CNNOnsetProcessor()]
        picker = OnsetPeakPickingProcessor(threshold=0.5, pre_max=.03, post_max=.03, combine=.035, fps=100)
    else:
        transients = run_path('scripts/reference-v3-pulse.py')['transients']
    rate, form, dtype = (44100, 's16le', '<i2') if network else (22050, 'f32le', '<f4')
    for name, file in paths.items():
        raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', str(file),
                                       '-ac', '1', '-ar', str(rate), '-f', form, '-'])
        x = np.frombuffer(raw, dtype=dtype)
        cuts = []
        for start in range(0, len(x) // rate + (len(x) % rate != 0), 24):
            left = max(0, start - 1)
            clip = x[left * rate:(start + 25) * rate]
            if network:
                signal = Signal(clip, sample_rate=rate)
                a, b = [[round(t*1000) + (left-start)*1000 for t in picker(model(signal))
                         if start <= t+left < start+24] for model in models]
                pairs = sorted((abs(i-j), i, j) for i in a for j in b if abs(i-j) <= 20)
                used_a, used_b, joint = set(), set(), []
                for _, i, j in pairs:
                    if i not in used_a and j not in used_b:
                        used_a.add(i)
                        used_b.add(j)
                        joint.append((i+j)/2)
                cuts.append(sorted(joint))
            else:
                shift = (start-left)*1000
                cuts.append([round(t-shift, 2) for t in transients(clip) if shift <= t < shift+24000])
        row = dict(source=hashlib.sha256(file.read_bytes()).hexdigest(),
                   pcm=hashlib.sha256(raw).hexdigest(), cuts=cuts)
        (args.destination / (name + '.' + args.kind + '.json')).write_text(
            json.dumps(row, separators=(',', ':')) + '\n')
        print(args.kind, name, len(cuts), flush=True)


if __name__ == '__main__':
    main()
