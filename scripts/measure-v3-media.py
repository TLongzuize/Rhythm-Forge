"""Check where a local HTML audio element actually plays on Linux.

Use a private PulseAudio instance with one virtual sink and no hardware.
Requires Python Playwright, scipy, numpy, ffmpeg, pulseaudio and parec.
Do not capture a user's system sink. No audio bytes leave the process tree.
"""

import argparse
import contextlib
import json
import os
from pathlib import Path
import subprocess
import tempfile
import threading
import time

import numpy as np
from playwright.sync_api import Error, sync_playwright
from scipy.signal import correlate

RATE = 44100


@contextlib.contextmanager
def sink():
    with tempfile.TemporaryDirectory() as directory:
        sock = Path(directory) / 'clock.sock'
        env = dict(os.environ, PULSE_SERVER='unix:' + str(sock))
        options = ['--dl-search-path=' + env['RF_PULSE_MODULES']] if 'RF_PULSE_MODULES' in env else []
        with subprocess.Popen([
            'pulseaudio', '-n', '--use-pid-file=no', '--daemonize=no',
            '--exit-idle-time=-1', *options,
            '--load=module-native-protocol-unix socket=' + str(sock) + ' auth-anonymous=1',
            '--load=module-null-sink sink_name=clock rate=44100'
        ], env=env) as server:
            try:
                for _ in range(200):
                    if server.poll() is not None:
                        raise RuntimeError('Private sound server stopped')
                    if sock.exists():
                        break
                    time.sleep(.025)
                else:
                    raise TimeoutError('Private sound server did not start')
                yield env
            finally:
                if server.poll() is None:
                    server.terminate()


