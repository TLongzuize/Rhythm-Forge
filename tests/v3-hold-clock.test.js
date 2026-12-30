import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { judgeDelta } from '../src/core.js';
import { planReplay } from '../src/autoplay.js';

const app = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
const slice = (a, b) => app.slice(app.indexOf(a), app.indexOf(b, app.indexOf(a)));
const note = { id: 'ln', timeMs: 1000, endTimeMs: 2000, lane: 1, type: 'hold' };

// Exercise the same release, draw and replay paths with a scripted song clock.
function session(engine = 'rf-v3') {
  const events = [];
  const hold = { note, startedAt: 1000, lastHeldAt: 1000, lane: 1, position: 1 };
  const game = {
    chart: { generator: { engine } }, counts: {}, combo: 0, maxCombo: 0,
    activeHolds: new Map([[note.id, hold]]), tailJudged: new Set(), fallenHolds: new Set(),
    pointerLanes: new Set([1]), pressed: new Map(), silentSpectator: true,
  };
  const env = {
    game, events, hold, judgeDelta, state: { screen: 'game' }, audio: {}, lead: {},
    applyHealth() {}, recordGamePress() {}, songMs: () => env.now, inputSongMs: e => e.timeStamp,
    recordPerformanceEvent(n, noteType, judgement, hitErrorMs, actualTimeMs) {
      events.push({ noteId: n.id, noteType, judgement, hitErrorMs, actualTimeMs });
    },
  };
  runInNewContext([
    slice('function isLaneHeld(', 'function wardenControl('),
    slice('function completeHold(', 'function advanceAutoplay('),
    slice('function pressGameLane(', "window.addEventListener('keyup'"),
  ].join('\n'), env);
  env.draw = ms => { env.now = ms; env.updateActiveHolds(ms); };
  env.up = ms => { game.pointerLanes.clear(); env.releaseHoldsForLane(1, { timeStamp: ms }); };
  env.down = ms => { game.pointerLanes.add(1); env.pressGameLane({ lane: 1, position: 1, now: ms }); };
  return env;
}

test('V3 scores a continuously held tail once at its boundary, even after a long frame', () => {
  for (const delay of [0, 16, 80, 255]) {
    const s = session();
    s.draw(1985);
    assert.equal(s.events.length, 0);
    s.draw(2000 + delay);
    s.up(2290);
    s.draw(2300);
    assert.equal(s.events.length, 1);
    const [event] = s.events;
    assert.equal(event.hitErrorMs, 0);
    assert.equal(event.judgement, 'marvelous');
    const [action] = planReplay([note], s.events, { start: 0, end: 3000 });
    assert.equal(action.time, 2000);
    assert.equal(action.delta, 0);
    assert(action.tail);
  }
});

test('V3 release before the next frame retains early errors and credits a completed hold', () => {
  for (const when of [1830, 1940, 1989, 2000, 2255]) {
    const s = session();
    s.draw(1700);
    s.up(when);
    s.draw(2260);
    assert.equal(s.events[0].actualTimeMs, Math.min(when, 2000));
    assert.equal(s.events[0].judgement, judgeDelta(Math.min(when - 2000, 0)));
  }
});

test('V3 regrab grace starts on release and expires even without an intervening draw', () => {
  for (const elapsed of [144, 145, 146, 320]) {
    const s = session();
    s.draw(1300);
    s.up(1700);
    if (elapsed <= 145) s.draw(1710);
    s.down(1700 + elapsed);
    s.draw(2020);
    assert.equal(s.events.length, 1);
    assert.equal(s.events[0].judgement, elapsed <= 145 ? 'marvelous' : 'miss');
  }
});

test('late V3 regrab after pause cannot earn an earlier tail timestamp', () => {
  const s = session();
  s.hold.awaitingRegrab = true;
  s.hold.lastHeldAt = 1980;
  s.down(2075);
  s.draw(2095);
  assert.equal(s.events[0].actualTimeMs, 2075);
  assert.equal(s.events[0].judgement, 'great');
});

test('legacy draws and recorded replay judgements preserve their original clocks', () => {
  for (const engine of ['rf-v1', 'rf-v2', null]) {
    const s = session(engine);
    s.draw(1985);
    assert.equal(s.events[0].actualTimeMs, 1985);
  }
  const r = session();
  r.game.autoplay = { replay: true };
  r.hold.releasedAt = 2090;
  r.completeHold(note.id, 'perfect');
  assert.equal(r.events[0].actualTimeMs, 2090);
  assert.equal(r.events[0].judgement, 'perfect');
});
