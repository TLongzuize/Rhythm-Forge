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
import sys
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


def clock_source():
    # Execute the app clock twice against the same media element. The legacy
    # reader is a counterfactual, not a separate V2 chart or audio decode.
    app = Path('src/app.js').read_text()
    clock = app[app.index('const clk='):app.index('function updateSkip(')]
    return Path('src/playback-session.js').read_text() + """
export function reader(audio, context, engine) {
    const game={chart:{generator:{engine}}, playback:{}, settings:{offset:0}, chartOffset:0};
    const lead={on:false}, state={screen:'probe'};
    const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
    """ + clock + """
    latCtx=context;
    resetClock();
    return songMs;
}
"""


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
            # Keep the sampling interval inside the page. A JSHandle round trip
            # can stall on Firefox. Send a single numeric result over the page
            # event channel so the host deadline is independent of page timers.
            prefix = 'RF_CLOCK '
            with page.expect_console_message(lambda m: m.text.startswith(prefix), timeout=9_000) as done:
                page.evaluate("""() => {
                    const send = data => console.log('RF_CLOCK ' + JSON.stringify(data));
                    const fail = () => send({error:'play'});
                    const deadline = setTimeout(fail, 6000);
                    a.play().then(() => {
                        clearTimeout(deadline);
                        const points = [], read = window.clockReaders?.();
                        const timer = setInterval(() =>
                            points.push([Date.now(), a.currentTime, a.readyState, ...(read?.() || [])]), 10);
                        setTimeout(() => {
                            clearInterval(timer);
                            a.pause();
                            send(points);
                        }, 2200);
                    }, fail);
                }""")
            try:
                log = json.loads(done.value.text[len(prefix):])
            except ValueError as exc:
                raise RuntimeError('Incomplete clock message') from exc
            if not isinstance(log, list):
                raise RuntimeError('Media playback failed or did not start within six seconds')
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
        nearby = offsets[np.abs(chunks[:, 0] - t) < 175]
        if not len(nearby):
            raise RuntimeError('No monitor timestamps near the measurement window')
        start = np.median(nearby)
        i = round((t - start) * RATE / 1000)
        x = samples[i:i + width]
        if i < 0 or len(x) < width or np.linalg.norm(x) < .0001:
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
        def error(ms):
            return round(float(ms - pos * 1000 / RATE), 2) if score >= .95 else None

        # Silence and scheduling gaps are diagnostics only. They cannot
        # rescue a weak match or distinguish real rests from underruns.
        nonzero = np.flatnonzero(x)
        longest = np.diff(np.r_[-1, nonzero, len(x)]).max() - 1
        row = dict(mediaSeconds=round(float(ct), 5), correlation=round(score, 4),
                   clockMinusSignalMs=error(ct * 1000), zeroRunMs=round(float(longest * 1000 / RATE), 2))
        if log.shape[1] == 6:
            legacy, v3, latency = [np.interp(t, log[:, 0], col) for col in log[:, 3:].T]
            row.update(legacyMinusSignalMs=error(legacy), v3MinusSignalMs=error(v3),
                       contextLatencyMs=round(float(latency), 2))
        results.append(row)
    return results


def run(path, engine, points, pcm_control=False, gapless=False, game_clock=False, production_only=False, trace=False, pcm_rate=None):
    playback = Path('src/v3/playback.js').read_text().splitlines()
    assert playback[0].endswith("from './mp3.js';")
    source = Path('src/v3/mp3.js').read_text() + '\n'.join(playback[1:])
    if game_clock:
        source += '\n' + clock_source()
    # Leave the next row of a shell-driven input list untouched.
    data = subprocess.check_output(['ffmpeg', '-nostdin', '-v', 'error', '-i', str(path),
                                    '-ar', str(RATE), '-ac', '1', '-f', 'f32le', '-'])
    ref = np.frombuffer(data, '<f4')
    rows = []
    with sink() as env, sync_playwright() as pw:
        browser = getattr(pw, engine).launch(env=env, ignore_default_args=['--mute-audio'])
        try:
            for seek in points:
                # Isolate seek behavior from the live MP3 demuxer. This extra
                # diagnostic does not replace either production condition.
                arms = (False, True, 'pcm-control') if pcm_control else (False, True)
                if pcm_rate:
                    arms = ('pcm-control',)
                elif production_only:
                    arms = (True,)
                for enabled in arms:
                    page = browser.new_page()
                    page.set_content('<input type="file">')
                    page.locator('input').set_input_files(path)
                    try:
                        result = page.evaluate("""async ({enabled,seek,source,gapless,rate})=>{
                        const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
                        const {reader,playbackCorrection,playbackWave,installPlaybackWave,
                            inspectV3Mp3,mp3Window,V3_MP3_CLOCK}=await import(url);
                        const input=document.querySelector('input').files[0];
                        const file=new Blob([await input.arrayBuffer()],{type:'audio/mpeg'});
                        const audio=await new OfflineAudioContext(1,1,rate).decodeAudioData(await file.arrayBuffer());
                        const meta=gapless && inspectV3Mp3(await file.arrayBuffer());
                        const region=gapless && mp3Window(meta,audio);
                        if(gapless && !region) throw Error('No verified MP3 window');
                        const expected=gapless ? meta.length/meta.rate : audio.duration;
                        const a=window.a=document.body.appendChild(document.createElement('audio'));
                        if(reader){
                            const ctx=new AudioContext({latencyHint:'interactive'});
                            ctx.resume();
                            window.clockReaders=()=>{
                                const legacy=reader(a,ctx,'rf-v2'), v3=reader(a,ctx,'rf-v3');
                                return ()=>[legacy(),v3(),1000*((ctx.baseLatency||0)+(ctx.outputLatency||0))];
                            };
                        }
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
                                signal, fn=>fn(), gapless ? V3_MP3_CLOCK : undefined, seek > 0);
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
                        }""", dict(enabled=enabled, seek=seek, source=source, gapless=gapless, rate=pcm_rate or 22050))
                        if pcm_rate:
                            result["pcmRate"] = pcm_rate
                        samples, chunks, log = record(page, env)
                        if len(log) < 2 or log[-1, 0] - log[0, 0] < 1300:
                            raise RuntimeError('Insufficient clock samples')
                        result['maxMonitorGapMs'] = round(float(np.diff(chunks[:, 0]).max()), 2)
                        result['maxTickGapMs'] = round(float(np.diff(log[:, 0]).max()), 2)
                        result['samples'] = measure(ref, samples, chunks, log)
                        if trace:
                            result['frames'] = [[int(t - log[0, 0]), round(float((ct - seek) * 1000), 3), int(ready)]
                                                for t, ct, ready in log[:, :3]]
                    except (Error, RuntimeError) as exc:
                        result = dict(seek=seek, enabled=enabled, error=str(exc).splitlines()[0])
                    page.close()
                    rows.append(result)
                    print(json.dumps(result), flush=True)
        finally:
            browser.close()
    return rows