def record(page, env):
    chunks, raw = [], bytearray()
    with subprocess.Popen([
        'parec', '--device=clock.monitor', '--rate=44100', '--channels=1',
        '--format=float32le', '--latency-msec=10'
    ], stdout=subprocess.PIPE, env=env) as reader:
        def drain():
            while data := reader.stdout.read1(8192):
                raw.extend(data)
                chunks.append((time.time_ns() / 1e6, len(raw) // 4))

        thread = threading.Thread(target=drain)
        thread.start()
        try:
            for _ in range(160):
                if chunks:
                    break
                time.sleep(.025)
            else:
                raise RuntimeError('Virtual monitor returned no samples')
            log = page.evaluate("""async () => {
                await Promise.race([a.play(), new Promise((_,fail)=>setTimeout(()=>fail(Error('play')),6000))]);
                const points=[];
                const timer=setInterval(()=>points.push([Date.now(),a.currentTime]),10);
                await new Promise(r=>setTimeout(r,2200));
                clearInterval(timer);
                a.pause();
                return points;
            }""")
            time.sleep(.25)
        finally:
            reader.terminate()
            thread.join()
    return np.frombuffer(raw, dtype='<f4'), np.asarray(chunks), np.asarray(log)


def measure(ref, samples, chunks, log):
    # Only interpret a position if the waveform is identifiable. First search
    # +/- 15 s, then the entire file at lower resolution for large excursions.
    results = []
    offsets = chunks[:, 0] - chunks[:, 1] * (1000 / RATE)
    # Longer than a repeated 250 ms riff to reduce ambiguous matches.
    width = round(.65 * RATE)
    for delta in (500, 900, 1300):
        t = log[0, 0] + delta
        start = np.median(offsets[np.abs(chunks[:, 0] - t) < 175])
        i = round((t - start) * RATE / 1000)
        x = samples[i:i + width]
        if len(x) < width or np.linalg.norm(x) < .0001:
            raise RuntimeError('No identifiable audio from browser')
        ct = np.interp(t, log[:, 0], log[:, 1])
        first = max(0, round((ct - 15) * RATE))
        last = min(len(ref), round((ct + 15) * RATE))

        def best(a, b, step=1):
            y, z = ref[a:b:step], x[::step]
            xy = correlate(y, z, 'valid')
            power = np.r_[0, np.cumsum(y.astype('d') ** 2)]
            xy /= np.linalg.norm(z) * np.sqrt(np.maximum(power[len(z):] - power[:-len(z)], 1e-9))
            return a + step * int(xy.argmax()), float(xy.max())

        pos, score = best(first, last)
        if score < .95:
            at, _ = best(0, len(ref), 6)
            second, strength = best(max(0, at - 32), min(len(ref), at + len(x) + 32))
            if strength > score:
                pos, score = second, strength
        results.append(dict(mediaSeconds=round(float(ct), 5), correlation=round(score, 4),
                            clockMinusSignalMs=round(float((ct - pos / RATE) * 1000), 2) if score >= .95 else None))
    return results


def run(path, engine, points, pcm_control=False, gapless=False):
    playback = Path('src/v3/playback.js').read_text().splitlines()
    assert playback[0].endswith("from './mp3.js';")
    source = Path('src/v3/mp3.js').read_text() + '\n'.join(playback[1:])
    data = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', str(path),
                                    '-ar', str(RATE), '-ac', '1', '-f', 'f32le', '-'])
    ref = np.frombuffer(data, '<f4')
    rows = []
    with sink() as env, sync_playwright() as pw:
        browser = getattr(pw, engine).launch(env=env, ignore_default_args=['--mute-audio'])
        try:
            for seek in points:
                # Isolate seek behavior from the live MP3 demuxer. This extra
                # diagnostic does not replace either production condition.
                for enabled in ((False, True, 'pcm-control') if pcm_control else (False, True)):
                    page = browser.new_page()
                    page.set_content('<input type="file">')
                    page.locator('input').set_input_files(path)
                    try:
                        result = page.evaluate("""async ({enabled,seek,source,gapless})=>{
                        const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
                        const {playbackCorrection,playbackWave,installPlaybackWave,
                            inspectV3Mp3,mp3Window,V3_MP3_CLOCK}=await import(url);
                        const input=document.querySelector('input').files[0];
                        const file=new Blob([await input.arrayBuffer()],{type:'audio/mpeg'});
                        const audio=await new OfflineAudioContext(1,1,22050).decodeAudioData(await file.arrayBuffer());
                        const meta=gapless && inspectV3Mp3(await file.arrayBuffer());
                        const region=gapless && mp3Window(meta,audio);
                        if(gapless && !region) throw Error('No verified MP3 window');
                        const expected=gapless ? meta.length/meta.rate : audio.duration;
                        const a=window.a=document.body.appendChild(document.createElement('audio'));
                        a.preload='auto';
                        const events=[];
                        for(const name of ['loadstart','loadedmetadata','durationchange','canplay','error','stalled','suspend','abort']){
                            a.addEventListener(name,()=>events.push([name,a.duration,a.readyState,a.error?.code]));
                        }
                        a.src=URL.createObjectURL(file);
                        const start=performance.now();
                        const signal=new AbortController().signal;
                        const wave=enabled==='pcm-control'
                            ? await playbackWave(audio,signal,region||undefined)
                            : enabled && await playbackCorrection(a,file,Math.round(expected*1000),
                                signal, fn=>fn(), gapless ? V3_MP3_CLOCK : undefined);
                        let attempts=0;
                        if(wave) await installPlaybackWave(a,wave,signal,blob=>{
                            const previous=a.src;
                            a.src=URL.createObjectURL(blob);
                            URL.revokeObjectURL(previous);
                            attempts++;
                            return a.src;
                        });
                        const ready=async()=>{
                            for(let i=0;i<240;i++){
                                if(a.currentSrc===a.src && a.readyState>=1 && a.duration>0)return;
                                await new Promise(r=>setTimeout(r,25));
                            }
                            throw Error('Missing media metadata '+JSON.stringify({
                                events, current:a.currentSrc===a.src, duration:a.duration,
                                ready:a.readyState, network:a.networkState, error:a.error?.message,
                                wave:wave?.size || 0
                            }));
                        };
                        await ready();
                        const elapsedMs=Math.round(performance.now()-start);
                        await new Promise(r=>setTimeout(r,420));
                        if(seek)await new Promise((resolve,reject)=>{
                            a.onseeked=resolve;
                            a.currentTime=seek;
                            setTimeout(()=>reject(Error('seek')),7000);
                        });
                        if(Math.abs(seek-a.currentTime)>.25) throw Error('seek to wrong time');
                        return {enabled,seek,elapsedMs,attempts,waveBytes:wave?.size||0,duration:a.duration,
                            decoded:audio.duration, expected, gapless};
                        }""", dict(enabled=enabled, seek=seek, source=source, gapless=gapless))
                        result['samples'] = measure(ref, *record(page, env))
                    except (Error, RuntimeError) as exc:
                        result = dict(seek=seek, enabled=enabled, error=str(exc).splitlines()[0])
                    page.close()
                    rows.append(result)
                    print(json.dumps(result), flush=True)
        finally:
            browser.close()
    return rows


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('engine', choices=('chromium', 'firefox', 'webkit'))
    parser.add_argument('file', type=Path)
    parser.add_argument('seconds', type=int, nargs='*', default=[0, 200, 216, 330])
    parser.add_argument('--pcm-control', action='store_true',
                        help='Also play the decoded 22050 Hz PCM as WAV for comparison')
    parser.add_argument('--gapless', action='store_true',
                        help='Use the verified MPEG clock for the V3 arm and PCM control')
    args = parser.parse_args()
    rows = run(args.file, args.engine, args.seconds, args.pcm_control, args.gapless)
    if any(row['enabled'] and ('error' in row or abs(row['duration']-row['expected']) > (.003 if args.gapless else .15) or
           any(s['clockMinusSignalMs'] is None or abs(s['clockMinusSignalMs']) > 100 for s in row['samples']))
           for row in rows):
        raise SystemExit('Failed to verify playback within 100 ms on the virtual sink')
