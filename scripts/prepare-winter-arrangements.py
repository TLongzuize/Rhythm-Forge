"""Assemble local vocal call-and-response arrangements and the four-chapter encore."""
import hashlib
import json
import math
from pathlib import Path
import subprocess
import tempfile
import wave
from array import array

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'public' / 'winter'
RATE = 22050

def backing(path, genre):
    tempo = 126 if genre == 'rock' else 108
    beat = 60 / tempo
    length = int(beat * 16 * RATE)
    pcm = array('h')
    for index in range(length):
        time = index / RATE
        position = time / beat
        pulse = int(position)
        phase = (position - pulse) * beat
        root = (130.81, 174.61, 98, 130.81)[pulse // 4]
        bass = .16 * math.sin(2 * math.pi * root / 2 * time) * math.exp(-phase * 7)
        if genre == 'rock':
            chords = sum(math.tanh(2.8 * math.sin(2 * math.pi * root * interval * time))
                         for interval in (1, 1.5, 2))
            chord = .09 * chords * math.exp(-phase * 6)
            drum_freq = 68 if pulse % 2 == 0 else 153
            drums = .24 * math.sin(2 * math.pi * drum_freq * phase) * math.exp(-phase * 20)
        else:
            offbeat = max(0, phase - 2 * beat / 3)
            pluck = math.exp(-(offbeat if phase > 2 * beat / 3 else phase) * 14)
            intervals = (1, 1.25, 1.5, 1.875) if pulse // 4 != 2 else (1, 1.25, 1.5, 1.78)
            chord = .10 * sum(math.sin(2 * math.pi * root * interval * time) for interval in intervals) * pluck
            drums = .05 * math.sin(2 * math.pi * 2100 * phase) * math.exp(-phase * 28)
        fade = min(1, index / 350, (length - index) / 1400)
        pcm.append(round(max(-.95, min(.95, (bass + chord + drums) * fade)) * 32767))
    with wave.open(str(path), 'wb') as output:
        output.setparams((1, 2, RATE, 0, 'NONE', 'not compressed'))
        output.writeframes(pcm.tobytes())

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def render(identifier, title, inputs, segments, vocals, licensed_sources, artist='Rhythm Forge · arrangements'):
    dest = ASSETS / (identifier + '.mp3')
    commands = ['ffmpeg', '-v', 'error', '-y']
    filters = []
    for index, (file, start, duration, gain) in enumerate(segments):
        commands.extend(['-ss', str(start), '-t', str(duration), '-i', str(inputs[file])])
        filters.append(f'[{index}:a]aresample=44100,aformat=channel_layouts=stereo,volume={gain},'
                       f'afade=t=in:d=0.15,afade=t=out:st={duration-.2}:d=0.2[a{index}]')
    commands.extend(['-filter_complex', ';'.join(filters) + ';' + ''.join(f'[a{i}]' for i in range(len(filters)))
                     + f'concat=n={len(filters)}:v=0:a=1[audio]', '-map', '[audio]',
                     '-c:a', 'libmp3lame', '-b:a', '112k', str(dest)])
    subprocess.run(commands, check=True)
    duration = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration',
        '-of', 'default=noprint_wrappers=1:nokey=1', str(dest)], text=True))
    return {'id': identifier, 'title': title, 'artist': artist, 'file': dest.name,
            'durationSeconds': duration, 'vocals': vocals, 'sourcePage': licensed_sources[0]['sourcePage'],
            'sourceRecording': licensed_sources[0]['sourceRecording'], 'license': 'https://creativecommons.org/licenses/by/4.0/',
            'sourceTracks': [{'title': item['title'], 'artist': item['artist'], 'sourcePage': item['sourcePage'],
                'license': item['license'], 'sha256': item['sha256']} for item in licensed_sources],
            'sha256': digest(dest), 'bundledEncoding': 'MP3 112 kbps, original arrangement or credited excerpt medley'}

with tempfile.TemporaryDirectory(prefix='rf-winter-arrange-') as temp:
    manifest = ASSETS / 'recordings.json'
    old = json.loads(manifest.read_text())
    sources = {item['file']: item for item in old}
    inputs = {key: ASSETS / key for key in sources}
    voice = 'silent-night-vocal.mp3'
    added = []
    for genre in ('rock', 'swing'):
        key = genre + '.wav'
        inputs[key] = Path(temp) / key
        backing(inputs[key], genre)
        length = 7.57 if genre == 'rock' else 8.88
        added.append(render('silent-night-' + genre, 'Silent Night · ' + genre.title(), inputs,
            [(key, 0, length, 1.25), (voice, 0, 8.8, 1.05), (key, 0, length, 1.25),
             (voice, 8.8, 8.93, 1.05), (key, 0, length, 1.25),
             (voice, 17.73, 17.85, 1.05), (key, 0, length, 1.25)], True, [sources[voice]]))
    excerpts = [('jingle-bells.mp3', 6, 12, .87), ('deck-the-halls.mp3', 15, 13, .85),
                (voice, 0, 8.8, 1.16), ('tuba-plum.mp3', 12, 14, .89)]
    added.append(render('aurora-medley', 'Four Lights Encore', inputs, excerpts, True,
        [sources[file] for file, *_ in excerpts]))
    radio = Path(temp) / 'first-voice.wav'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', '53.2', '-t', '53',
        '-i', str(inputs[voice]), '-af', 'highpass=f=370,lowpass=f=2600,acompressor', str(radio)], check=True)
    inputs['radio'] = radio
    added.append(render('first-voice', 'Silent Night · The First Voice', inputs,
        [('radio', 0, 53, 1.3)], True, [sources[voice]]))
    new_files = {item['file'] for item in added}
    manifest.write_text(json.dumps([item for item in old if item['file'] not in new_files] + added,
        ensure_ascii=False, indent=2) + '\n')
    print('\n'.join(f"{item['id']} {item['durationSeconds']:.2f}s {item['sha256']}" for item in added))
