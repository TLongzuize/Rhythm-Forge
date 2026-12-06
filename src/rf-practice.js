import { DIFFICULTIES } from './core.js';

export const RF_TRAINER_PATTERNS = {
  stream: { name: 'Stream', lanes: [[0],[1],[2],[3]] },
  trill: { name: 'Trill', lanes: [[0],[2]] },
  roll: { name: 'Roll', lanes: [[0],[3],[1],[2],[2],[1],[3],[0]] },
  jack: { name: 'Jack', lanes: [[1],[1],[1],[2],[2],[2]] },
  minijack: { name: 'Minijack', lanes: [[0],[0],[2],[3],[1],[1],[3],[2]] },
  chordjack: { name: 'Chordjack', lanes: [[0,2],[0,2],[1,3],[1,3]] },
  jumpstream: { name: 'Jumpstream', lanes: [[0,2],[1],[3],[0],[1,3],[2],[0],[3]] },
  handstream: { name: 'Handstream', lanes: [[0,1,3],[2],[0],[1],[0,2,3],[1],[3],[2]] },
  'split-roll': { name: 'Split roll', lanes: [[0],[2],[1],[3],[1],[3],[0],[2]] },
  gallop: { name: 'Gallop', lanes: [[0],[2],[1],[3]], intervals: [1.5,.5,1.5,.5] },
  'ln-hybrid': { name: 'LN hybrid', lanes: [[0],[2],[1],[3],[2],[0],[3],[1]], hold: true },
  mixed: { name: 'Mixed technical', lanes: [[0],[2,3],[1],[1],[0,3],[2],[1],[0,2,3]], hold: true },
};

function trainerNumber(value, low, high, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(low, Math.min(high, number)) : fallback;
}
export function createTrainerChart(config) {
  const pattern = RF_TRAINER_PATTERNS[config.pattern] || RF_TRAINER_PATTERNS.stream;
  const bpm = trainerNumber(config.bpm, 55, 215, 110), subdivisions = trainerNumber(config.subdivisions, 1, 8, 2);
  const seconds = trainerNumber(config.seconds, 15, 120, 30);
  const difficulty = ['easy','normal','hard','expert'].includes(config.difficulty) ? config.difficulty : 'normal';
  const duration = Math.round(seconds * 1000), beat = 60_000 / bpm;
  const interval = Math.max(55, beat / subdivisions);
  const lastLaneTime = [-Infinity,-Infinity,-Infinity,-Infinity], heldUntil = [0,0,0,0];
  const notes = [];
  for (let step = 0, time = 1000; time < duration - 800; step++) {
    let lanes = pattern.lanes[step % pattern.lanes.length];
    if (difficulty === 'easy' && lanes.length > 2) lanes = lanes.slice(0, 2);
    for (const lane of lanes) {
      const at = Math.round(time);
      if (at <= heldUntil[lane] || at - lastLaneTime[lane] < 65) continue;
      const hold = pattern.hold && step % pattern.lanes.length === 0 && lane === lanes[0] && time + interval * 2 < duration - 400;
      const note = { id: 'trainer-' + notes.length, timeMs: at, lane, type: hold ? 'hold' : 'tap' };
      if (hold) { note.endTimeMs = Math.round(time + interval * 2.5); heldUntil[lane] = note.endTimeMs; }
      lastLaneTime[lane] = at;
      notes.push(note);
    }
    time += interval * (pattern.intervals?.[step % pattern.intervals.length] || 1);
  }
  return { schemaVersion: 1, chartId: `trainer-${config.pattern}-${bpm}-${subdivisions}-${seconds}-${difficulty}`,
    metadata: { title: pattern.name + ' drills', artist: 'Rhythm Forge Practice', bpm, offsetMs: 1000, difficulty,
      difficultyRating: 1, audioDurationMs: duration },
    generator: { engine: 'rf-trainer', engineVersion: '1.0', sourceFingerprint: 'trainer:' + config.pattern },
    notes };
}

