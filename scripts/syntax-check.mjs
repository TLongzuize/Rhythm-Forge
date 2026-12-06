import { readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
const files = ['rf-offline.js', ...['src', 'src/v3', 'src/packs', 'src/lunar'].flatMap(dir => readdirSync(dir)
  .filter(name => name.endsWith('.js')).map(name => dir + '/' + name)), ...process.argv.slice(2)];
let failed = false;
for (const file of files) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) { failed = true; process.stderr.write(`${file}:\n${result.stderr}`); }
  else process.stdout.write(`syntax ok: ${file}\n`);
}
if (failed) process.exitCode = 1;