def isolated_seeks(args):
    # A browser or the driver transport itself can hang outside any JS timer.
    # Bound the entire process group for each seek (GNU timeout).
    # Never replace or retry an unsuccessful observation with a passing one.
    flags = [flag for flag, enabled in (('--gapless', args.gapless),
                                       ('--game-clock', args.game_clock),
                                       ('--trace', args.trace)) if enabled]
    mode = ['--pcm-only', str(args.pcm_only)] if args.pcm_only else ['--production-only']
    branch = 'pcm-control' if args.pcm_only else True
    failed = False
    for seek in args.seconds:
        probe = subprocess.run([
            'timeout', '--kill-after=3s', '45s', sys.executable, __file__,
            args.engine, str(args.file), str(seek), *mode, *flags
        ], stdout=subprocess.PIPE, text=True)
        try:
            row = json.loads(probe.stdout)
            if not isinstance(row, dict) or row.get('seek') != seek or row.get('enabled') != branch:
                raise ValueError
        except ValueError:
            row = dict(enabled=branch, seek=seek, error='Missing or invalid probe result')
        if probe.returncode:
            row['exitCode'] = probe.returncode
            # Code 1 with a valid row is also used for low correlation.
            if probe.returncode != 1:
                row['error'] = f'Isolated seek exited with code {probe.returncode}'
        print(json.dumps(row), flush=True)
        failed |= bool(probe.returncode or 'error' in row or len(row.get('samples', [])) != 3)
    return int(failed)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('engine', choices=('chromium', 'firefox', 'webkit'))
    parser.add_argument('file', type=Path)
    parser.add_argument('seconds', type=int, nargs='*', default=[0, 200, 216, 330])
    parser.add_argument('--trace', action='store_true',
                        help='Include numeric [elapsedMs, positionFromSeekMs, readyState] reads, no audio')
    parser.add_argument('--game-clock', action='store_true',
                        help='Compare legacy and V3 songMs at zero offset on the same playback')
    arms = parser.add_mutually_exclusive_group()
    arms.add_argument('--production-only', action='store_true', help='Only measure the production playback path')
    arms.add_argument('--pcm-control', action='store_true',
                      help='Also play the decoded 22050 Hz PCM as WAV for comparison')
    arms.add_argument('--pcm-only', type=int, choices=(22050, 44100, 48000),
                      help='Measure only a temporary WAV at the specified rate, bypassing the runtime choice')
    parser.add_argument('--gapless', action='store_true',
                        help='Use the verified MPEG clock for the V3 arm and PCM control')
    parser.add_argument('--isolate-seeks', action='store_true',
                        help='Start a fresh browser and sink for each single-arm seek, with a 45 s process limit')
    args = parser.parse_args()
    if args.isolate_seeks:
        if not (args.production_only or args.pcm_only):
            parser.error('--isolate-seeks requires --production-only or --pcm-only')
        raise SystemExit(isolated_seeks(args))
    rows = run(args.file, args.engine, args.seconds, args.pcm_control, args.gapless,
               args.game_clock, args.production_only, args.trace, args.pcm_only)
    if any(row['enabled'] and ('error' in row or abs(row['duration']-row['expected']) > (.003 if args.gapless else .15) or
           any(s['clockMinusSignalMs'] is None or abs(s['clockMinusSignalMs']) > 100 or
               (args.game_clock and (s.get('v3MinusSignalMs') is None or abs(s['v3MinusSignalMs']) > 100))
               for s in row['samples']))
           for row in rows):
        raise SystemExit('Failed to verify playback within 100 ms on the virtual sink')