export function trainerMetronome(chart, audible = true) {
  const rate = 8000, samples = Math.floor(chart.metadata.audioDurationMs / 1000 * rate);
  const bytes = new ArrayBuffer(44 + samples * 2), view = new DataView(bytes);
  const label = (offset, text) => [...text].forEach((character, index) => view.setUint8(offset + index, character.charCodeAt(0)));
  label(0, 'RIFF'); view.setUint32(4, bytes.byteLength - 8, true); label(8, 'WAVE'); label(12, 'fmt ');
  view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);
  view.setUint32(24,rate,true);view.setUint32(28,rate*2,true);view.setUint16(32,2,true);view.setUint16(34,16,true);
  label(36, 'data');view.setUint32(40,samples*2,true);
  if (audible) {
    const step = rate * 60 / chart.metadata.bpm;
    for (let beat = 0, onset = rate; onset < samples - 400; beat++, onset = rate + beat * step) {
      const frequency = beat % 4 === 0 ? 980 : 680;
      for (let i = 0; i < 275; i++) {
        const sample = Math.sin(i / rate * 2 * Math.PI * frequency) * Math.exp(-i / 67) * 6600;
        view.setInt16(44 + (Math.round(onset) + i) * 2, Math.round(sample), true);
      }
    }
  }
  return new Blob([bytes], { type: 'audio/wav' });
}

export function practiceHighlights(events, durationMs) {
  if (!events?.length) return { weakest: null, highlights: [] };
  const sorted = [...events].sort((a,b)=>a.expectedTimeMs-b.expectedTimeMs);
  const span = Math.max(1000, Math.min(durationMs, 14_000)), sections = [];
  for (let from = 0; from < durationMs; from += span / 2) {
    const start = Math.min(from, Math.max(0, durationMs - span));
    const end = Math.min(durationMs, start + span);
    const inside = sorted.filter(item => item.expectedTimeMs >= start && item.expectedTimeMs < end);
    if (inside.length < 5) continue;
    const total = inside.reduce((sum, item) => {
      const failure = item.judgement === 'miss' ? 3 : item.judgement === 'bad' ? 2 : Math.min(1.5, Math.abs(item.hitErrorMs || 0) / 75);
      return sum + (item.noteType === 'hold-tail' ? failure * 1.2 : failure);
    },0);
    sections.push({ start, end, strain: total / inside.length, objects: inside.length });
  }
  const ordered = sections.sort((a,b)=>b.strain-a.strain||b.objects-a.objects||a.start-b.start);
  const combo = sorted.reduce((best,item)=>item.combo>best.combo?item:best,sorted[0]);
  const breakAt = sorted.find(item => ['bad','miss'].includes(item.judgement));
  const hard = sections.filter(item => item.strain < 1).sort((a,b)=>b.objects-a.objects||a.start-b.start)[0];
  const highlights = [
    { name:'Longest combo', time:combo.expectedTimeMs },
    ...(ordered.length ? [{ name:'Most accurate section', time:ordered.at(-1).start }] : []),
    ...(hard ? [{ name:'Hardest cleared section', time:hard.start }] : []),
    ...(breakAt ? [{ name:'Combo break', time:breakAt.expectedTimeMs }] : []),
    ...sorted.filter(item=>item.patternId&&['marvelous','perfect'].includes(item.judgement)).slice(0,1)
      .map(item=>({ name:'Successful technical pattern',time:item.expectedTimeMs })),
  ];
  return { weakest: ordered[0] || { start: 0, end: span }, highlights };
}

export function nextAdaptiveRate(rate, result, goal = 92) {
  const next = result.accuracy >= goal ? rate + .05 : result.accuracy < goal - 10 ? rate - .05 : rate;
  return Math.round(Math.max(.5, Math.min(1.5, next)) * 100) / 100;
}

export function setlistChart(project, difficulty) {
  if (!DIFFICULTIES.includes(difficulty)) return undefined;
  return project?.charts?.find(chart => chart.metadata.difficulty === difficulty);
}

export function setlistDifficulties(project) {
  return DIFFICULTIES.filter(difficulty => setlistChart(project, difficulty));
}

