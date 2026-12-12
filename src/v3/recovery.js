// Secondary acoustic evidence. Never change beat tracking, primary attack
// times or earlier chart revisions. Each proposal still needs a playable gap.
function proposal(timeMs, band, strength, recovery) {
  return { timeMs, band, strength, confidence:strength, recovery,
    bandSpread:0, sustainEndMs:timeMs };
}

// A change of pitch may move energy between partials with little change in
// broadband power. Require the new spectrum to persist into the next frame.
// A max across adjacent bins in both older frames discounts small pitch bends.
export function tonalChanges(tonal, durationMs, events) {
  const hop = 20;
  const evidence = [];
  let left = 0, right = 0, strong = 0;
  const reliable = e => e.confidence >= .2 || e.envelope?.recurrence ? 1 : 0;
  for (let time = 60; time < durationMs - 60; time += hop) {
    while (events[right]?.timeMs <= time + 1200) strong += reliable(events[right++]);
    while (events[left]?.timeMs < time - 1200) strong -= reliable(events[left++]);
    if (strong >= 8 || right-left >= 22) continue;
    const now = tonal.at(time), next = tonal.at(time+hop);
    const before = tonal.at(time-2*hop), earlier = tonal.at(time-3*hop);
    let power = 0, rise = 0, fresh = 0, level = 0, dominant = 0;
    for (let k=2; k<now.length-1; k++) {
      power += now[k];
      const height = Math.sqrt(Math.min(now[k], Math.max(next[k-1],next[k],next[k+1])));
      const prior = Math.sqrt(Math.max(before[k-1],before[k],before[k+1],earlier[k-1],earlier[k],earlier[k+1]));
      if (height <= prior) continue;
      rise += Math.log1p(500*(height-prior));
      const delta = Math.max(0,height-2*prior);
      fresh += delta*delta;
      if (delta > level) { dominant=k; level=delta; }
    }
    if (level < .00065 || fresh < power*.0025 || rise < 5) continue;
    const hz = dominant*tonal.binHz;
    const peak = {time, rise, hz, level, ratio:Math.sqrt(fresh/power)};
    if (time - (evidence.at(-1)?.time ?? -Infinity) >= 100) evidence.push(peak);
    else if (rise > evidence.at(-1).rise) evidence[evidence.length-1] = peak;
  }
  return evidence.map(({time,hz,level,ratio,rise}) =>
    proposal(time-12, hz<350 ? 0 : hz<1400 ? 1 : 2,
      Math.min(.66, .15 + .017*rise + .65*ratio + 12*level), 'tonal'));
}

// Detect short interruptions in a run. Require several independent measured
// envelope peaks, on both sides, and direct evidence for the missing sound.
export function maskedAttacks(envelopes, spectral) {
  const anchors = envelopes.filter(p=>p.recurrence || p.phrasePeriodMs);
  const recovered = [];
  let first = 0, pos = 0;
  for (const p of spectral) {
    const t = p.timeMs;
    if (p.confidence < .14) continue;
    while (envelopes[pos+1]?.timeMs <= t) pos++;
    if (![envelopes[pos],envelopes[pos+1]].some(e=>e && e.relative>=.9 && Math.abs(e.timeMs-t)<=(p.confidence>=.22 ? 40 : 24))) continue;
    while (anchors[first]?.timeMs < t-1300) first++;
    let supported = false;
    for (let i=first; anchors[i]?.timeMs<t-70 && !supported; i++) {
      const a = anchors[i];
      if (a.timeMs < t-540) continue;
      for (let j=i+1; anchors[j]?.timeMs<=t+540 && !supported; j++) {
        const b = anchors[j];
        if (b.timeMs < t+70) continue;
        for (let n=2; n<=4 && !supported; n++) {
          const step=(b.timeMs-a.timeMs)/n;
          if (step<78 || step>250) continue;
          const offset=Math.round((t-a.timeMs)/step);
          if (Math.abs(t-a.timeMs-step*offset)>Math.min(19,step*.2)) continue;
          let runs=0, hits=0, prev=-Infinity;
          for (let k=first; anchors[k]?.timeMs<=t+1300; k++) {
            const dt=anchors[k].timeMs-a.timeMs, index=Math.round(dt/step);
            if (Math.abs(dt-index*step)>Math.min(13,step*.12) || index===offset) continue;
            if (prev+1===index) runs++;
            prev=index;
            hits++;
          }
          supported=hits>=6 && runs>=3;
        }
      }
    }
    if (supported) recovered.push(proposal(t,p.band,Math.min(.45,.18+p.confidence),'masked'));
  }
  return recovered;
}

