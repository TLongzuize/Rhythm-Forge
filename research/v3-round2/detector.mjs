// Offline experiment: short-time band energy rise against a preceding baseline.
export function detect(pcm, sr) {
 const centers=[130,260,520,1040,2080,4160];
 const filters=centers.filter(f=>f<sr*.4).map(f=>{
  const w=2*Math.PI*f/sr, alpha=Math.sin(w)/(2*1.2), a0=1+alpha;
  return {b0:alpha/a0,b2:-alpha/a0,a1:-2*Math.cos(w)/a0,a2:(1-alpha)/a0,x1:0,x2:0,y1:0,y2:0,sum:0};
 });
 const hop=Math.round(sr*.002), frames=[];
 for(let i=0;i<pcm.length;i++){
  const x=pcm[i];
  for(const f of filters){
   const y=f.b0*x+f.b2*f.x2-f.a1*f.y1-f.a2*f.y2;
   f.x2=f.x1;f.x1=x;f.y2=f.y1;f.y1=y;f.sum+=y*y;
  }
  if((i+1)%hop===0){frames.push(filters.map(f=>{const e=f.sum/hop;f.sum=0;return e}));}
 }
 const scores=new Float64Array(frames.length);
 for(let i=8;i<frames.length-3;i++){
  let evidence=0, bands=0;
  for(let b=0;b<filters.length;b++){
   const now=(frames[i][b]+frames[i-1][b])/2;
   let prior=0;for(let j=i-8;j<=i-4;j++)prior+=frames[j][b]/5;
   const rise=Math.log((now+1e-7)/(prior+1e-7));
   if(rise>Math.log(1.8)&&now-prior>2e-7){evidence+=Math.min(3,rise);bands++}
  }
  if(bands>=2)scores[i]=evidence;
 }
 const peaks=[];
 for(let i=9;i<scores.length-3;i++){
  if(scores[i]<1.8||scores[i]<scores[i-1]||scores[i]<=scores[i+1])continue;
  if(scores[i]<Math.max(scores[i-2],scores[i+2]))continue;
  const timeMs=(i+1)*hop*1000/sr-4;
  if(peaks.length&&timeMs-peaks.at(-1).timeMs<45){if(scores[i]>peaks.at(-1).score)peaks[peaks.length-1]={timeMs,score:scores[i]};}
  else peaks.push({timeMs,score:scores[i]});
 }
 return peaks;
}