export function practicePageMarkup({ projects, setlist, setRun, goals, missSection }, escape) {
  return `<div class="subpage account-page"><div class="page-heading"><div><h1>Practice studio</h1><p>Work on individual patterns or plan a session from your song library.</p></div></div>
    <div class="account-grid">
      <section class="panel account-panel"><h2>Pattern trainer</h2>
        <form data-practice-form="trainer">
          <label>Pattern<select name="pattern">${Object.entries(RF_TRAINER_PATTERNS).map(([id, spec])=>`<option value="${id}">${spec.name}</option>`).join('')}</select></label>
          <label>BPM<input type="number" name="bpm" min="55" max="215" value="110"></label>
          <label>Subdivisions per beat<select name="subdivisions">${[1,2,3,4,6,8].map(value=>`<option ${value===2?'selected':''}>${value}</option>`).join('')}</select></label>
          <label>Duration in seconds<input type="number" name="seconds" min="15" max="120" value="30"></label>
          <label>Difficulty<select name="difficulty">${DIFFICULTIES.map(value=>`<option ${value==='normal'?'selected':''}>${value}</option>`).join('')}</select></label>
          <label>Playback rate<input type="number" name="rate" min=".5" max="1.5" step=".05" value="1"></label>
          <label>Practice goal<select name="goalKind">
            <option value="accuracy">Accuracy %</option><option value="combo">Combo</option><option value="completion">Completion</option>
            <option value="timing">Mean timing error in ms</option><option value="repetitions">Consecutive clean repeats</option>
          </select></label>
          <label>Goal value<input type="number" name="goal" min="1" max="1000" value="92"></label>
          <label class="account-checkbox"><input type="checkbox" name="adaptive"> Adapt the retry speed to your accuracy</label>
          <label class="account-checkbox"><input type="checkbox" name="metronome" checked> Metronome</label>
          <button class="btn btn-primary" type="submit">Play drill</button>
        </form>
      </section>
      <div>
        <section class="panel account-panel"><h2>Personal rhythm goal</h2><form data-practice-form="goal">
          <label>Accuracy goal<input name="accuracy" type="number" min="55" max="100" value="${goals?.accuracy || 92}"></label>
          <label>Combo goal<input name="combo" type="number" min="5" max="5000" value="${goals?.combo || 40}"></label>
          <label class="account-checkbox"><input type="checkbox" name="enabled" ${goals?.enabled?'checked':''}> Track this goal</label>
          <button class="btn btn-secondary" type="submit">Save goal</button></form>
          ${missSection?'<button class="btn btn-secondary" data-action="weakest-section">Practice last weakest section</button>':''}
        </section>
        <section class="panel account-panel"><h2>Setlist</h2>
          ${projects.length?`<form data-practice-form="setlist"><label>Song<select name="project">${projects.map(project=>`<option value="${escape(project.id)}">${escape(project.title)}</option>`).join('')}</select></label>
            <label>Difficulty<select name="difficulty">${setlistDifficulties(projects[0]).map(value=>`<option>${value}</option>`).join('')}</select></label>
            <button class="btn btn-secondary" type="submit">Add song</button></form>`:'<p>Add a playable song to your library first.</p>'}
          <ol class="practice-setlist">${setlist.map((item,index)=>`<li><span>${escape(item.title)} · ${escape(item.difficulty)}${!projects.some(project=>project.id===item.id)?' · Content unavailable':setlistChart(projects.find(project=>project.id===item.id),item.difficulty)?'':' · Difficulty unavailable'}</span>
            <button class="btn btn-quiet" data-action="move-setlist-song" data-index="${index}" ${index?'':'disabled'} aria-label="Move song earlier">↑</button>
            <button class="btn btn-quiet" data-action="remove-setlist-song" data-index="${index}" aria-label="Remove song">×</button></li>`).join('')}</ol>
          <div class="account-actions"><button class="btn btn-secondary" data-action="quick-setlist" ${projects.length>=3?'':'disabled'}>Quick session</button>
          <button class="btn btn-primary" data-action="start-setlist" ${setlist.length?'':'disabled'}>Play setlist</button></div>
          ${setRun?.finished?`<h3>Session summary</h3><ul>${setRun.results.map(result=>`<li><span>${escape(result.title)} · ${result.skipped?'Skipped':result.score.toLocaleString()+' · '+result.accuracy.toFixed(1)+'%'}</span>${result.reason?` <span>(${escape(result.reason)})</span>`:''}</li>`).join('')}</ul>`:''}
        </section>
      </div>
    </div>
  </div>`;
}

export function measurePracticeGoal(goal, result, previous = 0) {
  const kind=goal?.kind||'accuracy';
  const limits={accuracy:[55,100,92],combo:[5,1000,25],completion:[1,1,1],timing:[8,100,28],repetitions:[1,10,3]};
  const [low,high,fallback]=limits[kind]||limits.accuracy;
  const target=trainerNumber(goal?.target,low,high,fallback);
  const completed=result.completed&&result.accuracy>=55;
  const repetitions=completed&&result.accuracy>=90?previous+1:0;
  const values={accuracy:result.accuracy,combo:result.maxCombo,completion:completed?1:0,
    timing:result.meanAbsoluteErrorMs,repetitions};
  const actual=values[kind];
  const success=kind==='timing'?(Number.isFinite(actual)&&actual<=target):actual>=target;
  return {kind,target,actual,success,repetitions};
}
