import { copyFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { buildRfPack } from './rfpack.mjs';

const sampleRate = 24_000;
const seconds = 24;
const stepMs = 250;
const leadInMs = 1000;
const pattern = [
  [0], [], [2], [1], [3], [], [1, 2], [], [0], [1], [3], [], [2], [], [0, 3], [],
  [1], [], [0], [2], [3], [1], [0], [], [2, 3], [], [0], [3], [2], [], [0, 1], [],
];
const pitches = [146.83, 174.61, 220, 261.63];
const frames = new Float32Array(sampleRate * seconds);
const notes = [];
for (let step = 0, at = leadInMs; at < 23_000; step++, at += stepMs) {
  for (const lane of pattern[step % pattern.length]) {
    const id = 'signal-' + notes.length;
    const hold = step % 16 === 14;
    notes.push(hold ? { id, timeMs: at, lane, type: 'hold', endTimeMs: at + stepMs } : { id, timeMs: at, lane, type: 'tap' });
    const length = hold ? .27 : .18;
    const start = at * sampleRate / 1000;
    for (let frame = 0; frame < sampleRate * length; frame++) {
      const t = frame / sampleRate, phase = 2 * Math.PI * pitches[lane] * t;
      const envelope = Math.min(1, t * 160, (length - t) * 45);
      frames[start + frame] += envelope * (.17 * Math.sin(phase) + .06 * Math.sin(2 * phase) + .035 * Math.sin(3 * phase));
    }
  }
}
const pcm = Buffer.alloc(44 + frames.length * 2);
pcm.write('RIFF', 0);
pcm.writeUInt32LE(pcm.length - 8, 4);
pcm.write('WAVEfmt ', 8);
pcm.writeUInt32LE(16, 16);
pcm.writeUInt16LE(1, 20);
pcm.writeUInt16LE(1, 22);
pcm.writeUInt32LE(sampleRate, 24);
pcm.writeUInt32LE(sampleRate * 2, 28);
pcm.writeUInt16LE(2, 32);
pcm.writeUInt16LE(16, 34);
pcm.write('data', 36);
pcm.writeUInt32LE(pcm.length - 44, 40);
for (let i = 0; i < frames.length; i++) pcm.writeInt16LE(Math.round(frames[i] * 32767), 44 + 2 * i);

const destination = resolve(process.argv[2] ?? 'artifacts/v0.5.0/First-Signal.rfpack');
const source = await mkdtemp(join(tmpdir(), 'rf-first-signal-'));
try {
  await mkdir(join(source, 'audio'));
  await mkdir(join(source, 'charts'));
  await copyFile(new URL('../sdk/first-signal/manifest.json', import.meta.url), join(source, 'manifest.json'));
  await writeFile(join(source, 'audio/first-signal.wav'), pcm);
  await writeFile(join(source, 'charts/signal-normal.json'), JSON.stringify({
    schemaVersion: 1, metadata: { audioDurationMs: seconds * 1000, bpm: 120, offsetMs: leadInMs, difficultyRating: 3 }, notes,
  }, null, 2) + '\n');
  if (process.argv[3]) {
    const template = resolve(process.argv[3]);
    await mkdir(join(template, 'audio'), { recursive: true });
    await mkdir(join(template, 'charts'), { recursive: true });
    for (const file of ['manifest.json', 'charts/signal-normal.json', 'audio/first-signal.wav']) {
      await copyFile(join(source, file), join(template, file));
    }
  }
  const { archive, result } = await buildRfPack(source);
  await mkdir(dirname(destination), { recursive: true });
  await writeFile(destination, new Uint8Array(await archive.arrayBuffer()));
  console.log(`${result.manifest.name} · ${notes.length} notes · ${archive.size} bytes · ${destination}`);
} finally {
  await rm(source, { recursive: true, force: true });
}