// Test a quieter attack in a passage where only every other beat carries a
// strong transient. Two flanking peaks propose a subdivision. Independent
// accents must sustain it, with evidence on consecutive subdivisions.
export function pulseDetails(peaks, events) {
  const anchors = peaks.filter(p=>p.relative>=2 && p.acousticRise);
  const result = [];
  let first=0, pos=0, prev=-1;
  for (const e of events) {
    const t=e.timeMs;
    if (e.envelope || e.confidence<.17 || e.strength<.18) continue;
    while (peaks[pos+1]?.timeMs<=t) pos++;
    if (![peaks[pos],peaks[pos+1]].some(p=>p?.relative>=1.05 && Math.abs(p.timeMs-t)<=17)) continue;
    while (anchors[first]?.timeMs<t-3200) first++;
    while (anchors[prev+1]?.timeMs<t) prev++;
    if (t-(anchors[prev]?.timeMs??-Infinity)<100 || (anchors[prev+1]?.timeMs??Infinity)-t<100) continue;
    const seed=anchors.slice(Math.max(first,prev-2),prev+4);
    const supports=seed.some(a=>{
      const distance=Math.abs(t-a.timeMs);
      if (distance<340 || distance>2400) return false;
      for(let n=Math.ceil(distance/310); n<=distance/135; n++) {
        const step=distance/n;
        let hits=0,runs=0,last=-Infinity,early=0,late=0,odd=0;
        for(let k=first; anchors[k]?.timeMs<=t+3200; k++) {
          const dt=anchors[k].timeMs-t, slot=Math.round(dt/step);
          if(Math.abs(dt-step*slot)>16) continue;
          if(slot%2) odd++;
          if(slot===last+1 || slot===last+2) runs++;
          if(dt<0) early++; else late++;
          hits++;last=slot;
        }
        if(hits>=7 && runs>=3 && odd>=2 && hits-odd>=2 && early>=2 && late>=2) return true;
      }
      return false;
    });
    if(supports) result.push(proposal(t,e.band,e.strength,'pulse'));
  }
  return result;
}

// Estimate concurrent pitched attacks even below the absolute voice floor.
// Require independent growth, persistence and substantial local peak energy.
export function simultaneousPitches(tonal, time) {
  const past = tonal.at(time-40), body = tonal.at(time+40), tail = tonal.at(time+80);
  const power = (s,k) => s[k-1]+s[k]+s[k+1];
  let total=0;
  for (const x of body) total+=x;
  if (total<.00004) return false;
  const peaks=[];
  for (let k=Math.ceil(90/tonal.binHz); k<body.length-4 && k*tonal.binHz<1650;k++) {
    if (body[k]<total*.018 || body[k]<body[k-1] || body[k]<=body[k+1]) continue;
    const current=power(body,k);
    if (current<total*.052 || power(tail,k)<.25*current ||
      current<6*Math.max(power(past,k-1),power(past,k),power(past,k+1))) continue;
    peaks.push({k,current});
  }
  if (peaks.length<2) return false;
  peaks.sort((a,b)=>b.current-a.current);
  const lead=peaks[0];
  if (lead.current<.10*total) return false;
  for (let j=1;j<peaks.length;j++) {
    const other=peaks[j];
    if (other.current<.20*lead.current) break;
    const low=Math.min(lead.k,other.k),high=Math.max(lead.k,other.k);
    if (high-low<4 || Math.abs(high-low*Math.round(high/low))<2) continue;
    let common=false;
    for(let d=2;d<=6;d++) {
      const base=low/d;
      if(base*tonal.binHz<48)break;
      if(Math.abs(high-base*Math.round(high/base))<1.6 &&
        power(body,Math.round(base))>.04*other.current) common=true;
    }
    if (!common) return true;
  }
  return false;
}
