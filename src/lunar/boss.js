const bosses = {
  lion:{ name:'Hollow Lân', phases:['Drumline Pressure','Parade Split','Echo Drum'], cues:['Drums gather','Lion’s Leap','Answer the repeat'] },
  river:{ name:'The Mirror Current', phases:['False Reflection','Mirror Tide','Split Reflection'], cues:['Reflections gather','Tide turning','Echo Current'] },
  keeper:{ name:'Vô Niên', phases:['The Silence','The Refrain','The Last Bell'], cues:['The bell goes quiet','A remembered attack','The forge awakens'] },
};
const intervals = {easy:[12_000,3100,2200],normal:[10_000,2450,2600],hard:[8900,1900,2950],expert:[7600,1450,3200]};
const quality = {marvelous:1,perfect:.97,great:.83,good:.5,ok:.22,bad:0,miss:0};
const bound = (value, max=1) => Math.min(max,Math.max(0,value));

export function createLunarBoss(kind, difficulty, duration, objects) {
  if (!bosses[kind] || !intervals[difficulty] || !Number.isFinite(duration) || objects < 1) return null;
  return { kind,difficulty,duration,objects,hp:1,playerHp:1,hitCount:0,defeatedAt:null };
}

export function lunarBossWindow(boss, time) {
  const { phases,cues,name } = bosses[boss.kind];
  const phase = Math.min(2,Math.floor(bound(time / boss.duration) * 3));
  if (boss.hp === 0) return { phase,name,title:'Attacks ended',mode:'victory',lanes:[] };
  const [basePeriod,warning,active] = intervals[boss.difficulty];
  const period = basePeriod + (boss.kind==='river'?700:boss.kind==='keeper'&&phase===2?-650:0);
  const position = Math.max(0,time - 3500);
  const remainder = position % period;
  const index = Math.floor(position / period) + phase;
  const mode = time < 3500 ? 'opening' : remainder < warning ? 'warning' : remainder < warning + active ? 'attack' : 'recovery';
  const lane = (boss.kind === 'lion' ? index : boss.kind === 'river' ? 3 - index % 4 : index * 3) % 4;
  let lanes = [lane];
  if (boss.kind === 'river' || boss.kind === 'keeper' && phase === 1 && index % 2) lanes=[lane,3-lane];
  else if (boss.kind === 'keeper' && phase === 2) lanes=[lane,(lane+(index%2?1:2))%4];
  else if (boss.difficulty === 'expert') lanes=[lane,(lane+2)%4];
  return { phase,name,title:phases[phase],cue:cues[phase],mode,lanes };
}

export function resolveLunarStrike(boss, judgement, noteTime, lane) {
  if (boss.hp === 0 || !Object.prototype.hasOwnProperty.call(quality,judgement)) return;
  const window = lunarBossWindow(boss,noteTime);
  const targeted = window.mode === 'attack' && window.lanes.includes(lane);
  const hit = quality[judgement];
  const base = 1 / (boss.objects * (boss.kind === 'keeper' ? .81 : .75));
  const isChordFollowUp = boss.lastHitTime===noteTime && boss.lastHitLane!==lane;
  boss.lastHitTime=hit>=.83?noteTime:null;
  boss.lastHitLane=lane;
  const recoveryBonus=window.mode==='recovery'?(boss.kind==='lion'&&isChordFollowUp?1.35:1.15):1;
  const damage = hit * base * recoveryBonus;
  boss.hp = bound(boss.hp - damage);
  if (boss.hp <= Number.EPSILON) {
    boss.hp = 0;
    boss.defeatedAt = noteTime;
    return;
  }
  if (hit < .25) {
    boss.playerHp = bound(boss.playerHp - (targeted ? .045 : .008));
    if (targeted) boss.hitCount++;
  } else if (hit >= .83 && window.mode === 'recovery') boss.playerHp = bound(boss.playerHp + .008);
}

export function drawLunarBossCue(context,boss,time,geometry) {
  const {mode,lanes} = lunarBossWindow(boss,time);
  if (mode!=='warning' && mode!=='attack') return;
  const {laneOrigin,laneSpacing,width,height,steady} = geometry;
  context.save();
  context.strokeStyle = boss.kind==='lion'?'#f7bf64':boss.kind==='river'?'#75debd':'#f2a395';
  context.globalAlpha = mode==='attack'?.46:.6;
  context.lineWidth=Math.max(2,height*.0025);
  if (mode==='warning') context.setLineDash([4,6]);
  const pulse=steady ? 0 : Math.sin(time/210)*Math.min(5,height*.008);
  for (const lane of lanes) {
    const left=laneOrigin+(lane-.39)*laneSpacing;
    const right=laneOrigin+(lane+.39)*laneSpacing;
    const upper=height*(boss.kind==='lion'?.23:boss.kind==='river'?.34:.17);
    const lower=height*(boss.kind==='keeper'?.74:.65);
    context.beginPath();
    context.moveTo(left,upper+pulse);context.lineTo(left,lower+pulse);
    context.moveTo(right,upper+pulse);context.lineTo(right,lower+pulse);
    context.stroke();
  }
  if (boss.kind==='river') {
    context.setLineDash([8,5]);
    const x=laneOrigin+(Math.floor(time/7000)%2===0?-.85:3.85)*laneSpacing;
    if(x>20&&x<width-20){
      const y=height*.44+pulse;
      context.beginPath();
      context.moveTo(x-12,y-8);context.lineTo(x+12,y+8);
      context.moveTo(x+12,y-8);context.lineTo(x-12,y+8);
      context.stroke();
    }
  }
  context.restore();
}
