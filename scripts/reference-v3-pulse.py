"""Build a chart-independent transient diagnostic from an existing local review.
Requires numpy, scipy and ffmpeg. Only output timing data, never audio.
"""
import base64
import hashlib
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from scipy.ndimage import median_filter
from scipy.signal import correlate, find_peaks

RATE = 22050


def decode(path):
    data = subprocess.check_output(
        ["ffmpeg", "-v", "error", "-i", "-" if isinstance(path, bytes) else str(path),
         "-ac", "1", "-ar", str(RATE), "-f", "f32le", "-"],
        input=path if isinstance(path, bytes) else None,
    )
    return np.frombuffer(data, dtype="<f4")


def alignment(clip, original, start):
    lags = []
    for second in (0, 8, 17):
        source = clip[second * RATE:(second + 3) * RATE]
        at = round((start + second) * RATE)
        radius = RATE // 5
        target = original[at - radius:at + len(source) + radius]
        corr = correlate(target, source, mode="valid")
        lag = int(corr.argmax())
        assert np.corrcoef(source, target[lag:lag + len(source)])[0, 1] > .98
        lags.append(lag - radius)
    return lags


def transients(audio):
    # 32 ms Hann analysis, 2 ms hop. Timestamp a positive 8 ms log spectral
    # difference at the midpoint of its two windows. Pick local, salient peaks.
    width, hop, lag = 706, 44, 4
    frames = np.lib.stride_tricks.sliding_window_view(audio, width)[::hop]
    spectrum = np.log1p(3 * abs(np.fft.rfft(frames * np.hanning(width))))
    rise = np.maximum(spectrum[lag:] - spectrum[:-lag], 0).mean(axis=1)
    floor = median_filter(rise, 251)
    peaks, _ = find_peaks(rise, height=1.55 * floor, prominence=.65 * floor, distance=36)
    return [round((width / 2 + (i + lag / 2) * hop) * 1000 / RATE, 2) for i in peaks]


def main():
    if sys.argv[1] == '--transfer':
        # Extract cues from each window, without chart data. The chart
        # generator and this reference use the same full-song PCM bytes.
        pcm = np.frombuffer(sys.stdin.buffer.read(), dtype='<f4')
        cuts = []
        for start in (32, 64):
            audio = pcm[start * RATE:(start + 24) * RATE]
            if len(audio) < RATE:
                continue
            cuts.append(dict(start=start, samples=len(audio), targets=transients(audio)))
        print(json.dumps(cuts))
        return
    root = Path(sys.argv[1])
    page = Path(sys.argv[2]).read_text()
    review = json.JSONDecoder().raw_decode(page[page.index('{"pairs":'):])[0]
    wav = (root / 'rc-playtest/galaxy.wav').read_bytes()
    assert hashlib.sha256(wav).hexdigest() == review['hash']
    galaxy = decode(next(root.glob('*Galaxy*')))
    volatile = decode('public/winter/volatile-reaction.mp3')
    v, g = decode(base64.b64decode(review['wav'])), decode(wav)
    assert len(v) == RATE * 24
    result = dict(volatileLagSamples=alignment(v, volatile, 20),
                  galaxyLagSamples=alignment(g, galaxy, 198.8),
                  volatile=transients(v), galaxy=transients(g[round(1.2*RATE):round(21.2*RATE)]))
    if '--reserve' in sys.argv:
        result.update(volatileReserve=transients(volatile[80*RATE:104*RATE]),
                      galaxyReserve=transients(galaxy[300*RATE:320*RATE]))
    print(json.dumps(result, indent=2))


if __name__ == '__main__':
    main()
